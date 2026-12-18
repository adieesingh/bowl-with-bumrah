import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@prisma/client";
import type { Result } from "./types";

const KEEP_DAYS = 30;
const DAY = 86_400_000;

const databaseUrl = process.env.DATABASE_URL;
type PrismaGlobal = typeof globalThis & { __prisma?: PrismaClient };
const globalWithPrisma = globalThis as PrismaGlobal;

const prisma = databaseUrl
  ? (globalWithPrisma.__prisma ??= new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
    }))
  : null;

// Local development without a database: results live in memory until restart.
type Row = Result & { fingerprint: string };
const memory: Row[] = ((globalThis as { __rows?: Row[] }).__rows ??= []);

function db() {
  if (!prisma && process.env.VERCEL) throw new Error("DATABASE_URL is missing");
  return prisma;
}

let warnedFallback = false;
function isUnreachable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: unknown }).code;
  if (
    code === "P1001" ||
    code === "P1002" ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT"
  ) {
    return true;
  }
  return /DatabaseNotReachable|Can't reach database server|ENOTFOUND|ECONNREFUSED/i.test(error.message);
}

function fallbackMemory(error: unknown): boolean {
  if (process.env.VERCEL || !isUnreachable(error)) return false;
  if (!warnedFallback) {
    warnedFallback = true;
    console.warn("[store] Database unreachable in local dev; falling back to in-memory storage.");
  }
  return true;
}

/** Monday 00:00 IST of the current week. */
export function weekStart(now = Date.now()) {
  const ist = new Date(now + 5.5 * 3_600_000);
  const monday = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - ((ist.getUTCDay() + 6) % 7));
  return new Date(monday - 5.5 * 3_600_000).toISOString();
}

const cutoff = () => new Date(Date.now() - KEEP_DAYS * DAY).toISOString();
const fromDb = (r: {
  id: string;
  name: string;
  city: string;
  score: number;
  breakdown: Prisma.JsonValue;
  tip: string;
  createdAt: Date;
}): Result => ({
  id: r.id,
  name: r.name,
  city: r.city,
  score: r.score,
  parts: r.breakdown as Result["parts"],
  tip: r.tip,
  createdAt: r.createdAt.toISOString(),
});

export type SaveOutcome = { saved: true; id: string } | { saved: false; id: string | null };

function metricNum(measured: string): number | null {
  const m = /-?\d+(?:\.\d+)?/.exec(measured);
  return m ? Number(m[0]) : null;
}

function sameDelivery(a: Result, b: Pick<Result, "score" | "parts">): boolean {
  if (Math.abs(a.score - b.score) > 3) return false;
  if (a.parts.length !== b.parts.length) return false;
  for (const part of b.parts) {
    const other = a.parts.find((p) => p.key === part.key);
    if (!other) return false;
    const n1 = metricNum(other.measured);
    const n2 = metricNum(part.measured);
    if (n1 === null || n2 === null) return false;
    const tol = part.key === "head" || part.key === "foot" ? 0.03 : 2; // torso lengths vs degrees
    if (Math.abs(n1 - n2) > tol) return false;
  }
  return true;
}

/** Returns `{ saved: false, id }` if this exact or near-identical movement was already submitted. */
export async function saveResult(r: Row): Promise<SaveOutcome> {
  const saveLocal = (): SaveOutcome => {
    const existing = memory.find(
      (m) => m.fingerprint === r.fingerprint || (m.createdAt >= weekStart() && sameDelivery(m, r)),
    );
    if (existing) return { saved: false, id: existing.id };
    memory.push(r);
    return { saved: true, id: r.id };
  };
  const s = db();
  if (!s) return saveLocal();
  try {
    await s.result.deleteMany({ where: { createdAt: { lt: new Date(cutoff()) } } });
    const candidates = await s.result.findMany({
      where: {
        createdAt: { gte: new Date(weekStart()) },
        score: { gte: r.score - 3, lte: r.score + 3 },
      },
      orderBy: { createdAt: "asc" },
      take: 50,
    });
    const near = candidates.map(fromDb).find((c) => sameDelivery(c, r));
    if (near) return { saved: false, id: near.id };
    await s.result.create({
      data: {
        id: r.id,
        name: r.name,
        city: r.city,
        score: r.score,
        breakdown: r.parts,
        tip: r.tip,
        fingerprint: r.fingerprint,
        createdAt: new Date(r.createdAt),
      },
    });
    return { saved: true, id: r.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await s.result.findUnique({
        where: { fingerprint: r.fingerprint },
        select: { id: true },
      });
      return { saved: false, id: existing?.id ?? null };
    }
    if (fallbackMemory(error)) return saveLocal();
    throw error;
  }
}

export async function getResult(id: string): Promise<Result | null> {
  const getLocal = () => memory.find((m) => m.id === id && m.createdAt > cutoff()) ?? null;
  const s = db();
  if (!s) return getLocal();
  try {
    const data = await s.result.findFirst({
      where: { id, createdAt: { gt: new Date(cutoff()) } },
    });
    return data ? fromDb(data) : null;
  } catch (error) {
    if (fallbackMemory(error)) return getLocal();
    throw error;
  }
}

export async function topTen(): Promise<Result[]> {
  const topLocal = () =>
    memory.filter((m) => m.createdAt >= weekStart()).sort((a, b) => b.score - a.score).slice(0, 10);
  const s = db();
  if (!s) return topLocal();
  try {
    const data = await s.result.findMany({
      where: { createdAt: { gte: new Date(weekStart()) } },
      orderBy: [{ score: "desc" }, { createdAt: "asc" }],
      take: 10,
    });
    return data.map(fromDb);
  } catch (error) {
    if (fallbackMemory(error)) return topLocal();
    throw error;
  }
}

/** Every result still kept (last 30 days), newest first. For reviewers only; never shown publicly. */
export async function allResults(): Promise<Result[]> {
  const allLocal = () =>
    memory.filter((m) => m.createdAt > cutoff()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 500);
  const s = db();
  if (!s) return allLocal();
  try {
    const data = await s.result.findMany({
      where: { createdAt: { gt: new Date(cutoff()) } },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return data.map(fromDb);
  } catch (error) {
    if (fallbackMemory(error)) return allLocal();
    throw error;
  }
}
