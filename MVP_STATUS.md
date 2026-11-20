# MVP_STATUS — InternAI KZ

Audit date: 2026-11-19 · Commit audited: `435bc1b` (main) · Node 24.22.3

## Build & test results (all executed during this audit)

| Check | Command | Result |
|---|---|---|
| TypeScript (strict) | `npx tsc --noEmit` | ✅ pass, 0 errors |
| ESLint | `npx eslint src tests e2e` | ✅ pass, 0 problems |
| Unit tests | `npx vitest run` | ✅ 61 / 61 pass |
| Production build | `npx next build` | ✅ pass, 27 routes |
| E2E tests | `npx playwright test` | ✅ 13 / 13 pass (demo mode, MS Edge) |
| Dependencies | `npm ls`, lockfile vs package.json | ✅ consistent |
| Secrets in git | tracked `.env*` files | ✅ only `.env.example` |

Also checked by hand against a production server:
- **PDF resume upload:** text is extracted and skills, education and projects are detected. A missing consent returns 400, a non-PDF file is rejected, and a request with no session returns 401.
- **Custom-profile onboarding:** all 5 steps work, required fields are validated, recommendations appear on step 5, the profile survives a reload, and exiting demo redirects `/dashboard` → `/demo`.
- **Mobile layout:** at 375 px, none of the 15 pages scroll horizontally.

## Working features (demo mode)
- Landing page, RU/KK/EN language switcher, original logo
- Demo mode: 3 fictional students, 25 labelled synthetic listings, data kept in localStorage, works offline
- 5-step onboarding, profile editing with completion %
- Internship search, filters (city, format, pay, category, beginner, expired), sorting, pagination
- Matching engine (40/25/15/10/10 with renormalisation, hard eligibility checked separately), score breakdown, template explanations
- Skill-gap analysis, 4-week roadmap with task tracking and regeneration
- Saved internships and manual application-status tracking
- Resume analysis (PDF or pasted text) with consent and per-skill approval before the profile is updated
- Admin: Telegram text import → deterministic extraction → editable review → draft / publish / cancel; duplicate detection; status changes, archive, delete; categories
- Server-side authorization on API routes, rate limiting, PII redaction before AI calls

## Incomplete / unverified features
| Feature | State |
|---|---|
| Supabase mode (auth, DB persistence, private resume storage, admin API, RLS migration) | Code written and type-checks; **never run against a live project** |
| Gemini mode (extraction, explanations, AI roadmap, AI resume analysis, embeddings) | Code written; fallbacks tested with a mocked client; **no real API calls made** |
| Custom categories | Saved in demo mode only; no Supabase table |
| pgvector semantic search | Schema and `match_internships()` exist but aren't used; similarity is computed per request |
| Automated Telegram import | Adapter interface only (`src/lib/telegram/source-adapter.ts`) |
| Kazakh UI texts | Need review by a native speaker |
| Vercel deployment | Not done |

## Critical bugs
**None found.** Nothing blocks running the app or the demo. No code was changed during this audit.

## Non-critical issues found
1. **[High — matching module, not fixed]** If a student leaves the **optional graduation year** empty, internships that require current enrollment get eligibility `unknown`. Ranking puts all `unknown` items below every `eligible` one, so a strong match (e.g. 87%) falls out of the top 3 behind 37–53% matches. Reproduced: profile Python/SQL/Git, Computer Science, Astana, year 3 → top = 53%, 48%, 37%; adding `graduationYear: 2028` → top = 87%, 67%, 63%. The demo students all have a graduation year, so the live demo is unaffected. Possible fixes (decide when tasks are split): rank `unknown` together with `eligible` by score and show a warning, and/or make graduation year required in onboarding step 2.
2. **[Medium — tooling]** `playwright.config.ts` defaults to the system **Microsoft Edge** channel. On Linux/macOS or CI (e.g. Codex's environment), run `npx playwright install chromium` and set `PW_CHANNEL=chromium`.
3. **[Low — environment]** On the main Windows machine, Node is a portable install (`C:\Users\saken\AppData\Local\Programs\node-v24.22.3-win-x64`). New terminals may need it added to PATH.
4. **[Low]** In Supabase mode, a roadmap built for a non-UUID (demo) internship id is saved without `internship_id`.

## Remaining priority tasks
1. **P0:** Connect a Supabase project, apply `supabase/migrations/20261118000000_init.sql`, and run the authenticated journey end to end (register → onboarding → save → roadmap → resume upload → admin publish).
2. **P0:** Decide on and fix the eligibility-ranking issue (#1 above). Owner: matching module.
3. **P1:** Add a Gemini key and evaluate extraction on real, permitted channel posts. Record only measured accuracy.
4. **P1:** Deploy to Vercel (demo mode works with no environment variables).
5. **P1:** Native-speaker review of `src/lib/i18n/kk.ts`.
6. **P2:** Custom categories in Supabase, pgvector-backed similarity, authorised Telegram bot webhook.

## Notes for splitting work with Codex
- Codex reads `AGENTS.md`. It currently contains only Next.js 16 rules (this Next version has breaking changes; the docs are in `node_modules/next/dist/docs/`). Consider adding the module-ownership rules from `TEAM_TASKS.md` to it.
- **Frozen until tasks are divided:** `src/lib/matching/**`, `src/lib/extraction/**` (and `src/app/api/ai/extract`).
- Run `npm run check` before every PR; run `npm run build && npm run test:e2e` before merging.
