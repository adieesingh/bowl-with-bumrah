import { ImageResponse } from "next/og";
import { getResult } from "@/lib/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Bumrah Score";

// Image generation cannot read CSS variables; these mirror app/tokens.css.
const BG = "#061028", TEXT = "#f4f7ff", PRIMARY = "#2ce69b";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const r = await getResult((await params).id);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: BG, color: TEXT }}>
        <div style={{ fontSize: 56 }}>{r ? `${r.name}'s Bumrah Score` : "Bowl Like Bumrah"}</div>
        <div style={{ fontSize: 280, color: PRIMARY }}>{r ? r.score : "?"}</div>
        <div style={{ fontSize: 40 }}>Got the action? Prove it.</div>
      </div>
    ),
    size,
  );
}
