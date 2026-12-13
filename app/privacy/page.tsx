import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy and terms | Bowl Like Bumrah" };

const sections = [
  {
    title: "Your video",
    body: "It stays on your phone. We never upload it. Your browser keeps your latest clip locally so you can replay it, until you bowl again or clear your browser data.",
  },
  {
    title: "What we receive",
    body: "The positions of your body joints in each frame, plus your first name and city. We use the joint positions to work out your score and then discard them. We keep a one-way fingerprint of them so the same ball cannot be sent twice.",
  },
  {
    title: "What we keep, and for how long",
    body: "Your first name, city, score, breakdown, tip, and that fingerprint. Results stop showing after 30 days and are deleted the next time someone bowls after that.",
  },
  {
    title: "Who sees it",
    body: "Anyone with your result link sees your first name and score details. The leaderboard shows first name, city, and score. We store data with Supabase and host on Vercel, which may log your IP address. Your browser downloads the pose model from Google and jsDelivr.",
  },
  {
    title: "Terms",
    body: "This is a practice project, for fun. Warm up, bowl somewhere safe, and only film people who agree. The score is an estimate, not coaching or medical advice.",
  },
];

export default function Page() {
  return (
    <article className="stack-lg">
      <div className="stack-sm">
        <span className="kicker">Data &amp; safety</span>
        <h1>Privacy and terms</h1>
      </div>
      <div className="stack">
        {sections.map((s) => (
          <section className="card stack-md" key={s.title}>
            <h2>{s.title}</h2>
            <p className="muted">{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
