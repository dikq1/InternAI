# TEAM_TASKS — InternAI KZ

Three developers, organised by module so that most work touches separate directories.

## Ownership

| Area | Owner | Directories (primary) |
|---|---|---|
| Frontend & UI/UX | **Dev 1** | `src/components/**`, `src/app/**/page.tsx`, `src/app/globals.css`, `src/lib/i18n/**` |
| Backend, DB, auth, Telegram import | **Dev 2** | `supabase/**`, `src/app/api/admin/**`, `src/app/api/account`, `src/app/auth/**`, `src/proxy.ts`, `src/lib/supabase/**`, `src/lib/store/supabase-repository.ts`, `src/lib/telegram/**`, `src/lib/auth/**` |
| AI matching, extraction, CV analysis, evaluation | **Dev 3** | `src/lib/matching/**`, `src/lib/extraction/**`, `src/lib/resume/**`, `src/lib/roadmap/**`, `src/lib/skills/**`, `src/lib/ai/**`, `src/app/api/ai/**`, `src/app/api/resume/**`, `tests/unit/**` |

Shared contracts (changes need a quick heads-up in chat): `src/lib/types.ts`, `src/lib/schemas.ts`, `src/lib/store/types.ts`.

**Merge-conflict rules**
- Add new i18n keys to `ru.ts` first; TypeScript will then flag what's missing in `kk.ts` and `en.ts`.
- New UI pages: put the logic in `components/views/<name>-view.tsx` and keep `app/.../page.tsx` as a 5-line wrapper.
- Before opening a PR, run `npm run check`. Run `npm run build && npm run test:e2e` before merging to `main`.

## Priorities

### P0 — must work (✅ = implemented and covered by tests)
- ✅ Landing page (Dev 1)
- ✅ Demo mode with 3 students and 25 listings (Dev 1, Dev 3)
- ✅ Student profile and 5-step onboarding (Dev 1)
- ✅ Internship listing, search, filters, sorting, pagination (Dev 1, Dev 3)
- ✅ Telegram announcement import with admin review (Dev 2, Dev 3)
- ✅ AI extraction with deterministic fallback and grounding (Dev 3)
- ✅ Matching engine (Dev 3)
- ✅ Skill-gap analysis (Dev 1, Dev 3)
- ✅ Saving internships and application tracking (Dev 1, Dev 2)
- ✅ End-to-end demo (all)

### P1 — important
- ✅ Supabase auth, schema, RLS, private storage (Dev 2). Code is written but **not yet tested against a live project**; that's the next task.
- ✅ CV analysis (Dev 3)
- ✅ Learning roadmap (Dev 3, Dev 1)
- ✅ Multilingual UI in ru/kk/en (Dev 1). **Kazakh texts need review by a native speaker.**
- ⏳ Deployment to Vercel (Dev 2)
- ⏳ Collect real announcements from the university channel, with permission, and import them (Dev 2, whole team)

### P2 — optional
- Authorised Telegram bot webhook using `lib/telegram/source-adapter.ts` (Dev 2)
- Store embeddings in pgvector and compute similarity in the DB (Dev 3)
- Persist custom categories in Supabase; they are demo-only today (Dev 2)
- Employer dashboard and analytics (Dev 1, Dev 2)
- Extraction evaluation set: 30–50 real posts with hand-labelled fields, measuring per-field accuracy (Dev 3)

## Next sprint checklist
1. Dev 2: create the Supabase project, apply the migration, run through register → onboarding → save → roadmap → resume upload, and fix whatever breaks.
2. Dev 3: get a Gemini key, run extraction on 20 real posts, and record accuracy in `docs/startup/03-…` (keep only measured numbers).
3. Dev 1: native-speaker review of `kk.ts`, a mobile QA pass, and an accessibility pass (keyboard, contrast).
4. All: rehearse `docs/startup/05-demo-scripts.md` with the timer.
