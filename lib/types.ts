export type Point = { x: number; y: number; v: number };
export type Frame = { t: number; pose: Point[] | null; people: number };
export type Clip = { width: number; height: number; fps: number; brightness: number; frames: Frame[] };
export type Part = { key: string; label: string; measured: string; points: number; max: number };
export type Scored =
  | { ok: true; score: number; parts: Part[]; tip: string; leftArm: boolean; releaseT: number }
  | { ok: false; reason: string };
export type Result = { id: string; name: string; city: string; score: number; parts: Part[]; tip: string; createdAt: string };
