import assert from "node:assert";
import { scoreClip } from "../lib/scoring";
import type { Clip, Frame, Point } from "../lib/types";

type ClipOpts = {
  left?: boolean;
  still?: boolean; // no run-up toward the camera
  elbowBend?: number;
  maxLiftDeg?: number;
  armAlwaysUp?: boolean;
  brightness?: number;
  people?: number;
  ankleVis?: number;
  farScale?: number;
  noPose?: boolean;
  sideOn?: boolean; // shoulders overlap, as in a side view
  headOff?: number; // px, head pushed sideways
  footOff?: number; // px, front foot placed sideways
  lean?: number; // px, shoulders pushed sideways over the hips
  deliveryLean?: number; // px, sideways lean that happens right after peak wrist
  armDropAfterRelease?: boolean; // wrist swings down after frame 30 (like a real delivery)
  lateTwistAfterDrop?: number; // px, sideways lean only after arm has dropped below mid-torso
  startScale?: number; // starting scale during run-up (smaller = runs in from farther back)
};

// Synthetic stick figure facing the camera: runs toward it (gets bigger), arm swings over the top,
// releases at frame 30. Real clips are needed to tune the thresholds; these only check the rules.
function makeClip(opts: ClipOpts = {}): Clip {
  const {
    left = false, still = false, elbowBend = 0, maxLiftDeg = 180, armAlwaysUp = false,
    brightness = 120, people = 1, ankleVis = 1, farScale = 1, noPose = false,
    sideOn = false, headOff = 0, footOff = 0, lean = 0, deliveryLean = 0,
    armDropAfterRelease = false, lateTwistAfterDrop = 0, startScale = 0.6,
  } = opts;

  const frames: Frame[] = Array.from({ length: 40 }, (_, i) => {
    if (noPose) return { t: (i + 0.5) / 20, pose: null, people: 0 };

    const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 1 }));
    const set = (k: number, x: number, y: number, v = 1) => (p[k] = { x: x / 1000, y: y / 1000, v });

    const progress = Math.min(i, 30) / 30;
    const sc = (still ? 1 : startScale + (1 - startScale) * progress) * farScale; // bigger as the bowler nears the camera
    const cx = 500;
    const hipY = 560;
    const shY = hipY - 180 * sc;
    const shHalf = sideOn ? 0 : 65 * sc;
    const post = Math.max(0, i - 30);
    const frameLean =
      i >= 36 && lateTwistAfterDrop
        ? lateTwistAfterDrop
        : post >= 2 && deliveryLean
          ? deliveryLean
          : lean;
    const shMid = cx + frameLean * sc;
    const targetRad = (maxLiftDeg * Math.PI) / 180;
    const drop = armDropAfterRelease && i > 30 ? Math.min(1, (i - 30) / 5) * 0.9 * Math.PI : 0;
    const a = armAlwaysUp ? Math.PI - targetRad : Math.PI - progress * targetRad - drop;
    const [bowl, other] = left ? [0, 1] : [1, 0];
    const frontLeg = left ? 1 : 0; // opposite side to the bowling arm
    const seg = 90 * sc;

    set(0, shMid + headOff * sc, shY - 50 * sc);
    for (const s of [0, 1]) {
      const side = s === 0 ? -1 : 1;
      set(11 + s, shMid + side * shHalf, shY);
      const hx = cx + side * 45 * sc;
      set(23 + s, hx, hipY);
      set(25 + s, hx, hipY + 140 * sc);
      set(27 + s, hx + (s === frontLeg ? footOff * sc : 0), hipY + 280 * sc, ankleVis);
    }

    const shBowl = shMid + (bowl === 0 ? -1 : 1) * shHalf;
    const elX = shBowl + seg * Math.sin(a);
    const elY = shY - seg * Math.cos(a);
    const wrA = a + (elbowBend * Math.PI) / 180;
    set(13 + bowl, elX, elY);
    set(15 + bowl, elX + seg * Math.sin(wrA), elY - seg * Math.cos(wrA));
    const shOther = shMid + (other === 0 ? -1 : 1) * shHalf;
    set(13 + other, shOther, shY + 80 * sc);
    set(15 + other, shOther, shY + 160 * sc);

    return { t: (i + 0.5) / 20, pose: p, people };
  });

  return { width: 1000, height: 1000, fps: 20, brightness, frames };
}

