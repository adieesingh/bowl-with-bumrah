# Bowl Like Bumrah (practice project)

Practice project. Not affiliated with L&T Finance or Jasprit Bumrah.

## Run locally
1. Node 20.9 or newer
2. `npm install`
3. `cp .env.example .env.local` (leave `DATABASE_URL` empty to use in-memory storage)
4. `npm run dev` and open http://localhost:3000
5. `npm test` checks the scoring rules

## Deploy
1. Create a PostgreSQL database (for example, with Supabase) and set `DATABASE_URL` to its Prisma-compatible connection string.
2. Run `npm run prisma:migrate` to create the schema.
3. Import the repo into Vercel and set `DATABASE_URL` and `NEXT_PUBLIC_SITE_URL`.

## Unfinished
- Thresholds are not yet tuned on real clips (see EVAL.md).
- Not yet tested on a real Android phone.
- Scores can be faked by someone who edits the landmark data (see DECISIONS.md).

## Hours spent
TODO: fill in honestly.
