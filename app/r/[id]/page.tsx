import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Replay } from "@/components/Replay";
import { ScoreParts } from "@/components/ScoreParts";
import { Share } from "@/components/Share";
import { getResult } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ duplicate?: string }>;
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
          <p className="muted">Measured around peak wrist release and through delivery, compared against fast-bowling benchmarks.</p>
        </div>
        <ScoreParts parts={r.parts} />
      </section>

      <section className="card coach-card stack">
        <span className="kicker">Coach focus</span>
        <h2>One thing to change</h2>
        <p>{r.tip}</p>
      </section>
    </div>
  );
}