const scenarios: Array<{ name: string; clip: Clip }> = [
  { name: "1. Good front-view action (right)", clip: makeClip() },
  { name: "2. Left-arm good action (mirrored)", clip: makeClip({ left: true }) },
  { name: "3. Head falls off to the side", clip: makeClip({ headOff: 120 }) },
  { name: "4. Round-arm / tilted arm", clip: makeClip({ maxLiftDeg: 145 }) },
  { name: "5. Front foot splayed out", clip: makeClip({ footOff: 90 }) },
  { name: "6. Falling away to the side", clip: makeClip({ lean: 110 }) },
  { name: "7. Batting-like (arms stay below nose)", clip: makeClip({ maxLiftDeg: 75 }) },
  { name: "8. Two people in frame", clip: makeClip({ people: 2 }) },
  { name: "9. Very dark clip", clip: makeClip({ brightness: 10 }) },
  { name: "10. Standing still (no run-up)", clip: makeClip({ still: true }) },
  { name: "11. Walking past camera (no overhead swing)", clip: makeClip({ maxLiftDeg: 25 }) },
  { name: "12. Bent-arm throw (elbow < 115 deg)", clip: makeClip({ elbowBend: 95 }) },
  { name: "13. Side-on filming", clip: makeClip({ sideOn: true }) },
  { name: "14. Feet out of frame", clip: makeClip({ ankleVis: 0.2 }) },
  { name: "15. Too far from camera", clip: makeClip({ farScale: 0.2 }) },
  { name: "16. No person found", clip: makeClip({ noPose: true }) },
  { name: "17. Arm already up (no upswing)", clip: makeClip({ armAlwaysUp: true }) },
  { name: "18. Upright peak then falls away on delivery", clip: makeClip({ deliveryLean: 100, armDropAfterRelease: true }) },
  { name: "19. Good action with late follow-through twist", clip: makeClip({ armDropAfterRelease: true, lateTwistAfterDrop: 120 }) },
  { name: "20. Long run-up from far away (scale growth)", clip: makeClip({ startScale: 0.35, headOff: 30 }) },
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

const good = results.get("1. Good front-view action (right)")!;
const leftArm = results.get("2. Left-arm good action (mirrored)")!;
const repeat = scoreClip(makeClip());
assert(good.ok && leftArm.ok && repeat.ok);
assert.equal(good.score, leftArm.score, "left arm must score the same as right arm");
assert.equal(good.score, repeat.score, "same clip run twice must give identical score");
if (good.score === 100) {
  assert(!/Bring your arm|Keep your head|Land your front foot|Stay tall/i.test(good.tip), "perfect score must not give a defect tip");
}

for (const worse of [
  "3. Head falls off to the side",
  "4. Round-arm / tilted arm",
  "5. Front foot splayed out",
  "6. Falling away to the side",
  "18. Upright peak then falls away on delivery",
]) {
  const r = results.get(worse)!;
  assert(r.ok && good.score > r.score, `${worse} must score lower than a good action`);
}

const lateTwist = results.get("19. Good action with late follow-through twist")!;
const lateLean = lateTwist.ok ? lateTwist.parts.find((p) => p.key === "lean") : null;
assert(lateTwist.ok && lateLean?.points === 25, "late twist after the arm drops must not reduce lean score");
const earlyDrop = results.get("18. Upright peak then falls away on delivery")!;
assert(earlyDrop.ok && earlyDrop.score < lateTwist.score, "falling away during delivery must score lower than late twist");

const longRun = results.get("20. Long run-up from far away (scale growth)")!;
const longRunHead = longRun.ok ? longRun.parts.find((p) => p.key === "head") : null;
assert(longRun.ok && longRunHead && longRunHead.points >= 20, "long run-up scale growth must not inflate head offset");

for (const rejected of [
  "7. Batting-like (arms stay below nose)",
  "8. Two people in frame",
  "9. Very dark clip",
  "10. Standing still (no run-up)",
  "11. Walking past camera (no overhead swing)",
  "12. Bent-arm throw (elbow < 115 deg)",
  "13. Side-on filming",
  "14. Feet out of frame",
  "15. Too far from camera",
  "16. No person found",
  "17. Arm already up (no upswing)",
]) {
  assert(!results.get(rejected)!.ok, `${rejected} must be rejected`);
}

const side = results.get("13. Side-on filming")!;
assert(!side.ok && /side view/i.test(side.reason), "side-on clips must say they are a side view");

console.log("all checks passed");
