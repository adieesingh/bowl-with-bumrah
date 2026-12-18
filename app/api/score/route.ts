import { createHash, randomBytes } from "node:crypto";
import { scoreClip } from "@/lib/scoring";
import { saveResult } from "@/lib/store";
import type { Clip, Frame, Point } from "@/lib/types";

const say = (error: string, status: number) => Response.json({ error }, { status });
const num = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const point = (p: Point) => !!p && num(p.x) && num(p.y) && num(p.v);
const frame = (f: Frame, i: number, fps: number) =>
  !!f && num(f.t) && Math.abs(f.t - (i + 0.5) / fps) < 0.01 && num(f.people) &&
  (f.pose === null || (Array.isArray(f.pose) && f.pose.length === 33 && f.pose.every(point)));

function valid(c: Clip) {
  return !!c && num(c.width) && num(c.height) && num(c.brightness) && c.fps === 20 &&
    c.width > 0 && c.height > 0 && Array.isArray(c.frames) && c.frames.length > 0 &&
    c.frames.length <= 310 && c.frames.every((f, i) => frame(f, i, c.fps));
}

// Best effort only: each serverless instance has its own counter.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 60_000);
  recent.push(Date.now());
  hits.set(ip, recent);
  return recent.length > 6;
}

export async function POST(req: Request) {
  if (limited(req.headers.get("x-forwarded-for") ?? "local")) return say("Too many balls. Wait a minute.", 429);

  const text = await req.text();
  if (text.length > 4_000_000) return say("That clip is too big to check.", 413);
  let body: { name?: unknown; city?: unknown; clip?: Clip; videoHash?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return say("Bad request.", 400);
  }

  const clean = (v: unknown) => (typeof v === "string" ? v.trim().split(/\s+/)[0].replace(/[^\p{L}\p{M}'-]/gu, "").slice(0, 20) : "");
  const name = clean(body?.name);
  const city = typeof body?.city === "string" ? body.city.replace(/[^\p{L}\p{M} '-]/gu, "").trim().slice(0, 30) : "";
  if (!name || !city) return say("Tell us your first name and city.", 400);
  if (!body.clip || !valid(body.clip)) return say("Bad request.", 400);

  const scored = scoreClip(body.clip);
  if (!scored.ok) return say(scored.reason, 422);

  const id = randomBytes(12).toString("base64url");
  const videoHash = typeof body.videoHash === "string" && /^[0-9a-f]{64}$/.test(body.videoHash) ? body.videoHash : null;
  const poseDigest = createHash("sha256")
    .update(
      JSON.stringify(
        body.clip.frames.map((f) =>
          f.pose ? f.pose.map((p) => [Math.round(p.x * 50), Math.round(p.y * 50)]) : null,
        ),
      ),
    )
    .digest("hex");
  const fingerprint = videoHash ?? poseDigest;
  try {
    const outcome = await saveResult({
      id, name, city, fingerprint, score: scored.score, parts: scored.parts, tip: scored.tip,
      createdAt: new Date().toISOString(),
    });
    if (!outcome.saved) {
      if (outcome.id) return Response.json({ id: outcome.id, duplicate: true });
      return say("You've already sent us this ball. Bowl a new one.", 409);
    }
  } catch (e) {
    console.error(e);
    return say("We couldn't save your score. Try again.", 500);
  }
  return Response.json({ id });
}
