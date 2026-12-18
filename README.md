# Bowl Like Bumrah

Browser-first fast bowling action analyzer built with Next.js, TypeScript, MediaPipe Pose Landmarker, Prisma, and PostgreSQL. Videos stay on the user's phone; only 33 body landmarks per frame are sent to the server for deterministic scoring and leaderboard persistence.

## Run locally (under 10 minutes)

1. **Install dependencies** (Node.js >= 20.9, `pnpm`):
   ```bash
   pnpm install
   ```
2. **Set environment variables**:
   ```bash
   cp .env.example .env
   ```
   - `DATABASE_URL` — PostgreSQL connection string (optional for local dev; if omitted or unreachable locally, `lib/store.ts` falls back to in-memory storage). Required in Vercel production.
   - `REVIEW_KEY` — optional long random string. Reviewers open `/api/leaderboard?key=<REVIEW_KEY>` for every result with its breakdown.
   - `NEXT_PUBLIC_SITE_URL` — Base URL for OpenGraph metadata (e.g., `http://localhost:3000` locally, or your Vercel URL in production).
3. **Run database migrations** (if using PostgreSQL):
   ```bash
   pnpm prisma:migrate
   ```
4. **Start the dev server**:
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. **Run scoring unit tests & typecheck**:
   ```bash
   pnpm test
   pnpm exec tsc --noEmit
   ```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Production (`VERCEL`) | PostgreSQL connection string for Prisma (`results` table). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Base URL for metadata and `/r/[id]/opengraph-image` previews. |

## What's unfinished

- **Real-clip benchmark run (`EVAL.md`)**: `EVAL.md` still needs all 15+ real clips run on the live Vercel URL (on an Android phone) with actual `Got` scores and failure notes filled in.
- **Target threshold tuning (`SCORING.md`)**: Hand-tuned thresholds in `lib/scoring.ts` should be validated/tuned against real fast-bowling and edge-case clips during the live evaluation pass.

## Hours spent

- ~12–15 hours *(update with your exact logged hours before final submission)*.
