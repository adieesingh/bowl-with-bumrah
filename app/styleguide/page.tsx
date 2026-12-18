import type { Metadata } from "next";

export const metadata: Metadata = { title: "Style guide | Bowl Like Bumrah" };

const colors = [
  "bg",
  "surface",
  "surface-elevated",
  "text",
  "muted",
  "primary",
  "on-primary",
  "secondary-accent",
  "accent",
  "success",
  "danger",
  "line",
  "line-strong",
];
const sizes = ["xs", "sm", "md", "lg", "xl", "score"];
const spaces = [1, 2, 3, 4, 5, 6];
const buttons = ["primary", "secondary", "ghost"];
const states = ["default", "hover", "active", "focus", "disabled"];

export default function Page() {
  return (
    <section className="stack-lg">
      <h1>Style guide</h1>

      <div className="card stack">
        <h2>Colours</h2>
        <div className="grid-2">
          {colors.map((c) => (
            <div className="row" key={c}>
              <span className="sg-swatch" style={{ background: `var(--color-${c})` }} aria-hidden="true" />
              <code>--color-{c}</code>
            </div>
          ))}
        </div>
      </div>

      <div className="card stack">
        <h2>Type</h2>
        {sizes.map((s) => <p key={s} className="sg-type" style={{ fontSize: `var(--size-${s})` }}>--size-{s}</p>)}
        <p className="sg-display">Anton for headings</p>
        <p>Inter for everything else</p>
      </div>

      <div className="card stack">
        <h2>Spacing</h2>
        {spaces.map((s) => (
          <div className="row" key={s}>
            <span className="sg-space" style={{ width: `var(--space-${s})` }} aria-hidden="true" />
            <code>--space-{s}</code>
          </div>
        ))}
      </div>

      <div className="card stack">
        <h2>Radius and shadow</h2>
        <div className="grid-2">
          <div className="sg-radius-box">--radius (12px), --shadow</div>
          <div className="sg-radius-box" style={{ borderRadius: "var(--radius-sm)" }}>--radius-sm (8px)</div>
        </div>
      </div>

      <div className="card stack">
        <h2>Buttons</h2>
        {buttons.map((b) => (
          <div className="row" key={b}>
            {states.map((s) => (
              <button key={s} className={`btn btn-${b} is-${s}`} disabled={s === "disabled"}>{b} {s}</button>
            ))}
          </div>
        ))}
      </div>

      <div className="card stack">
        <h2>Inputs</h2>
        <div className="grid-2">
          <label className="field">Default<input className="input" placeholder="First name" /></label>
          <label className="field">Focus<input className="input is-focus" defaultValue="Asha" /></label>
          <label className="field">Filled<input className="input" defaultValue="Pune" /></label>
          <label className="field">Error<input className="input" aria-invalid="true" defaultValue="" /></label>
          <label className="field">Disabled<input className="input" disabled defaultValue="Mumbai" /></label>
        </div>
      </div>

      <div className="card stack">
        <h2>Progress</h2>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: "60%" }} />
        </div>
      </div>
    </section>
  );
}
