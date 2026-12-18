import Image from "next/image";

const SKELETON_LINES: [number, number, number, number][] = [
  // Right bowling arm (vertical overhead release)
  [173, 32, 172, 66],
  [172, 66, 186, 105],
  // Shoulders (square to camera — front view)
  [186, 105, 230, 111],
  // Left arm (tucked near chest)
  [230, 111, 234, 160],
  [234, 160, 207, 152],
  // Torso frame
  [186, 105, 184, 166],
  [230, 111, 212, 170],
  [184, 166, 212, 170],
  // Back leg (bowler's right)
  [184, 166, 188, 216],
  [188, 216, 192, 249],
  // Planted front leg (bowler's left)
  [212, 170, 208, 219],
  [208, 219, 206, 273],
];

const JOINTS: [number, number][] = [
  [215, 96],
  [173, 32],
  [172, 66],
  [186, 105],
  [230, 111],
  [234, 160],
  [207, 152],
  [184, 166],
  [212, 170],
  [188, 216],
  [192, 249],
  [208, 219],
  [206, 273],
];

export function Hero() {
  return (
    <figure className="hero-visual">
      <div className="hero-frame">
        <div className="hero-pan">
          <Image
            src="/images/bumrah-front-v2.jpg"
            width={1152}
            height={864}
            alt="Fast bowler facing the camera at the point of release with a braced front leg and vertical bowling arm"
            className="hero-img"
            preload
          />
          <div className="hero-scanline" aria-hidden="true" />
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

            {/* Vertical reference axis for the bowling arm */}
            <line className="hero-axis" x1="173" y1="14" x2="173" y2="112" strokeDasharray="3 4" strokeWidth="1.5" />

            {/* Subtle pulsing release rings right on the cricket ball in the bowler's hand */}
            <circle className="hero-pulse-ring" cx="173" cy="30" r="8" fill="none" strokeWidth="1.8" />
            <circle className="hero-pulse-ring hero-pulse-ring-2" cx="173" cy="30" r="8" fill="none" strokeWidth="1.4" />

            <g className="hero-skeleton" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              {SKELETON_LINES.map(([x1, y1, x2, y2], idx) => (
                <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
              ))}
            </g>
            <g className="hero-joints">
              {JOINTS.map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="3.2" />
              ))}
            </g>

            {/* Broadcast angle callout badge next to the overhead arm */}
            <g className="hero-callout">
              <rect x="96" y="26" width="60" height="22" rx="11" />
              <text x="126" y="40.5" textAnchor="middle">ARM 3°</text>
            </g>
          </svg>
        </div>
      </div>
      <figcaption className="hero-hud">
        <span className="hero-hud-live">
          <span className="rec-dot" aria-hidden="true" />
          <strong>Coach benchmark</strong> · Front-view pose tracking
        </span>
        <span className="tabular">33 joints · 100 pts</span>
      </figcaption>
    </figure>
  );
}
