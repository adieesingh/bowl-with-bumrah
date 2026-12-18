"use client";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { Clip, Frame } from "./types";

const VERSION = "1.4.0";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
export const MAX_SECONDS = 15;
const FPS = 20;

let loading: Promise<PoseLandmarker> | null = null;
function landmarker() {
  loading ??= (async () => {
    const files = await FilesetResolver.forVisionTasks(WASM);
    const make = (delegate: "GPU" | "CPU") =>
      PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "IMAGE", // every frame judged on its own: repeatable
        numPoses: 2,
      });
    return make("CPU").catch(() => make("GPU"));
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

const once = (el: HTMLVideoElement, ev: string) =>
  new Promise<void>((res, rej) => {
    const timer = setTimeout(() => rej(new Error("We couldn't read that video. Try another one.")), 10000);
    el.addEventListener(ev, () => { clearTimeout(timer); res(); }, { once: true });
  });

export async function extractClip(blob: Blob, onProgress: (done: number, label: string) => void): Promise<Clip> {
  onProgress(0, "Loading the coach (first time takes a moment)");
  const model = await landmarker();

  const video = document.createElement("video");
  const url = URL.createObjectURL(blob);
  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.pause();
    const ready = once(video, "loadeddata");
    video.src = url;
    await ready;

    // Recorded webm files report Infinity until seeked to the end.
    if (!Number.isFinite(video.duration)) {
      const seeked = once(video, "seeked");
      video.currentTime = 1e6;
      await seeked;
    }
    if (video.duration > MAX_SECONDS + 0.5) throw new Error("That clip is too long. Keep it to 15 seconds.");

    const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

    const total = Math.floor(video.duration * FPS);
    const frames: Frame[] = [];
    let light = 0;
    for (let i = 0; i < total; i++) {
      const t = (i + 0.5) / FPS;
      const seeked = once(video, "seeked");
      video.currentTime = t;
      await seeked;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      if (i % 10 === 0) {
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let sum = 0, n = 0;
        for (let k = 0; k < data.length; k += 400, n++) sum += (data[k] + data[k + 1] + data[k + 2]) / 3;
        light += sum / n;
      }

      const found = model.detect(canvas).landmarks;
      // Follow the tallest person in the frame.
      const size = (p: (typeof found)[number]) => Math.max(...p.map((q) => q.y)) - Math.min(...p.map((q) => q.y));
      const sorted = [...found].sort((a, b) => size(b) - size(a));
      const real = sorted.filter((p) => size(p) > size(sorted[0]) * 0.5);
      frames.push({
        t,
        people: real.length,
        pose: sorted[0]?.map((q) => ({ x: +q.x.toFixed(4), y: +q.y.toFixed(4), v: +(q.visibility ?? 0).toFixed(2) })) ?? null,
      });
      onProgress((i + 1) / total, "Watching your action");
    }
    return {
      width: canvas.width,
      height: canvas.height,
      fps: FPS,
      brightness: light / Math.ceil(total / 10),
      frames,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
