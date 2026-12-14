import assert from "node:assert";
import { scoreClip } from "../lib/scoring";
import type { Clip, Frame, Point } from "../lib/types";

type ClipOpts = {
  left?: boolean;
  still?: boolean;
  kneeBend?: number;
  elbowBend?: number;
  maxLiftDeg?: number;
  armAlwaysUp?: boolean;
  brightness?: number;
  people?: number;
  ankleVis?: number;
  torsoScale?: number;
  noPose?: boolean;
  xStep?: number;
  trunkLean?: number;
};

// Synthetic stick figure: runs left to right, arm swings over the top, releases at frame 30.
function makeClip(opts: ClipOpts = {}): Clip {
  const {
    left = false,
    still = false,
    kneeBend = 0,
    elbowBend = 0,
    maxLiftDeg = 180,
    armAlwaysUp = false,
    brightness = 120,
    people = 1,
    ankleVis = 1,
    torsoScale = 1,
    noPose = false,
    xStep = 10,
    trunkLean = 0,
  } = opts;

  const frames: Frame[] = Array.from({ length: 40 }, (_, i) => {
    if (noPose) return { t: (i + 0.5) / 20, pose: null, people: 0 };

    const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 1 }));
    const set = (k: number, x: number, y: number, v = 1) => (p[k] = { x: x / 1000, y: y / 1000, v });
    const x = still ? 500 : 200 + i * xStep;
    const progress = Math.min(i, 30) / 30;
    const targetRad = (maxLiftDeg * Math.PI) / 180;
    const a = armAlwaysUp ? Math.PI - targetRad : Math.PI - progress * targetRad;
    const [bowl, other] = left ? [0, 1] : [1, 0];

    const hipY = 560;
    const shY = hipY - 180 * torsoScale;
    const shX = x + 30 + trunkLean;
    const kneeY = hipY + 140 * torsoScale;
    const ankY = hipY + 280 * torsoScale;
    const seg = 90 * torsoScale;

    set(0, shX, shY - 50 * torsoScale);
    for (const s of [0, 1]) {
      set(11 + s, shX, shY);
      set(23 + s, x, hipY);
      set(25 + s, x + 20 + kneeBend, kneeY);
      set(27 + s, x + 40, ankY, ankleVis);
    }

    const elX = shX + seg * Math.sin(a);
    const elY = shY - seg * Math.cos(a);
    const wrA = a + (elbowBend * Math.PI) / 180;
    set(13 + bowl, elX, elY);
    set(15 + bowl, elX + seg * Math.sin(wrA), elY - seg * Math.cos(wrA));
    set(13 + other, shX + 10, shY + 80 * torsoScale);
    set(15 + other, shX + 20, shY + 160 * torsoScale);

    return { t: (i + 0.5) / 20, pose: p, people };
  });

  return { width: 1000, height: 1000, fps: 20, brightness, frames };
}

const scenarios: Array<{ name: string; clip: Clip }> = [
  { name: "1. Good side-on fast action (right)", clip: makeClip() },
  { name: "2. Left-arm good action (mirrored)", clip: makeClip({ left: true }) },
  { name: "3. Bent front knee", clip: makeClip({ kneeBend: 60 }) },
  { name: "4. Round-arm / tilted arm", clip: makeClip({ maxLiftDeg: 145 }) },
  { name: "5. Upright trunk / slow action", clip: makeClip({ trunkLean: -30, kneeBend: 30 }) },
  { name: "6. Batting-like (arms stay below nose)", clip: makeClip({ maxLiftDeg: 75 }) },
  { name: "7. Two people in frame", clip: makeClip({ people: 2 }) },
  { name: "8. Very dark clip", clip: makeClip({ brightness: 10 }) },
  { name: "9. Standing still", clip: makeClip({ still: true }) },
  { name: "10. Walking past camera (no overhead swing)", clip: makeClip({ maxLiftDeg: 25 }) },
  { name: "11. Bent-arm throw (elbow < 115 deg)", clip: makeClip({ elbowBend: 95 }) },
  { name: "12. Overarm throw / serve with run-up (known limit)", clip: makeClip({ xStep: 8, trunkLean: 10 }) },
  { name: "13. Front-on / minimal horizontal travel", clip: makeClip({ xStep: 1 }) },
  { name: "14. Feet out of frame", clip: makeClip({ ankleVis: 0.2 }) },
  { name: "15. Too far from camera", clip: makeClip({ torsoScale: 0.2 }) },
  { name: "16. No person found", clip: makeClip({ noPose: true }) },
  { name: "17. Arm already up (no upswing)", clip: makeClip({ armAlwaysUp: true }) },
];

const results = new Map<string, ReturnType<typeof scoreClip>>();
for (const s of scenarios) {
  const r = scoreClip(s.clip);
  results.set(s.name, r);
  console.log(
    r.ok
      ? `${s.name} => score ${r.score}/100 (${r.leftArm ? "left" : "right"}) | ${r.parts.map((p) => p.measured).join("; ")}`
      : `${s.name} => rejected: ${r.reason}`,
  );
}

const right = results.get("1. Good side-on fast action (right)")!;
const leftArm = results.get("2. Left-arm good action (mirrored)")!;
const bent = results.get("3. Bent front knee")!;
const roundArm = results.get("4. Round-arm / tilted arm")!;
const repeat = scoreClip(makeClip());

assert(right.ok && leftArm.ok && bent.ok && roundArm.ok && repeat.ok);
assert.equal(right.score, leftArm.score, "left arm must score the same as right arm");
assert.equal(right.score, repeat.score, "same clip run twice must give identical score");
assert(right.score > bent.score, "braced knee must beat bent knee");
assert(right.score > roundArm.score, "straight arm must beat round-arm");

for (const rejectedName of [
  "6. Batting-like (arms stay below nose)",
  "7. Two people in frame",
  "8. Very dark clip",
  "9. Standing still",
  "10. Walking past camera (no overhead swing)",
  "11. Bent-arm throw (elbow < 115 deg)",
  "13. Front-on / minimal horizontal travel",
  "14. Feet out of frame",
  "15. Too far from camera",
  "16. No person found",
  "17. Arm already up (no upswing)",
]) {
  assert(!results.get(rejectedName)!.ok, `${rejectedName} must be rejected`);
}

console.log("all checks passed");
