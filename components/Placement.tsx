export function Placement() {
  return (
    <div className="placement-card">
      <div className="split">
        <span className="kicker">Camera setup</span>
        <span className="muted">Side-on · Landscape · Bowl across screen (not toward phone)</span>
      </div>
      <svg
        viewBox="0 0 460 116"
        role="img"
        aria-label="Phone held sideways, level with your waist, side-on and about 8 steps away from the bowler"
      >
        <line x1="16" y1="92" x2="444" y2="92" stroke="var(--color-line-strong)" strokeWidth="2" />

        <g stroke="var(--color-text)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="34" y="42" width="28" height="18" rx="3" fill="var(--color-surface)" />
          <circle className="placement-cam-dot" cx="56" cy="51" r="2.5" fill="var(--color-primary)" stroke="none" />
          <path d="M48 60 L38 92 M48 60 L58 92 M48 60 V92" stroke="var(--color-muted)" />
        </g>

        <polygon className="placement-cone" points="64,51 354,18 354,92" fill="var(--color-primary)" />
        <line className="placement-sightline" x1="66" y1="51" x2="352" y2="51" stroke="var(--color-primary)" strokeWidth="2" strokeDasharray="6 6" />

        <g stroke="var(--color-text)" strokeWidth="2.5" strokeLinecap="round">
          <line x1="364" y1="42" x2="364" y2="92" />
          <line x1="373" y1="42" x2="373" y2="92" />
          <line x1="382" y1="42" x2="382" y2="92" />
          <line x1="362" y1="40" x2="371" y2="40" stroke="var(--color-primary)" />
          <line x1="375" y1="40" x2="384" y2="40" stroke="var(--color-primary)" />
        </g>

        <path className="placement-arrow" d="M236 80 H322 M314 74 L322 80 L314 86" stroke="var(--color-muted)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />

        <g className="placement-label">
          <text x="48" y="108" textAnchor="middle">Phone sideways</text>
          <text x="208" y="42" textAnchor="middle" className="placement-label-hi">8 big steps · Side-on view</text>
          <text x="279" y="108" textAnchor="middle">Run-up direction</text>
          <text x="373" y="108" textAnchor="middle">Crease</text>
        </g>
      </svg>
    </div>
  );
}
