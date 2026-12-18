"use client";
import { useEffect, useRef, useState } from "react";
import { loadClip } from "@/lib/local";
import type { Clip } from "@/lib/types";

const BONES = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

const JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

export function Replay({ id }: { id: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<{ url: string; clip: Clip } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    let url = "";
    loadClip(id)
      .then((s) => {
        if (s) {
          url = URL.createObjectURL(s.video);
          setData({ url, clip: s.clip });
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  useEffect(() => {
    if (!data) return;
    const c = canvas.current;
    if (!showSkeleton) {
      if (c) c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
      return;
    }

    let raf = 0;
    const draw = () => {
      const v = video.current;
      const el = canvas.current;
      if (v && el) {
        const { width, height, fps, frames } = data.clip;
        if (el.width !== width) el.width = width;
        if (el.height !== height) el.height = height;
        const ctx = el.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, width, height);
          const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(v.currentTime * fps)));
          const pose = frames[idx]?.pose;
          if (pose) {
            const styles = getComputedStyle(el);
            const primary = styles.getPropertyValue("--color-primary").trim();
            const accent = styles.getPropertyValue("--color-secondary-accent").trim();

            ctx.strokeStyle = primary;
            ctx.lineWidth = Math.max(2.5, width / 150);
            ctx.lineCap = "round";
            ctx.beginPath();
            for (const [a, b] of BONES) {
              ctx.moveTo(pose[a].x * width, pose[a].y * height);
              ctx.lineTo(pose[b].x * width, pose[b].y * height);
            }
            ctx.stroke();

            ctx.fillStyle = accent;
            const r = Math.max(3, width / 120);
            for (const j of JOINTS) {
              ctx.beginPath();
              ctx.arc(pose[j].x * width, pose[j].y * height, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [data, showSkeleton]);

  if (!loaded) return null;
  if (!data) {
    return (
      <section className="card stack-md">
        <h2>Video replay</h2>
        <p className="muted">Your video never leaves your phone, so replay is only available on the device where this ball was recorded.</p>
      </section>
    );
  }

  return (
    <section className="card stack">
      <div className="split">
        <div className="stack-sm">
          <h2>Your delivery</h2>
          <p className="muted">Stored on your phone with pose skeleton tracking on top.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          aria-pressed={showSkeleton}
          onClick={() => setShowSkeleton((v) => !v)}
        >
          Skeleton: {showSkeleton ? "On" : "Off"}
        </button>
      </div>
      <div className="stage stage-replay">
        <video ref={video} src={data.url} controls autoPlay loop muted playsInline />
        <canvas ref={canvas} />
      </div>
    </section>
  );
}
