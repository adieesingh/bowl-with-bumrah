import Link from "next/link";
import { Hero } from "@/components/Hero";

const steps = [
  {
    num: "01",
    title: "Prop the phone side-on",
    desc: "About 8 big steps back at waist height so your full run-up and feet stay in frame.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="7" width="14" height="10" rx="2" />
        <path d="M17 10l4-2v8l-4-2z" />
      </svg>
    ),
  },
  {
    num: "02",
    title: "Bowl one ball",
    desc: "Record live for up to 15 seconds or upload an existing clip from your phone.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 8.5c2 2 5 2 7 0M8.5 15.5c2-2 5-2 7 0" />
      </svg>
    ),
  },
  {
    num: "03",
    title: "Get your score and send it to the group",
    desc: "Video stays on your phone. Only joint angles are scored out of 100.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20V10M18 20V4M6 20v-4" />
      </svg>
    ),
  },
];

const scoringParts = [
  { pts: "30", label: "Braced front knee", target: "170° or straighter at release", detail: "Locks your front leg into the pitch so momentum drives the ball forward." },
  { pts: "25", label: "Straight-up arm", target: "Within 10° of vertical", detail: "High release over the top, close to your ear—just like Bumrah's sling." },
  { pts: "20", label: "Body lean", target: "10°–35° forward lean", detail: "Chest driving toward the batsman over your braced front leg at release." },
  { pts: "25", label: "Late, far release", target: "0.2–1.0 torso lengths ahead", detail: "Holding the ball slightly longer and releasing out in front of your front foot." },
];

export default function Home() {
  return (
    <>
      <section className="hero anim-rise">
        <div className="stack">
          <span className="kicker">
            <span className="kicker-dot" aria-hidden="true" />
            Side-on pace analyzer
          </span>
          <h1>Got the action? Prove it.</h1>
          <p className="lead">Bowl one ball. We&apos;ll tell you how close you are to Bumrah.</p>
          <div className="row">
            <Link className="btn btn-primary" href="/bowl">Bowl now</Link>
          </div>
          <p className="muted">Runs in your browser. Video never leaves your phone.</p>
        </div>
        <Hero />
      </section>

      <section className="stack anim-rise anim-delay-1" aria-labelledby="how-heading">
        <h2 id="how-heading">How it works</h2>
        <ol className="list grid-3">
          {steps.map((s) => (
            <li className="card step-card" key={s.num}>
              <div className="step-head">
                <span className="step-num tabular">{s.num}</span>
                <span className="step-icon" aria-hidden="true">{s.icon}</span>
              </div>
              <h3>{s.title}</h3>
              <p className="muted">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="stack anim-rise anim-delay-2" aria-labelledby="scoring-heading">
        <div className="split">
          <div className="stack-sm">
            <h2 id="scoring-heading">How we score your action</h2>
            <p className="muted">We track 33 body landmarks at 20 FPS, detect peak release, and score 4 pace benchmarks (mirrored fairly for left-arm bowlers).</p>
          </div>
          <span className="tier-pill tabular">100 pts total</span>
        </div>
        <div className="grid-2">
          {scoringParts.map((m) => (
            <div className="card part-card scoring-card" key={m.label}>
              <div className="split">
                <h3>{m.label}</h3>
                <span className="metric-pts tabular">{m.pts} pts</span>
              </div>
              <p className="metric-target">{m.target}</p>
              <p className="muted">{m.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
