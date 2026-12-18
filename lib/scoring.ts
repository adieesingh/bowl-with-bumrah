import type { Clip, Part, Point, Scored } from "./types";

// MediaPipe Pose landmark indices.
const NOSE = 0;
const L = { sh: 11, el: 13, wr: 15, hip: 23, knee: 25, ank: 27 };
const R = { sh: 12, el: 14, wr: 16, hip: 24, knee: 26, ank: 28 };

type P = { x: number; y: number };
const mid = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const deg = (r: number) => (r * 180) / Math.PI;
/** Angle at b, in degrees. 180 = straight. */
const angle = (a: P, b: P, c: P) => {
  const d = Math.abs(deg(Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x)));
  return d > 180 ? 360 - d : d;
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const quantile = (a: number[], q: number) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((s.length - 1) * q))] ?? 0;
};
/** 1 inside [lo, hi], falling to 0 at `fade` units outside it. */
const band = (v: number, lo: number, hi: number, fade: number) =>
  clamp(v < lo ? 1 - (lo - v) / fade : v > hi ? 1 - (v - hi) / fade : 1);

const fail = (reason: string): Scored => ({ ok: false, reason });

export function scoreClip(clip: Clip): Scored {
  const { frames, width, height, brightness } = clip;
  if (brightness < 40) return fail("It's too dark for us to see your action. Try again in better light.");

  const seen = frames.filter((f) => f.pose);
  if (seen.length < 10 || seen.length < frames.length * 0.4)
    return fail("We couldn't see you. Step back so your whole body is in the frame.");
  if (frames.filter((f) => f.people > 1).length > frames.length * 0.3)
    return fail("We can see more than one person. Ask your friends to step out of the frame.");

  // Pixel space, so angles are not distorted by the video's aspect ratio.
  const poses = seen.map((f) => ({
    t: f.t,
    p: f.pose!.map((q: Point) => ({ x: q.x * width, y: q.y * height, v: q.v })),
  }));

  const feet = poses.filter((f) => f.p[L.ank].v > 0.5 || f.p[R.ank].v > 0.5).length;
  if (feet < poses.length * 0.6) return fail("We can't see your feet. Step back so your whole body is in the frame.");

  const torso = median(poses.map((f) => dist(mid(f.p[L.sh], f.p[R.sh]), mid(f.p[L.hip], f.p[R.hip]))));
  if (torso < height * 0.05) return fail("You're too far from the camera. Move it a bit closer.");

  // This version reads the bowler from the FRONT. Seen side-on, the two shoulders almost overlap.
  const shoulderWidth = median(poses.map((f) => Math.abs(f.p[L.sh].x - f.p[R.sh].x) / torso));
  if (shoulderWidth < 0.35)
    return fail("This looks like a side view. Film from the front, with the bowler running toward the camera.");

  // Release = the moment a wrist is highest above its own shoulder after swinging up from below.
  const hasUpswing = (i: number, side: typeof L) => {
    const atT = poses[i].t;
    return poses.some((f) => f.t < atT && atT - f.t <= 1.5 && f.p[side.wr].y > f.p[side.sh].y + torso * 0.25);
  };

  let best = { i: -1, lift: 0, left: false };
  let peakAny = 0;
  poses.forEach((f, i) => {
    for (const [side, left] of [[L, true], [R, false]] as const) {
      const lift = (f.p[side.sh].y - f.p[side.wr].y) / torso;
      if (f.p[side.wr].v > 0.25 && lift > peakAny) peakAny = lift;
      if (f.p[side.wr].v > 0.25 && lift > best.lift && hasUpswing(i, side)) best = { i, lift, left };
    }
  });
  const notBowling = "That doesn't look like a bowling action. Film from the front and bowl one ball, with your arm going right over the top.";
  if (best.i < 0 && peakAny >= 0.5) {
    return fail("Start recording a second or two earlier so we see your run-up and arm swinging up into release.");
  }
  if (best.i < 0 || best.lift < 0.5) return fail(notBowling);

  const arm = best.left ? L : R; // bowling arm
  const front = best.left ? R : L; // front leg is the opposite side
  const at = poses[best.i];
  const near = poses.slice(Math.max(0, best.i - 1), best.i + 2);
  if (Math.min(...near.map((f) => f.p[arm.wr].y)) >= at.p[NOSE].y) return fail(notBowling);
  if (Math.max(...near.map((f) => angle(f.p[arm.sh], f.p[arm.el], f.p[arm.wr]))) < 115) return fail(notBowling);

  // Run-up: seen from the front, the bowler gets bigger as they run toward the camera.
  const approach = poses.filter((f) => f.t >= at.t - 1.5 && f.t <= at.t);
  const size = (f: (typeof poses)[number]) => dist(mid(f.p[L.sh], f.p[R.sh]), mid(f.p[L.hip], f.p[R.hip]));
  if (approach.length < 6) return fail("Start recording a second or two earlier so we see your run-up.");
  const early = median(approach.slice(0, 3).map(size));
  const late = median(approach.filter((f) => at.t - f.t <= 0.5).map(size));
  if (late / early < 1.06) return fail("We didn't see you run toward the camera. Start a few steps back and run in.");

  // Use the bowler's torso size near release (not the smaller run-up median from far away)
  // so sideways offsets are not inflated when the bowler runs toward the camera.
  const releaseWindow = poses.filter((f) => f.t >= at.t - 0.5 && f.t <= at.t + 0.1);
  const releaseTorso = Math.max(
    torso,
    releaseWindow.length ? quantile(releaseWindow.map(size), 0.75) : median(near.map(size)),
  );

  // Median over the frames around release, so one jittery frame can't swing the score.
  const armTilt = median(
    near.map((f) => deg(Math.atan2(Math.abs(f.p[arm.wr].x - f.p[arm.sh].x), f.p[arm.sh].y - f.p[arm.wr].y))),
  );
  const headOff = median(near.map((f) => Math.abs(f.p[NOSE].x - f.p[front.ank].x) / releaseTorso));
  const footOff = median(near.map((f) => Math.abs(f.p[front.ank].x - f.p[front.hip].x) / releaseTorso));
  const bodyTilt = (f: (typeof poses)[number]) => {
    const s = mid(f.p[L.sh], f.p[R.sh]);
    const h = mid(f.p[L.hip], f.p[R.hip]);
    return deg(Math.atan2(Math.abs(s.x - h.x), Math.max(1e-3, h.y - s.y)));
  };
  const releaseLean = median(near.map(bodyTilt));
  // Also check body balance as the bowling arm comes down through delivery (up to 0.45s
  // after peak wrist, while the wrist is still above mid-torso) so an upright gather
  // before a sideways fall-away cannot hide the lean.
  const delivery = poses.filter(
    (f) => f.t >= at.t && f.t <= at.t + 0.45 && f.p[arm.wr].y <= f.p[arm.sh].y + releaseTorso * 0.6,
  );
  const deliveryLean = delivery.length >= 3 ? quantile(delivery.map(bodyTilt), 0.75) : releaseLean;
  const lean = Math.max(releaseLean, deliveryLean);

  const part = (key: string, label: string, measured: string, quality: number, max: number): Part => ({
    key, label, measured, points: Math.round(quality * max), max,
  });
  const parts = [
    part("arm", "Straight-up arm", `bowling arm from vertical: ${Math.round(armTilt)}°`, band(armTilt, 0, 5, 45), 30),
    part("head", "Head over front foot", `head offset from front foot: ${headOff.toFixed(2)} torso lengths`, band(headOff, 0, 0.3, 0.8), 25),
    part("foot", "Front foot in line", `front foot offset from its hip: ${footOff.toFixed(2)} torso lengths`, band(footOff, 0, 0.2, 0.6), 20),
    part("lean", "Tall, balanced body", `body tilt from vertical: ${Math.round(lean)}°`, band(lean, 0, 8, 32), 25),
  ];

  const tips: Record<string, string> = {
    arm: "Bring your arm straight over the top, close to your ear.",
    head: "Keep your head still and over your front foot as you let go.",
    foot: "Land your front foot in line with your hip, pointing at the target.",
    lean: "Stay tall. Don't fall away to the side as you release.",
  };
  const weakest = parts.reduce((a, b) => (b.max - b.points > a.max - a.points ? b : a));
  const tip =
    weakest.max - weakest.points === 0
      ? "Great alignment across all four checks — keep repeating this shape."
      : tips[weakest.key];

  return {
    ok: true,
    score: parts.reduce((n, p) => n + p.points, 0),
    parts,
    tip,
    leftArm: best.left,
    releaseT: at.t,
  };
}
