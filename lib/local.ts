"use client";
import type { Clip } from "./types";

// The video never leaves the phone. It is kept here so the result page can replay it.
type Saved = { video: Blob; clip: Clip; savedAt: number };

function db() {
  return new Promise<IDBDatabase>((res, rej) => {
    const req = indexedDB.open("bowl", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("clips");
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function saveClip(id: string, video: Blob, clip: Clip) {
  const conn = await db();
  return new Promise<void>((res, rej) => {
    const tx = conn.transaction("clips", "readwrite");
    const store = tx.objectStore("clips");
    store.clear(); // keep only the latest ball
    store.put({ video, clip, savedAt: Date.now() } satisfies Saved, id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}

export async function loadClip(id: string) {
  const conn = await db();
  const store = conn.transaction("clips").objectStore("clips");
  return new Promise<Saved | undefined>((res) => {
    const req = store.get(id);
    req.onsuccess = () => res(req.result);
    req.onerror = () => res(undefined);
  });
}
