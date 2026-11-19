# InternAI KZ

> *Твоя первая карьера начинается здесь.* — AI-powered internship discovery and career guidance for university students in Kazakhstan.

InternAI KZ turns internship announcements, which are scattered across university Telegram channels, career centres and company pages, into structured, searchable listings. It then matches them to each student with a transparent, explainable algorithm.

**Status:** a working MVP for ITFest 2026 Startup Battle. See [PROGRESS.md](PROGRESS.md) for exactly what works and what doesn't.

---

## Quick start (demo mode — no keys, works offline)

Requirements: Node.js ≥ 20 (tested on Node 24.22 LTS).

```bash
npm install
npm run dev          # http://localhost:3000
```

Open the site and click **«Попробовать демо»**. With no environment variables at all, the app runs in demo mode:

- 3 fictional students and 25 fictional internships, all labelled «Демо-вакансия»
- deterministic matching, extraction, roadmap and resume analysis (no AI provider needed)
- everything you do is stored in your browser's `localStorage`

After `npm install`, demo mode works without an internet connection. Fonts are bundled through the `geist` package.

## Full mode (optional)

Copy `.env.example` to `.env.local` and fill in what you have:

| Variable | Enables |
|---|---|
| `GEMINI_API_KEY` | Gemini extraction, AI explanations, AI roadmaps, AI resume analysis, embedding-based semantic matching (server-only) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `..._ANON_KEY`) | Real accounts, Postgres persistence, private resume storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Deleting the auth user on «Удалить мои данные» (server-only) |
| `DEMO_MODE=disabled` | Turns off the demo sandbox in production |

Each feature degrades gracefully. If Gemini is missing or fails, the deterministic engines are used and the UI says so.

### Database setup (Supabase)

1. Create a Supabase project. Copy the URL and publishable/anon key into `.env.local`.
2. Apply the schema. Either:
   - with the CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`, or
   - paste `supabase/migrations/20261118000000_init.sql` into the SQL editor and run it.
3. (Optional) Run `supabase/seed.sql` for 3 synthetic listings.
4. Register in the app, then promote yourself to admin:
   `update public.profiles set role = 'admin' where email = 'you@example.com';`
5. In Auth → URL configuration, add `http://localhost:3000/auth/callback` (and your Vercel URL) to the redirect URLs.

The schema includes all 13 tables from the spec, RLS on every table, a private `resumes` storage bucket with per-user folder policies, pgvector columns plus a `match_internships()` function, and triggers that keep `profile_skills` and `internship_skills` in sync.

## Scripts

```bash
npm run dev         # development server
npm run build       # production build
npm run start       # serve the production build
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint
npm test            # Vitest unit tests (61)
npm run test:e2e    # Playwright E2E (13); run `npm run build` first
```

E2E tests use the system **Microsoft Edge** by default (`channel: msedge`), so no browser download is needed on Windows. On macOS/Linux, run `npx playwright install chromium` and set `PW_CHANNEL=chromium`.

## Architecture

```
src/
  app/                     Next.js App Router (pages are thin wrappers)
    (app)/...              Pages inside the app shell (dashboard, internships, admin, …)
    api/                   Route handlers: ai/*, resume/analyze, admin/*, account, status
    auth/callback          Supabase email/OAuth callback
  proxy.ts                 Session refresh + optimistic route gate (Next 16 "proxy")
  lib/                     Business logic — framework-free, unit-tested
    matching/              Deterministic scoring engine + grounded explanations
    extraction/            Telegram parser, AI grounding checks, duplicate detection
    roadmap/               Roadmap generator + verified-resource registry
    resume/                Resume analyzer + PII redaction
    skills/taxonomy.ts     Canonical skills, aliases, relations, learning topics
    ai/                    Gemini wrapper (server-only) + orchestration with fallbacks
    auth/access.ts         Pure authorization decisions
    store/                 Repository interface; demo (localStorage) & Supabase repos
    i18n/                  ru (source of truth), kk, en dictionaries
    demo/                  Synthetic students, internships, sample announcement
    telegram/              Source-adapter interface for future authorised bot import
  components/              UI (shadcn-style primitives on Radix, views, admin, landing)
supabase/                  Migrations + seed
tests/unit/                Vitest
e2e/                       Playwright
docs/startup/              Pitch & business documentation
```

### Key design decisions

- **Scores are never produced by the LLM.** `lib/matching/engine.ts` computes skills (40%), semantic (25%), category (15%), location (10%) and format (10%). If embeddings are unavailable, the weights are renormalised. Hard eligibility rules (enrollment, study year, major, language) are evaluated separately. Gemini only rephrases the computed facts, and its text is rejected if it changes the percentage or promises hiring.
- **AI output is grounded.** Every Gemini extraction is checked against the source text. URLs, salaries, deadlines, cities and skills that don't appear in the post are removed and flagged for admin review.
- **One repository interface, two implementations.** UI code doesn't know whether it's talking to localStorage or Supabase.
- **Authorization lives on the server.** Admin route handlers re-verify the session and DB role, and RLS enforces the same rule. The UI admin check is cosmetic. A demo "admin" can only change its own browser storage and can never write to the shared database.

## Deployment (Vercel)

1. Push the repo to GitHub and import it into Vercel. The framework is detected automatically.
2. Add the environment variables from the table above. With none, the deployment runs as a public demo.
3. Add `https://<your-app>.vercel.app/auth/callback` to the Supabase redirect URLs.

Note: the AI rate limiter is in-memory, per instance. Use a shared store if you need strict limits.

## Responsible AI & privacy (summary)

Every AI feature is disclosed in the UI. Resume processing requires explicit consent, and sending text to Gemini requires a second, separate opt-in. Text is de-identified first: name, email, phone, IIN and links are removed. Resume files are stored privately and can be deleted along with the whole account. Raw resume text is never stored or logged. Full statement: [docs/startup/03-ai-architecture-and-responsible-ai.md](docs/startup/03-ai-architecture-and-responsible-ai.md).

Companies that publish internships in the university channel are **partners of the university, not of InternAI KZ**.
