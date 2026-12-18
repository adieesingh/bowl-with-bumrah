import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Replay } from "@/components/Replay";
import { Share } from "@/components/Share";
import { getResult } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ duplicate?: string }>;
};

const TARGETS: Record<string, string> = {
  arm: "Full marks: bowling arm within 10° of vertical",
  head: "Full marks: head within 0.45 torso lengths of the front foot",
  foot: "Full marks: front foot within 0.3 torso lengths of its hip",
  lean: "Full marks: body within 20° of vertical",
};

function tierLabel(score: number) {
  if (score >= 85) return "Yorker Precision";
  if (score >= 70) return "Sharp Pace Action";
  if (score >= 50) return "Developing Action";
  return "Early Reps";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getResult((await params).id);
  if (!r) return { title: "Bowl Like Bumrah" };
  const title = `${r.name} scored ${r.score}/100`;
  return { title, openGraph: { title, description: "Got the action? Prove it." } };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const r = await getResult(id);
  if (!r) notFound();
  const isDuplicate = query.duplicate === "1";

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, r.score)) / 100);

  return (
    <div className="stack-lg">
      {isDuplicate && (
        <div className="card coach-card stack-sm" role="status">
          <span className="kicker">Duplicate clip</span>
          <p>You&apos;ve already bowled this clip — showing the saved score without adding another leaderboard entry.</p>
        </div>
      )}
      <section className="card score-panel anim-rise">
        <span className="kicker">{r.name} · {r.city}</span>
        <h1>{r.name}&apos;s Bumrah Score</h1>
        <div className="score-ring-wrap score-reveal">
          <svg className="score-ring" viewBox="0 0 192 192" aria-hidden="true">
            <circle className="score-ring-track" cx="96" cy="96" r={radius} />
            <circle
              className="score-ring-progress"
              cx="96"
              cy="96"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="score-value">
            <span className="score">{r.score}</span>
            <span className="score-denom">/100</span>
          </div>
        </div>
        <span className="tier-pill">{tierLabel(r.score)}</span>
        <div className="row row-center">
          <Share score={r.score} />
          <Link className="btn btn-secondary" href="/bowl">Bowl again</Link>
        </div>
      </section>

      <Replay id={r.id} />

      <section className="stack anim-rise anim-delay-1" aria-labelledby="breakdown-heading">
        <div className="stack-sm">
          <h2 id="breakdown-heading">How your score was calculated</h2>
          <p className="muted">Measured across 3 frames around peak wrist release and compared against fast-bowling benchmarks.</p>
        </div>
        <ul className="list grid-2">
          {r.parts.map((p) => {
            const pct = Math.round((p.points / p.max) * 100);
            const barTone = pct >= 80 ? " is-high" : pct < 50 ? " is-low" : "";
            return (
              <li className="card part-card" key={p.key}>
                <div className="split">
                  <h3>{p.label}</h3>
                  <span className="tabular"><strong>{p.points}</strong><span className="muted">/{p.max}</span></span>
                </div>
                <div className="part-bar" aria-hidden="true">
                  <div className={`part-bar-fill${barTone}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="metric-target">{p.measured}</p>
                {TARGETS[p.key] && <p className="muted">{TARGETS[p.key]}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card coach-card stack">
        <span className="kicker">Coach focus</span>
        <h2>One thing to change</h2>
        <p>{r.tip}</p>
      </section>
    </div>
  );
}
