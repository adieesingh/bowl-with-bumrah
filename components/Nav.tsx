"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/bowl", label: "Bowl" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="wrap nav-bar">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="M4 3V14M8 3V14M12 3V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M3 2.5H7.2M8.8 2.5H13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </span>
          <span>Bowl Like Bumrah</span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          {links.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
