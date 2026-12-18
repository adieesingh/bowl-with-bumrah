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

type FacingMode = "user" | "environment";
type ZoomState = { min: number; max: number; step: number; value: number };
type ZoomCapabilities = MediaTrackCapabilities & { zoom?: Partial<ZoomState> };
type ZoomConstraintSet = MediaTrackConstraintSet & { zoom?: number };

// 4:3 portrait matches native mobile sensors and avoids the horizontal crop of 9:16 video modes.
const CAMERA_VIDEO_BASE = {
  width: { ideal: 960 },
  height: { ideal: 1280 },
};

async function requestCamera(facing: FacingMode, strict = false, deviceId?: string): Promise<MediaStream> {
  if (deviceId) {
    return navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: deviceId }, ...CAMERA_VIDEO_BASE },
      audio: false,
    });
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { exact: facing }, ...CAMERA_VIDEO_BASE },
      audio: false,
    });
  } catch (err) {
    if (
      !strict &&
      err instanceof DOMException &&
      (err.name === "OverconstrainedError" || err.name === "NotFoundError")
    ) {
      return navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, ...CAMERA_VIDEO_BASE },
        audio: false,
      });
    }
    throw err;
  }
}

export function Bowl() {
  const router = useRouter();
  const live = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const cameraReq = useRef(0);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<FacingMode>("user");
  const [zoom, setZoom] = useState<ZoomState | null>(null);
  const [lenses, setLenses] = useState<MediaDeviceInfo[]>([]);
  const [activeLensId, setActiveLensId] = useState("");
  const [switching, setSwitching] = useState(false);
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

  function closeCamera() {
    cameraReq.current += 1;
    setCamera(null);
    setZoom(null);
    setLenses([]);
    setActiveLensId("");
  }

  async function activateStream(stream: MediaStream, fallbackFacing: FacingMode, reqId: number) {
    const track = stream.getVideoTracks()[0];
    const actual = track?.getSettings().facingMode;
    const resolvedFacing: FacingMode =
      actual === "user" || actual === "environment" ? actual : fallbackFacing;

    const caps = track?.getCapabilities?.() as ZoomCapabilities | undefined;
    let nextZoom: ZoomState | null = null;
    if (caps?.zoom && typeof caps.zoom.min === "number" && typeof caps.zoom.max === "number") {
      const min = caps.zoom.min;
      const max = caps.zoom.max;
      const step = typeof caps.zoom.step === "number" && caps.zoom.step > 0 ? caps.zoom.step : 0.1;
      await track.applyConstraints({ advanced: [{ zoom: min } as ZoomConstraintSet] }).catch(() => {});
      if (cameraReq.current !== reqId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      if (max > min) {
        const applied = (track.getSettings() as ZoomConstraintSet).zoom;
        nextZoom = { min, max, step, value: typeof applied === "number" ? applied : min };
      }
    }

    const devices = (await navigator.mediaDevices.enumerateDevices?.().catch(() => [])) ?? [];
    if (cameraReq.current !== reqId) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const sidePattern = resolvedFacing === "user" ? /front|user|selfie|facetime/i : /back|rear|environment/i;
    const sameSide = devices.filter((d) => d.kind === "videoinput" && sidePattern.test(d.label));

    setFacing(resolvedFacing);
    setZoom(nextZoom);
    setLenses(sameSide);
    setActiveLensId(track?.getSettings().deviceId ?? "");
    setCamera(stream);
  }

  async function openCamera(target: FacingMode = facing) {
    setError("");
    const reqId = ++cameraReq.current;
    camera?.getTracks().forEach((t) => t.stop());
    try {
      const stream = await requestCamera(target);
      if (cameraReq.current !== reqId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      await activateStream(stream, target, reqId);
    } catch {
      if (cameraReq.current === reqId) {
        setCamera(null);
        setError("We couldn't open the camera. Allow camera access, or upload a video instead.");
      }
    }
  }

  async function switchCamera() {
    if (recording || switching) return;
    const next: FacingMode = facing === "user" ? "environment" : "user";
    setError("");
    setSwitching(true);
    const reqId = ++cameraReq.current;
    camera?.getTracks().forEach((t) => t.stop());
    try {
      const stream = await requestCamera(next, true);
      if (cameraReq.current !== reqId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      await activateStream(stream, next, reqId);
    } catch (err) {
      if (cameraReq.current !== reqId) return;
      const missingOther =
        err instanceof DOMException && (err.name === "OverconstrainedError" || err.name === "NotFoundError");
      try {
        const fallback = await requestCamera(facing);
        if (cameraReq.current !== reqId) {
          fallback.getTracks().forEach((t) => t.stop());
          return;
        }
        await activateStream(fallback, facing, reqId);
        if (missingOther) {
          setError(`No ${next === "user" ? "front" : "back"} camera was found on this device.`);
        }
      } catch {
        setCamera(null);
        setError("We couldn't switch the camera. Allow camera access, or upload a video instead.");
      }
    } finally {
      if (cameraReq.current === reqId) setSwitching(false);
    }
  }

  async function switchLens() {
    if (recording || switching || lenses.length < 2) return;
    const idx = lenses.findIndex((d) => d.deviceId === activeLensId);
    const nextLens = lenses[(idx + 1) % lenses.length];
    setError("");
    setSwitching(true);
    const reqId = ++cameraReq.current;
    camera?.getTracks().forEach((t) => t.stop());
    try {
      const stream = await requestCamera(facing, false, nextLens.deviceId);
      if (cameraReq.current !== reqId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      await activateStream(stream, facing, reqId);
    } catch {
      if (cameraReq.current === reqId) {
        await openCamera(facing);
      }
    } finally {
      if (cameraReq.current === reqId) setSwitching(false);
    }
  }

  async function updateZoom(nextValue: number) {
    if (!camera || !zoom) return;
    const track = camera.getVideoTracks()[0];
    if (!track) return;
    const clamped = Math.min(zoom.max, Math.max(zoom.min, Number(nextValue.toFixed(2))));
    setZoom((z) => (z ? { ...z, value: clamped } : null));
    await track.applyConstraints({ advanced: [{ zoom: clamped } as ZoomConstraintSet] }).catch(() => {});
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
      closeCamera();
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
              <video ref={live} className={facing === "user" ? "is-mirrored" : undefined} autoPlay muted playsInline />
            </div>
            {zoom && (
              <div className="zoom-bar">
                <button
                  type="button"
                  className="btn btn-secondary zoom-btn"
                  disabled={recording || zoom.value <= zoom.min + 1e-4}
                  onClick={() => void updateZoom(zoom.value - Math.max(zoom.step, 0.2))}
                  aria-label="Zoom out"
                >
                  -
                </button>
                <input
                  type="range"
                  className="zoom-slider"
                  min={zoom.min}
                  max={zoom.max}
                  step={zoom.step}
                  value={zoom.value}
                  disabled={recording}
                  aria-label="Camera zoom"
                  onChange={(e) => void updateZoom(Number(e.target.value))}
                />
                <button
                  type="button"
                  className="btn btn-secondary zoom-btn"
                  disabled={recording || zoom.value >= zoom.max - 1e-4}
                  onClick={() => void updateZoom(zoom.value + Math.max(zoom.step, 0.2))}
                  aria-label="Zoom in"
                >
                  +
                </button>
                <span className="zoom-readout tabular">{zoom.value.toFixed(1)}x</span>
              </div>
            )}
            <div className="row">
              {recording ? (
                <button className="btn btn-primary" onClick={() => recorder.current?.stop()}>Stop</button>
              ) : (
                <button className="btn btn-primary" disabled={switching} onClick={record}>Start recording ({MAX_SECONDS}s max)</button>
              )}
              {!recording && (
                <>
                  <button type="button" className="btn btn-secondary" disabled={switching} onClick={() => void switchCamera()}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                      <path d="M16 16h5v5" />
                    </svg>
                    {facing === "user" ? "Use back camera" : "Use front camera"}
                  </button>
                  {lenses.length > 1 && (
                    <button type="button" className="btn btn-secondary" disabled={switching} onClick={() => void switchLens()}>
                      Switch lens ({Math.max(1, lenses.findIndex((d) => d.deviceId === activeLensId) + 1)}/{lenses.length})
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={closeCamera}>Close camera</button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="stack">
            <h2>2. Capture or upload</h2>
            <div className="row">
              <button className="btn btn-primary" disabled={!ready} onClick={() => void openCamera(facing)}>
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
