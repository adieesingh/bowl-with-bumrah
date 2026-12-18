"use client";
import { useState } from "react";

export function Share({ score }: { score: number }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const text = `I just bowled like Bumrah and scored ${score}/100 🏏 Your turn:`;
    const url = window.location.href;
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
    await navigator.clipboard?.writeText(url).then(() => setCopied(true)).catch(() => {});
  }
  return (
    <button className="btn btn-primary" onClick={share}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
      {copied ? "Link copied" : "Share my score"}
    </button>
  );
}
