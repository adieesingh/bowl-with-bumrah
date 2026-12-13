import type { Metadata } from "next";
import { Bowl } from "@/components/Bowl";

export const metadata: Metadata = { title: "Bowl | Bowl Like Bumrah" };
export default function Page() {
  return <Bowl />;
}
