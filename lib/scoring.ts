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
  const notBowling = "That doesn't look like a bowling action. Film side-on and bowl one ball, with your arm going right over the top.";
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

  // Run-up: the hips must travel before release. This also gives the bowling direction.
  const hipX = (f: (typeof poses)[number]) => mid(f.p[L.hip], f.p[R.hip]).x;
  const start = poses.find((f) => at.t - f.t <= 1.5) ?? poses[0];
  const travel = (hipX(at) - hipX(start)) / torso;
  if (Math.abs(travel) < 0.4) return fail("We didn't see a run-up. Start a few steps back and film from the side.");
  const dir = Math.sign(travel);

  // Median over the frames around release, so one jittery frame can't swing the score.
  const knee = median(near.map((f) => angle(f.p[front.hip], f.p[front.knee], f.p[front.ank])));
  const armTilt = median(
    near.map((f) => deg(Math.atan2(Math.abs(f.p[arm.wr].x - f.p[arm.sh].x), f.p[arm.sh].y - f.p[arm.wr].y))),
  );
  const trunk = median(
    near.map((f) => {
      const s = mid(f.p[L.sh], f.p[R.sh]);
      const h = mid(f.p[L.hip], f.p[R.hip]);
      return deg(Math.atan2((s.x - h.x) * dir, h.y - s.y));
    }),
  );
  const reach = median(near.map((f) => ((f.p[arm.wr].x - f.p[front.ank].x) * dir) / torso));

  const part = (key: string, label: string, measured: string, quality: number, max: number): Part => ({
    key, label, measured, points: Math.round(quality * max), max,
  });
  const parts = [
    part("knee", "Braced front knee", `front knee at release: ${Math.round(knee)}°`, clamp((knee - 120) / 50), 30),
    part("arm", "Straight-up arm", `bowling arm from vertical: ${Math.round(armTilt)}°`, band(armTilt, 0, 10, 45), 25),
    part("trunk", "Body lean", `trunk lean at release: ${Math.round(trunk)}°`, band(trunk, 10, 35, 30), 20),
    part("reach", "Late, far release", `hand ahead of front foot: ${reach.toFixed(2)} torso lengths`, band(reach, 0.2, 1, 0.8), 25),
  ];

  const tips: Record<string, string> = {
    knee: "Land with a firm front leg. Try not to let that knee fold as you let go.",
    arm: "Bring your arm straight over the top, close to your ear.",
    trunk: "Lean your chest forward over the front leg as you release.",
    reach: "Hold the ball a fraction longer and release it out in front of your front foot.",
  };
  const weakest = parts.reduce((a, b) => (b.max - b.points > a.max - a.points ? b : a));

  return {
    ok: true,
    score: parts.reduce((n, p) => n + p.points, 0),
    parts,
    tip: tips[weakest.key],
    leftArm: best.left,
    releaseT: at.t,
  };
}
