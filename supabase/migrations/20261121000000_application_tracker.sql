-- Application tracker: "Мои отклики".
--
-- Reuses public.applications (id, profile_id = auth.uid(), internship_id,
-- status, notes, created_at, updated_at, unique (profile_id, internship_id),
-- RLS policy applications_own: students read/write only their own rows).
--
-- Changes:
--  * statuses: applied, reviewing, interview, offer, rejected, withdrawn
--  * applied_at: when the student marked the application as sent
--  * internship_snapshot: company/position/deadline/links at that moment, so a
--    card stays readable even if the listing later leaves the public feed
--
-- No application data is lost: the old "interested" status was a bookmark,
-- not an application, so those rows become saved internships first.

begin;

-- 1. "interested" → bookmark (skip if already saved)
insert into public.saved_internships (profile_id, internship_id, created_at)
select profile_id, internship_id, created_at
from public.applications
where status = 'interested'
on conflict (profile_id, internship_id) do nothing;

delete from public.applications where status = 'interested';

-- 2. new status set
alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications
  add constraint applications_status_check
  check (status in ('applied', 'reviewing', 'interview', 'offer', 'rejected', 'withdrawn'));
alter table public.applications alter column status set default 'applied';

-- 3. application date (existing rows: their creation time)
alter table public.applications add column if not exists applied_at timestamptz;
update public.applications set applied_at = created_at where applied_at is null;
alter table public.applications alter column applied_at set default now();
alter table public.applications alter column applied_at set not null;

-- 4. listing snapshot (small, bounded)
alter table public.applications add column if not exists internship_snapshot jsonb;
alter table public.applications drop constraint if exists applications_snapshot_size;
alter table public.applications
  add constraint applications_snapshot_size
  check (internship_snapshot is null or pg_column_size(internship_snapshot) <= 4000);

-- 5. "latest applications" queries
create index if not exists applications_profile_applied_idx on public.applications (profile_id, applied_at desc);

-- RLS is unchanged and already enforces ownership:
--   create policy applications_own on public.applications for all
--     using (profile_id = auth.uid()) with check (profile_id = auth.uid());
-- Re-assert that RLS is enabled in case this migration runs on a copy.
alter table public.applications enable row level security;

commit;
