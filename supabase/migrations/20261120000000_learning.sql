-- Learning & interview progress (learning paths, lesson progress, tutor
-- conversations, quiz attempts, mock interviews).
--
-- Stored as one JSON document per student: the shape is owned and validated
-- by the app (src/lib/learning/types.ts) and changes often during the MVP.
-- Deleting the profile cascades here (see DELETE /api/account).

create table public.learning_state (
  profile_id  uuid primary key references public.profiles(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 2000000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger learning_state_updated before update on public.learning_state
  for each row execute function public.set_updated_at();

alter table public.learning_state enable row level security;

-- students read and write only their own document
create policy learning_state_own on public.learning_state
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
