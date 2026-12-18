import { timingSafeEqual } from "node:crypto";
import { allResults, topTen, weekStart } from "@/lib/store";

export const dynamic = "force-dynamic";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * GET /api/leaderboard           -> this week's top 10, the same fields the page shows.
 * GET /api/leaderboard?key=KEY   -> reviewers (KEY = REVIEW_KEY env var): every kept result with the
 *                                   measured breakdown, tip and result link.
 */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  const secret = process.env.REVIEW_KEY ?? "";
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;

  try {
    if (key !== null) {
      if (secret === "" || !same(key, secret)) return Response.json({ error: "Wrong review key." }, { status: 401 });
      const rows = await allResults();
      return Response.json({
        view: "review",
        note: "Every kept result (last 30 days), newest first. Scores come from the app's own /api/score endpoint; there is no seed data.",
        count: rows.length,
        entries: rows.map((r) => ({
          name: r.name,
          city: r.city,
          score: r.score,
          submittedAt: r.createdAt,
          breakdown: r.parts,
          tip: r.tip,
          resultUrl: `${site}/r/${r.id}`,
        })),
      });
    }

    const rows = await topTen();
    return Response.json({
      view: "public",
      weekStartsAt: weekStart(),
      entries: rows.map((r, i) => ({ rank: i + 1, name: r.name, city: r.city, score: r.score, submittedAt: r.createdAt })),
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Couldn't load the leaderboard." }, { status: 500 });
  }
}
