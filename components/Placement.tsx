export function Placement() {
  return (
    <div className="placement-card">
      <div className="split">
        <span className="kicker">Camera setup</span>
        <span className="muted">Front view · Vertical · Bowler runs toward the phone</span>
      </div>
      <svg
        viewBox="0 0 460 116"
        role="img"
        aria-label="Phone upright on a stand at waist height, behind the stumps and facing the bowler, who runs toward it from 8 or more big steps away"
      >
        <line x1="16" y1="92" x2="444" y2="92" stroke="var(--color-line-strong)" strokeWidth="2" />

        <polygon className="placement-cone" points="388,60 112,16 112,92" fill="var(--color-primary)" />
        <line className="placement-sightline" x1="386" y1="60" x2="114" y2="60" stroke="var(--color-primary)" strokeWidth="2" strokeDasharray="6 6" />

        <g stroke="var(--color-text)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="70" cy="40" r="6" />
          <path d="M70 46 L68 68 M68 68 L58 92 M68 68 L80 92 M69 52 L82 60 M69 52 L58 60" />
        </g>

        <path className="placement-arrow" d="M96 80 H170 M162 74 L170 80 L162 86" stroke="var(--color-muted)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />

        <g stroke="var(--color-text)" strokeWidth="2.5" strokeLinecap="round">
          <line x1="324" y1="56" x2="324" y2="92" />
          <line x1="332" y1="56" x2="332" y2="92" />
          <line x1="340" y1="56" x2="340" y2="92" />
        </g>

        <g stroke="var(--color-text)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="392" y="46" width="16" height="28" rx="3" fill="var(--color-surface)" />
          <circle className="placement-cam-dot" cx="400" cy="51" r="2.5" fill="var(--color-primary)" stroke="none" />
          <path d="M400 74 L388 92 M400 74 L412 92 M400 74 V92" stroke="var(--color-muted)" />
        </g>

        <g className="placement-label">
          <text x="70" y="108" textAnchor="middle">Run-up</text>
          <text x="232" y="42" textAnchor="middle" className="placement-label-hi">8+ big steps · Front view</text>
          <text x="326" y="108" textAnchor="middle">Stumps</text>
          <text x="402" y="108" textAnchor="middle">Phone</text>
        </g>
      </svg>
      <p className="muted">
        Record in vertical mode and keep your full run-up, feet and follow-through in frame. Stay safe: shadow-bowl
        or use a soft ball, and keep the phone behind the stumps or a net.
      </p>
    </div>
  );
}
