import assert from "node:assert";
import { scoreClip } from "../lib/scoring";
import type { Clip, Frame, Point } from "../lib/types";

// Synthetic stick figure: runs left to right, arm swings over the top, releases at frame 30.
function clip({ left = false, still = false, kneeBend = 0 } = {}): Clip {
  const frames: Frame[] = Array.from({ length: 40 }, (_, i) => {
    const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 1 }));
    const set = (k: number, x: number, y: number) => (p[k] = { x: x / 1000, y: y / 1000, v: 1 });
    const x = still ? 500 : 200 + i * 10;
    const a = Math.PI - (Math.min(i, 30) / 30) * Math.PI; // wrist: down -> straight up
    const [bowl, other] = left ? [0, 1] : [1, 0]; // offsets: 11/12 style pairs
    set(0, x + 30, 330);
    for (const s of [0, 1]) {
      set(11 + s, x + 30, 380);
      set(23 + s, x, 560);
      set(25 + s, x + 20 + kneeBend, 700);
      set(27 + s, x + 40, 840);
    }
    set(13 + bowl, x + 30 + 90 * Math.sin(a), 380 - 90 * Math.cos(a));
    set(15 + bowl, x + 30 + 180 * Math.sin(a), 380 - 180 * Math.cos(a));
    set(13 + other, x + 40, 460);
    set(15 + other, x + 50, 540);
    return { t: (i + 0.5) / 20, pose: p, people: 1 };
  });
  return { width: 1000, height: 1000, fps: 20, brightness: 120, frames };
}

const run = (c: Clip) => {
  const r = scoreClip(c);
  console.log(r.ok ? `score ${r.score} ${r.leftArm ? "left" : "right"}` : `rejected: ${r.reason}`);
  return r;
};

const right = run(clip());
const leftArm = run(clip({ left: true }));
const bent = run(clip({ kneeBend: 60 }));
const still = run(clip({ still: true }));
assert(right.ok && leftArm.ok && bent.ok);
assert.equal(right.score, leftArm.score, "left arm must score the same as right arm");
assert(right.score > bent.score, "braced knee must beat bent knee");
assert(!still.ok, "no run-up must be rejected");
assert(!run({ ...clip(), brightness: 10 }).ok);
console.log("all checks passed");
