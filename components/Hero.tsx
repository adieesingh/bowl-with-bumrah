import Image from "next/image";

const SKELETON_LINES: [number, number, number, number][] = [
  [201, 108, 201, 68],
  [201, 68, 202, 32],
  [208, 112, 162, 175],
  [210, 116, 196, 148],
  [196, 148, 224, 158],
  [162, 175, 196, 218],
  [196, 218, 224, 260],
  [162, 175, 124, 212],
  [124, 212, 90, 244],
];

const JOINTS: [number, number][] = [
  [202, 32],
  [201, 68],
  [201, 108],
  [210, 116],
  [196, 148],
  [224, 158],
  [162, 175],
  [196, 218],
  [224, 260],
  [124, 212],
  [90, 244],
];

export function Hero() {
  return (
    <figure className="hero-visual">
      <div className="hero-frame">
        <div className="hero-pan">
          <Image
            src="/images/bumrah-action.jpg"
            width={1200}
            height={900}
            alt="Fast bowler in a side-on release position with a braced front leg and vertical bowling arm"
            className="hero-img"
            preload
          />
          <svg
            className="hero-overlay"
            viewBox="0 0 400 300"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <g className="hero-reticle" fill="none" strokeWidth="1.75" strokeLinecap="round">
              <path d="M16 32 V16 H32" />
              <path d="M368 16 H384 V32" />
              <path d="M16 268 V284 H32" />
              <path d="M368 284 H384 V268" />
            </g>

            <line className="hero-axis" x1="201" y1="20" x2="201" y2="118" strokeDasharray="3 4" strokeWidth="1.5" />

            <g className="hero-skeleton" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {SKELETON_LINES.map(([x1, y1, x2, y2], idx) => (
                <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
              ))}
            </g>
            <g className="hero-joints">
              {JOINTS.map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="3.5" />
              ))}
            </g>

            <path
              className="hero-trail"
              d="M202 30 Q 285 95, 354 248"
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <g className="hero-stumps" fill="none" strokeWidth="2.2" strokeLinecap="round">
              <line x1="354" y1="220" x2="354" y2="254" />
              <line x1="362" y1="220" x2="362" y2="254" />
              <line className="hero-stump-fly" x1="370" y1="220" x2="370" y2="254" />
              <line className="hero-bail-fly" x1="353" y1="217" x2="369" y2="217" />
            </g>
            <circle className="hero-ball" r="5" cx="0" cy="0">
              <animateMotion
                dur="2.8s"
                repeatCount="indefinite"
                keyPoints="0;1;1"
                keyTimes="0;0.58;1"
                calcMode="spline"
                keySplines="0.35 0 0.25 1; 0 0 1 1"
                path="M202 30 Q 285 95, 354 248"
              />
            </circle>
          </svg>
        </div>
      </div>
      <figcaption className="hero-hud">
        <span className="hero-hud-live">
          <span className="rec-dot" aria-hidden="true" />
          <strong>Coach benchmark</strong> · Side-on pose tracking
        </span>
        <span className="tabular">33 joints · 100 pts</span>
      </figcaption>
    </figure>
  );
}
