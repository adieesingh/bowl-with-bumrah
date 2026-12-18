"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveClip } from "@/lib/local";
import { extractClip, MAX_SECONDS } from "@/lib/pose";
import { scoreClip } from "@/lib/scoring";
import { Placement } from "./Placement";

async function hashVideo(blob: Blob): Promise<string | undefined> {
  if (!globalThis.crypto?.subtle) return undefined;
  const chunk = 65_536;
  const parts: ArrayBuffer[] = [new TextEncoder().encode(`${blob.size}:`).buffer];
  const slices =
    blob.size <= chunk * 3
      ? [blob]
      : [
          blob.slice(0, chunk),
          blob.slice(Math.floor(blob.size / 2), Math.floor(blob.size / 2) + chunk),
          blob.slice(blob.size - chunk),
        ];
  for (const s of slices) parts.push(await s.arrayBuffer());
  const total = parts.reduce((n, b) => n + b.byteLength, 0);
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    buf.set(new Uint8Array(p), offset);
    offset += p.byteLength;
  }
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function Bowl() {
  const router = useRouter();
  const live = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ done: number; label: string } | null>(null);
  const [error, setError] = useState("");
  const ready = name.trim() !== "" && city.trim() !== "";

  useEffect(() => {
    if (live.current) live.current.srcObject = camera;
    return () => camera?.getTracks().forEach((t) => t.stop());
  }, [camera]);

  useEffect(() => {
    if (!recording) {
      setElapsed(0);
      return;
    }
    const started = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.min(MAX_SECONDS, Math.floor((Date.now() - started) / 1000)));
    }, 250);
    return () => clearInterval(id);
  }, [recording]);

  async function analyse(video: Blob) {
    setError("");
    setProgress({ done: 0, label: "Getting ready" });
    try {
      const clip = await extractClip(video, (done, label) => setProgress({ done, label }));
      // Quick check on the phone, so a bad clip gets an answer without an upload.
      const check = scoreClip(clip);
      if (!check.ok) throw new Error(check.reason);
      setProgress({ done: 1, label: "Adding up your score" });
      const videoHash = await hashVideo(video).catch(() => undefined);
      const res = await fetch("/api/score", { method: "POST", body: JSON.stringify({ name, city, clip, videoHash }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      await saveClip(data.id, video, clip).catch(() => {});
      router.push(data.duplicate ? `/r/${data.id}?duplicate=1` : `/r/${data.id}`);
    } catch (e) {
      setProgress(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  }

  async function openCamera() {
    setError("");
    try {
      setCamera(await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: false,
      }));
    } catch {
      setError("We couldn't open the camera. Allow camera access, or upload a video instead.");
    }
  }

  function record() {
    if (!camera) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(camera);
    rec.ondataavailable = (e) => chunks.push(e.data);
    const timer = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_SECONDS * 1000);
    rec.onstop = () => {
      clearTimeout(timer);
      setRecording(false);
      setCamera(null);
      void analyse(new Blob(chunks, { type: rec.mimeType }));
    };
    recorder.current = rec;
    rec.start();
    setRecording(true);
  }

  if (progress) {
    const pct = Math.round(progress.done * 100);
    const stage = pct === 0 ? 1 : pct < 100 ? 2 : 3;
    return (
      <section className="card card-lg stack" aria-live="polite">
        <span className="kicker">Analyzing action</span>
        <div className="split">
          <h1>Hold on</h1>
          <span className="progress-pct tabular">{pct}%</span>
        </div>
        <p>{progress.label}</p>
        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="progress-steps">
          <div className={`progress-step${stage >= 1 ? " is-done" : ""}`}>1. Load pose model</div>
          <div className={`progress-step${stage >= 2 ? " is-done" : ""}`}>2. Scan body frames</div>
          <div className={`progress-step${stage >= 3 ? " is-done" : ""}`}>3. Score &amp; save</div>
        </div>
        <p className="muted">Keep this screen open. Processing stays on your device.</p>
      </section>
    );
  }

  return (
    <section className="stack-lg anim-rise">
      <div className="stack-md">
        <span className="kicker">Action check</span>
        <h1>Bowl one ball</h1>
      </div>

      <Placement />

      <div className="card card-lg stack">
        <div className="split">
          <h2>1. Your details</h2>
          {ready && <span className="step-tag">Ready to bowl</span>}
        </div>
        <div className="grid-2">
          <label className="field">
            First name
            <input
              className="input"
              placeholder="e.g. Rohan"
              value={name}
              maxLength={20}
              autoComplete="given-name"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field">
            City
            <input
              className="input"
              placeholder="e.g. Surat"
              value={city}
              maxLength={30}
              autoComplete="address-level2"
              onChange={(e) => setCity(e.target.value)}
            />
          </label>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {camera ? (
          <div className="stack">
            <div className="stage">
              <div className="viewfinder-corners" aria-hidden="true" />
              {recording && (
                <>
                  <div className="rec-badge">
                    <span className="rec-dot" aria-hidden="true" />
                    <span>REC {String(elapsed).padStart(2, "0")}s / {MAX_SECONDS}s</span>
                  </div>
                  <div className="rec-bar" aria-hidden="true">
                    <div className="rec-bar-fill" style={{ width: `${(elapsed / MAX_SECONDS) * 100}%` }} />
                  </div>
                </>
              )}
              <video ref={live} autoPlay muted playsInline />
            </div>
            <div className="row">
              {recording ? (
                <button className="btn btn-primary" onClick={() => recorder.current?.stop()}>Stop</button>
              ) : (
                <button className="btn btn-primary" onClick={record}>Start recording ({MAX_SECONDS}s max)</button>
              )}
              {!recording && (
                <button className="btn btn-secondary" onClick={() => setCamera(null)}>Close camera</button>
              )}
            </div>
          </div>
        ) : (
          <div className="stack">
            <h2>2. Capture or upload</h2>
            <div className="row">
              <button className="btn btn-primary" disabled={!ready} onClick={openCamera}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="6" width="15" height="12" rx="2" />
                  <path d="M17 10l5-3v10l-5-3z" />
                </svg>
                Record now
              </button>
              {!ready && <span className="muted">Add your name and city to start.</span>}
            </div>

            <label
              className={`upload-zone${dragging ? " is-drag" : ""}`}
              aria-disabled={!ready}
              onDragOver={(e) => {
                if (!ready) return;
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                setDragging(false);
                if (!ready) return;
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) void analyse(file);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <strong>Upload a video</strong>
              <span className="muted">Clips up to {MAX_SECONDS} seconds. Film from the front, in vertical mode.</span>
              <input
                type="file"
                accept="video/*"
                hidden
                disabled={!ready}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void analyse(file);
                }}
              />
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
