# PROGRESS — state as of 2026-11-19

## Verified working (tests executed locally)
- `npm run typecheck`: passes (TypeScript strict)
- `npm run lint`: passes
- `npm test`: **61/61 unit tests pass**. Covers matching, eligibility, filtering, extraction, grounding, duplicates, roadmap, resume, Gemini fallback (with mocked Gemini) and authorization.
- `npm run build`: production build succeeds (Next.js 16.4, Cache Components)
- `npm run test:e2e`: **13/13 Playwright tests pass** against the production build in demo mode (Microsoft Edge). They cover the full acceptance scenario: demo → recommendations → details → missing skills → roadmap → save → admin import → extract → review → publish → searchable → ranked → duplicate blocked.

## Implemented but NOT verified against live services
- **Supabase mode** (auth, profile persistence, saved/applications/roadmaps/resume storage, admin API routes, RLS migration). No Supabase project was available. The code type-checks, but the SQL migration and repository have not run against a real database.
- **Gemini mode** (extraction, explanations, AI roadmap, AI resume analysis, embeddings). No API key was available. The orchestration and fallbacks are unit-tested with a mocked client; real model output quality is unmeasured.

## Known limitations / TODO
- Custom categories persist only in demo mode.
- In Supabase mode, a roadmap linked to a non-UUID (demo) internship id is stored without `internship_id`.
- Semantic similarity is computed per request through embeddings with an in-memory cache. The pgvector columns and `match_internships()` exist but aren't wired up yet.
- The rate limiter is in-memory and per instance.
- Kazakh translations should be reviewed by a native speaker.
- There is no OCR, so scanned PDFs are rejected with a clear message.
- The application status is tracked manually by the student. There is no employer integration, by design.

## Next steps (in order)
1. Connect a Supabase project and test the authenticated journey end to end.
2. Add a Gemini key and evaluate extraction on real (permitted) channel posts.
3. Deploy to Vercel.
4. P2 items in TEAM_TASKS.md.
