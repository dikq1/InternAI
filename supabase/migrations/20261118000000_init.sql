-- InternAI KZ — initial schema
-- Apply with: supabase db push   (or paste into the Supabase SQL editor)
-- Owner: Developer 2 (backend / database)

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users(id) on delete cascade,
  role                 text not null default 'student' check (role in ('student', 'admin')),
  email                text,
  full_name            text not null default '' check (char_length(full_name) <= 120),
  university           text not null default '' check (char_length(university) <= 160),
  degree               text not null default '' check (degree in ('', 'bachelor', 'master', 'phd', 'college')),
  major                text not null default '' check (char_length(major) <= 160),
  study_year           smallint check (study_year between 1 and 7),
  graduation_year      smallint check (graduation_year between 2000 and 2040),
  city                 text not null default '' check (char_length(city) <= 80),
  technical_skills     text[] not null default '{}' check (cardinality(technical_skills) <= 60),
  soft_skills          text[] not null default '{}' check (cardinality(soft_skills) <= 30),
  languages            jsonb not null default '[]'::jsonb,
  career_interests     text[] not null default '{}',
  preferred_categories text[] not null default '{}',
  preferred_formats    text[] not null default '{}' check (preferred_formats <@ array['onsite','remote','hybrid']),
  weekly_study_hours   smallint not null default 6 check (weekly_study_hours between 1 and 60),
  experience_level     text not null default 'none' check (experience_level in ('none', 'projects', 'some')),
  resume_file_name     text,
  onboarding_completed boolean not null default false,
  embedding            vector(768),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- create a profile row automatically on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- role check used by RLS (security definer avoids recursive RLS on profiles)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- skills (normalised dictionary) + join tables maintained by triggers
-- ---------------------------------------------------------------------------
create table public.skills (
  id         bigint generated always as identity primary key,
  name       text not null unique check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);

create table public.profile_skills (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_id   bigint not null references public.skills(id) on delete cascade,
  kind       text not null check (kind in ('technical', 'soft')),
  created_at timestamptz not null default now(),
  primary key (profile_id, skill_id, kind)
);
create index profile_skills_skill_idx on public.profile_skills (skill_id);

create or replace function public.sync_profile_skills() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into skills (name) select distinct unnest(new.technical_skills || new.soft_skills) on conflict (name) do nothing;
  delete from profile_skills where profile_id = new.id;
  insert into profile_skills (profile_id, skill_id, kind)
    select new.id, s.id, 'technical' from skills s where s.name = any(new.technical_skills)
    union
    select new.id, s.id, 'soft' from skills s where s.name = any(new.soft_skills);
  return new;
end $$;
create trigger profiles_sync_skills after insert or update of technical_skills, soft_skills on public.profiles
  for each row execute function public.sync_profile_skills();

