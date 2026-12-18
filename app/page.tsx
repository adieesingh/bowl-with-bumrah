import Link from "next/link";
import { Hero } from "@/components/Hero";

const steps = [
  {
    num: "01",
    title: "Prop the phone facing you",
    desc: "Vertical mode, on a stand at waist height, in front of where you finish. Your full run-up and feet stay in frame.",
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
    desc: "Video stays on your phone. Only body joint positions are sent, then scored out of 100.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20V10M18 20V4M6 20v-4" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <>
      <section className="hero anim-rise">
        <div className="stack">
          <span className="kicker">
            <span className="kicker-dot" aria-hidden="true" />
            Front-view action analyzer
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
    </>
  );
}
