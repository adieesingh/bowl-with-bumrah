import type { Metadata } from "next";
import Link from "next/link";
import { ScoreParts } from "@/components/ScoreParts";
import { topTen } from "@/lib/store";

export const metadata: Metadata = { title: "Leaderboard | Bowl Like Bumrah" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const rows = await topTen();
  return (
    <section className="stack-lg anim-rise">
      <div className="split">
        <div className="stack-sm">
          <span className="kicker">Weekly standings</span>
          <h1>This week&apos;s top 10</h1>
          <p className="muted">
            Resets every Monday at 00:00 IST. This week&apos;s top 10 is available as JSON at{" "}
            <a href="/api/leaderboard">/api/leaderboard</a>.
          </p>
        </div>
        <Link className="btn btn-primary" href="/bowl">Bowl now</Link>
      </div>

      {rows.length === 0 ? (
        <div className="card card-lg stack card-start">
          <h2>No balls bowled yet this week</h2>
          <p className="muted">Be the first on this week&apos;s board by recording or uploading a front-view delivery.</p>
          <Link className="btn btn-secondary" href="/bowl">Bowl now</Link>
        </div>
      ) : (
        <ol className="list">
          {rows.map((r, i) => (
            <li className={`card rank-card${i < 3 ? ` is-top-${i + 1}` : ""}`} key={r.id}>
              <div className="rank-row-head">
                <span className="rank-num">#{String(i + 1).padStart(2, "0")}</span>
                <div className="rank-meta">
                  <div className="row">
                    <strong>{r.name}</strong>
                    <span className="muted">· {r.city}</span>
                  </div>
                  <div className="rank-bar" aria-hidden="true">
                    <div className="rank-bar-fill" style={{ width: `${Math.max(0, Math.min(100, r.score))}%` }} />
                  </div>
                </div>
                <span className="rank-score">{r.score}</span>
              </div>
              <details className="rank-details" open={i === 0}>
                <summary className="rank-toggle">How this score was calculated</summary>
                <div className="rank-details-body">
                  <p className="muted">Measured around peak wrist release and through delivery, compared against fast-bowling benchmarks.</p>
                  <ScoreParts parts={r.parts} />
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
