import type { Part } from "@/lib/types";

const TARGETS: Record<string, string> = {
  arm: "Full marks: bowling arm within 10° of vertical",
  head: "Full marks: head within 0.45 torso lengths of the front foot",
  foot: "Full marks: front foot within 0.3 torso lengths of its hip",
  lean: "Full marks: body within 20° of vertical",
};

export function ScoreParts({ parts }: { parts: Part[] }) {
  return (
    <ul className="list grid-2">
      {parts.map((p) => {
        const pct = Math.round((p.points / p.max) * 100);
        const barTone = pct >= 80 ? " is-high" : pct < 50 ? " is-low" : "";
        return (
          <li className="card part-card" key={p.key}>
            <div className="split">
              <h3>{p.label}</h3>
              <span className="tabular">
                <strong>{p.points}</strong>
                <span className="muted">/{p.max}</span>
              </span>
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
  );
}
