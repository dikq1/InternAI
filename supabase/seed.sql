-- Optional seed for a fresh Supabase project.
-- 1) Make yourself an admin (replace the email):
--    update public.profiles set role = 'admin' where email = 'you@example.com';
--
-- 2) A few clearly-synthetic demo listings so the public catalog is not empty.
--    They are marked status = 'demo' and is_synthetic = true and are shown
--    with a "Демо-вакансия" label. Remove them before going live.
insert into public.internships
  (company_name, position, description, city, work_format, paid_status, salary, category,
   required_skills, preferred_skills, eligibility, beginner_friendly, deadline, application_url,
   source_type, source_name, published_at, status, is_synthetic)
values
  ('DemoTech', 'Python Developer Intern', 'Синтетическая демо-вакансия: backend-команда, Python и базы данных.', 'Астана', 'onsite', 'paid', '150 000 ₸ / мес', 'backend',
   '{Python,SQL,Git,Docker}', '{}', '{"requiresEnrollment": true, "minStudyYear": 3, "majorFamilies": ["it","math"]}', true, '2026-12-15', 'https://example.com/demo/apply/demo-01',
   'demo', 'Синтетические демо-данные', '2026-11-12', 'demo', true),
  ('Steppe Data Lab', 'Junior Data Analyst (стажировка)', 'Синтетическая демо-вакансия: анализ продуктовых данных.', 'Астана', 'hybrid', 'paid', null, 'data',
   '{SQL,Python,Pandas}', '{"Power BI",Statistics}', '{"requiresEnrollment": true}', true, '2026-12-05', 'https://example.com/demo/apply/demo-02',
   'demo', 'Синтетические демо-данные', '2026-11-15', 'demo', true),
  ('NomadByte', 'Frontend Developer Intern', 'Синтетическая демо-вакансия: интерфейсы на React.', 'Алматы', 'remote', 'paid', '200 000 ₸ / мес', 'frontend',
   '{JavaScript,React,HTML,CSS}', '{TypeScript,Next.js}', '{}', true, '2026-12-20', 'https://example.com/demo/apply/demo-03',
   'demo', 'Синтетические демо-данные', '2026-11-14', 'demo', true)
on conflict do nothing;
