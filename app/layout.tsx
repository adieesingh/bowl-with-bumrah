import "@fontsource/anton";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Bowl Like Bumrah",
  description: "Bowl one ball. We'll tell you how close you are to Bumrah.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap footer-inner">
            <p className="muted">Practice project. Not affiliated with L&amp;T Finance or Jasprit Bumrah.</p>
            <Link href="/privacy">Privacy and terms</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