-- ---------------------------------------------------------------------------
-- internships
-- ---------------------------------------------------------------------------
create table public.internships (
  id                    uuid primary key default gen_random_uuid(),
  company_name          text not null check (char_length(company_name) between 1 and 160),
  position              text not null check (char_length(position) between 1 and 200),
  description           text not null default '' check (char_length(description) <= 3000),
  city                  text,
  work_format           text check (work_format in ('onsite', 'remote', 'hybrid')),
  paid_status           text not null default 'unknown' check (paid_status in ('paid', 'unpaid', 'unknown')),
  salary                text check (char_length(salary) <= 120),
  category              text,
  required_skills       text[] not null default '{}',
  preferred_skills      text[] not null default '{}',
  responsibilities      text[] not null default '{}',
  requirements          text[] not null default '{}',
  eligibility           jsonb not null default '{}'::jsonb,
  beginner_friendly     boolean not null default false,
  deadline              date,
  application_url       text check (application_url ~* '^(https?://|mailto:)'),
  source_url            text,
  source_url_normalized text,
  source_type           text not null default 'manual' check (source_type in ('telegram', 'career_center', 'company_site', 'manual', 'demo')),
  source_name           text,
  published_at          date,
  status                text not null default 'draft' check (status in ('draft', 'active', 'unverified', 'expired', 'archived', 'demo')),
  is_synthetic          boolean not null default false,
  raw_text              text check (char_length(raw_text) <= 8000),
  content_hash          text,
  embedding             vector(768),
  created_by            uuid references public.profiles(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger internships_updated before update on public.internships for each row execute function public.set_updated_at();
create unique index internships_source_url_uq on public.internships (source_url_normalized) where source_url_normalized is not null;
create unique index internships_content_hash_uq on public.internships (content_hash) where content_hash is not null;
create index internships_status_idx on public.internships (status, published_at desc);
create index internships_city_idx on public.internships (city);
create index internships_category_idx on public.internships (category);
create index internships_required_skills_idx on public.internships using gin (required_skills);

create table public.internship_skills (
  internship_id uuid not null references public.internships(id) on delete cascade,
  skill_id      bigint not null references public.skills(id) on delete cascade,
  importance    text not null check (importance in ('required', 'preferred')),
  primary key (internship_id, skill_id)
);
create index internship_skills_skill_idx on public.internship_skills (skill_id);

create or replace function public.sync_internship_skills() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into skills (name) select distinct unnest(new.required_skills || new.preferred_skills) on conflict (name) do nothing;
  delete from internship_skills where internship_id = new.id;
  insert into internship_skills (internship_id, skill_id, importance)
    select new.id, s.id, case when s.name = any(new.required_skills) then 'required' else 'preferred' end
    from skills s where s.name = any(new.required_skills || new.preferred_skills);
  return new;
end $$;
create trigger internships_sync_skills after insert or update of required_skills, preferred_skills on public.internships
  for each row execute function public.sync_internship_skills();

-- original source metadata (one internship may be announced in several places)
create table public.internship_sources (
  id            uuid primary key default gen_random_uuid(),
  internship_id uuid not null references public.internships(id) on delete cascade,
  source_type   text not null check (source_type in ('telegram', 'career_center', 'company_site', 'manual')),
  source_url    text,
  raw_text      text check (char_length(raw_text) <= 8000),
  published_at  date,
  created_at    timestamptz not null default now()
);
create index internship_sources_internship_idx on public.internship_sources (internship_id);

-- audit log of every import (AI output preserved for evaluation)
create table public.internship_imports (
  id            uuid primary key default gen_random_uuid(),
  created_by    uuid references public.profiles(id) on delete set null,
  raw_text      text not null check (char_length(raw_text) <= 8000),
  source_url    text,
  content_hash  text not null,
  engine        text not null check (engine in ('gemini', 'heuristic')),
  extracted     jsonb not null,
  confidence    real check (confidence between 0 and 1),
  status        text not null default 'draft' check (status in ('draft', 'published', 'rejected', 'duplicate')),
  internship_id uuid references public.internships(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger internship_imports_updated before update on public.internship_imports for each row execute function public.set_updated_at();
create index internship_imports_hash_idx on public.internship_imports (content_hash);

-- ---------------------------------------------------------------------------
-- student-owned records
-- ---------------------------------------------------------------------------
create table public.saved_internships (
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  internship_id uuid not null references public.internships(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (profile_id, internship_id)
);

create table public.applications (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  internship_id uuid not null references public.internships(id) on delete cascade,
  status        text not null check (status in ('interested', 'applied', 'interview', 'offer', 'rejected')),
  notes         text check (char_length(notes) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (profile_id, internship_id)
);
create trigger applications_updated before update on public.applications for each row execute function public.set_updated_at();

create table public.resume_analyses (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  file_path  text,               -- object path in the private "resumes" bucket
  file_name  text,
  analysis   jsonb not null,     -- extracted facts only; raw resume text is NOT stored
  engine     text not null check (engine in ('deterministic', 'gemini')),
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index resume_analyses_profile_idx on public.resume_analyses (profile_id, created_at desc);

create table public.learning_roadmaps (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  internship_id  uuid references public.internships(id) on delete set null,
  target_title   text not null,
  skills         text[] not null default '{}',
  plan           jsonb not null,
  hours_per_week smallint not null check (hours_per_week between 1 and 60),
  engine         text not null check (engine in ('deterministic', 'gemini')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger learning_roadmaps_updated before update on public.learning_roadmaps for each row execute function public.set_updated_at();
create index learning_roadmaps_profile_idx on public.learning_roadmaps (profile_id, created_at desc);

create table public.roadmap_tasks (
  id         text primary key,
  roadmap_id uuid not null references public.learning_roadmaps(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  week       smallint not null check (week between 1 and 12),
  position   smallint not null default 0,
  title      text not null,
  done       boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger roadmap_tasks_updated before update on public.roadmap_tasks for each row execute function public.set_updated_at();
create index roadmap_tasks_roadmap_idx on public.roadmap_tasks (roadmap_id);

create table public.recommendation_feedback (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  internship_id uuid not null references public.internships(id) on delete cascade,
  helpful       boolean not null,
  comment       text check (char_length(comment) <= 1000),
  created_at    timestamptz not null default now(),
  unique (profile_id, internship_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles                enable row level security;
alter table public.skills                  enable row level security;
alter table public.profile_skills          enable row level security;
alter table public.internships             enable row level security;
alter table public.internship_skills       enable row level security;
alter table public.internship_sources      enable row level security;
alter table public.internship_imports      enable row level security;
alter table public.saved_internships       enable row level security;
alter table public.applications            enable row level security;
alter table public.resume_analyses         enable row level security;
alter table public.learning_roadmaps       enable row level security;
alter table public.roadmap_tasks           enable row level security;
alter table public.recommendation_feedback enable row level security;

-- profiles: own row only; students can never change their own role
create policy profiles_select_own on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_delete_own on public.profiles for delete using (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name, university, degree, major, study_year, graduation_year, city, technical_skills, soft_skills,
              languages, career_interests, preferred_categories, preferred_formats, weekly_study_hours,
              experience_level, resume_file_name, onboarding_completed) on public.profiles to authenticated;

create policy skills_read on public.skills for select using (true);
create policy profile_skills_own on public.profile_skills for select using (profile_id = auth.uid());

-- internships: published listings are public; everything else admin-only
create policy internships_public_read on public.internships for select
  using (status in ('active', 'unverified', 'expired', 'demo') or public.is_admin());
create policy internships_admin_insert on public.internships for insert with check (public.is_admin());
create policy internships_admin_update on public.internships for update using (public.is_admin()) with check (public.is_admin());
create policy internships_admin_delete on public.internships for delete using (public.is_admin());

create policy internship_skills_read on public.internship_skills for select using (true);
create policy internship_sources_admin on public.internship_sources for all using (public.is_admin()) with check (public.is_admin());
create policy internship_imports_admin on public.internship_imports for all using (public.is_admin()) with check (public.is_admin());

-- student-owned tables: strictly own rows
create policy saved_own on public.saved_internships for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy applications_own on public.applications for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy resume_own on public.resume_analyses for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy roadmaps_own on public.learning_roadmaps for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy roadmap_tasks_own on public.roadmap_tasks for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy feedback_own on public.recommendation_feedback for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Private resume storage: resumes/{user_id}/{file}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

create policy resumes_read_own on storage.objects for select
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy resumes_insert_own on storage.objects for insert
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy resumes_delete_own on storage.objects for delete
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Semantic search (optional): cosine similarity via pgvector
-- ---------------------------------------------------------------------------
create index internships_embedding_idx on public.internships using hnsw (embedding vector_cosine_ops);

create or replace function public.match_internships(query_embedding vector(768), match_count int default 20)
returns table (internship_id uuid, similarity float)
language sql stable as $$
  select id, 1 - (embedding <=> query_embedding)
  from public.internships
  where embedding is not null and status in ('active', 'unverified', 'demo')
  order by embedding <=> query_embedding
  limit match_count;
$$;
