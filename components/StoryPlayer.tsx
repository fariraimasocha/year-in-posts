"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Wrap } from "../lib/types";

type SlideId = "year" | "intro" | "posts" | "reactions" | "top" | "month" | "day" | "streak" | "archetype" | "sponsor" | "summary";
const tracks = ["TECHNO HOUSE", "CHILL LOFI", "SYNTHWAVE", "OFF"] as const;
const musicFiles = ["/music/techno.mp3", "/music/lofi.mp3", "/music/synth.mp3"];
const colors: Record<SlideId, string> = { year: "#dfff5e", intro: "#6cd36b", posts: "#ec5dae", reactions: "#151515", top: "#f4f2ec", month: "#ee733a", day: "#c6b6f8", streak: "#3339f1", archetype: "#dfff5e", sponsor: "#3339f1", summary: "#151515" };
const labels: Record<SlideId, string> = { year: "2026 EDITION", intro: "YOUR YEAR, REWOUND", posts: "TOTAL POSTS", reactions: "TOTAL REACTIONS", top: "YOUR BIGGEST HIT", month: "BEST MONTH", day: "PEAK POSTING DAY", streak: "LONGEST STREAK", archetype: "YOU ARE…", sponsor: "SUPPORTED BY", summary: "THAT WAS YOUR YEAR" };
const fmt = (n: number) => new Intl.NumberFormat("en").format(n);
const dateFmt = (date: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(date));

export default function StoryPlayer({ wrap, initialSlide }: { wrap: Wrap; initialSlide: string }) {
  const { profile, stats } = wrap;
  const slides = useMemo<SlideId[]>(() => {
    if (!stats.postCount) return ["year", "intro", "posts", "archetype", "sponsor", "summary"];
    return ["year", "intro", "posts", "reactions", ...(stats.topPost ? ["top" as const] : []), "month", "day", ...(stats.longestStreak && stats.longestStreak.weeks >= 2 ? ["streak" as const] : []), "archetype", "sponsor", "summary"];
  }, [stats]);
  const found = slides.indexOf(initialSlide as SlideId);
  const [index, setIndex] = useState(Math.max(0, found));
  const [track, setTrack] = useState<number>(() => typeof window === "undefined" ? 3 : Number(localStorage.getItem("yip-track") ?? 3));
  const [roast, setRoast] = useState("");
  const [roasting, setRoasting] = useState(false);
  const [remaining, setRemaining] = useState(3);
  const [email, setEmail] = useState("");
  const [emailState, setEmailState] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const slide = slides[index];
  const [origin, setOrigin] = useState("");

  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => {
    const id = window.setInterval(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [index]);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    if (track !== 3) { audio.src = musicFiles[track]; audio.volume = 0.45; void audio.play().catch(() => {}); }
  }, [track]);

  const go = useCallback((next: number) => {
    if (next < 0 || next >= slides.length || (slides[index] === "sponsor" && next > index && remaining > 0)) return;
    setIndex(next);
    const params = new URLSearchParams(window.location.search);
    params.set("s", slides[next]);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    setRoast("");
    setRemaining(3);
  }, [index, remaining, slides]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, index]);

  const toggleMusic = () => setTrack((current) => { const next = (current + 1) % tracks.length; localStorage.setItem("yip-track", String(next)); return next; });
  const doRoast = async () => {
    setRoasting(true);
    try { const response = await fetch("/api/roast", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: wrap.slug }) }); const data = await response.json(); setRoast(data.roast || "The algorithm took one look at your drafts and asked for a quiet minute."); }
    catch { setRoast("You posted with the confidence of someone who has never once checked the impressions."); }
    finally { setRoasting(false); }
  };
  const saveEmail = async (event: React.FormEvent) => {
    event.preventDefault(); setEmailState("Saving…");
    try { const res = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "summary", slug: wrap.slug }) }); setEmailState(res.ok ? "You’re on the list. See you next year." : "Please try again."); }
    catch { setEmailState("Could not save that just now. Try again shortly."); }
  };
  const share = async () => {
    const url = `${origin}/w/${wrap.slug}`;
    try {
      if (navigator.share && navigator.canShare) {
        const response = await fetch(`${url}/card.png`); const blob = await response.blob(); const file = new File([blob], "my-2026-year-in-posts.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], url, title: "My 2026 in posts" }); return; }
      }
    } catch { /* share sheet dismissed or file sharing unavailable */ }
    try { await navigator.clipboard.writeText(url); } catch { /* clipboard may be unavailable */ }
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
  };

  const bgStyle = { "--slide-bg": colors[slide] } as CSSProperties;
  return <main className="story-page" style={bgStyle}>
    <audio ref={audioRef} loop preload="none" aria-hidden="true" />
    <header className="story-topbar">
      <a className="wordmark" href="/" aria-label="Year in Posts home"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span></a>
      <button className="music-toggle" onClick={toggleMusic} aria-label={`Music: ${tracks[track]}. Change soundtrack`}><span className="music-bars" aria-hidden="true"><i/><i/><i/><i/></span>{tracks[track]}</button>
    </header>
    <div className="story-shell">
      <button className="story-arrow story-arrow-left" onClick={() => go(index - 1)} aria-label="Previous story" disabled={index === 0}>←</button>
      <section className={`story-card slide-${slide}`} aria-live="polite">
        <div className="story-progress" aria-label={`Story ${index + 1} of ${slides.length}`}>{slides.map((id, i) => <button key={id} className={`progress-segment ${i <= index ? "is-done" : ""}`} onClick={() => go(i)} aria-label={`Go to ${labels[id]}`} />)}</div>
        <button className="story-hit hit-prev" onClick={() => go(index - 1)} aria-label="Previous slide" />
        <button className="story-hit hit-next" onClick={() => go(index + 1)} aria-label={slide === "sponsor" && remaining > 0 ? `Next slide available in ${remaining} seconds` : "Next slide"} />
        <div className="slide-content">
          <div className="slide-kicker">{labels[slide]}</div>
          {slide === "year" && <>
            <h1 className="year-title">2026</h1><p className="slide-lede">Your year on the feed<br/>is ready.</p>
            <div className="year-mosaic" aria-hidden="true">{Array.from({ length: 35 }, (_, i) => <i key={i} className={(i * 7 + 3) % 5 === 0 ? "quiet" : (i * 3) % 4 === 0 ? "bright" : ""}/>)}</div>
            <div className="slide-bottom"><span>11 SCREENS · ONE VERY ONLINE YEAR</span><b>TAP →</b></div>
          </>}
          {slide === "intro" && <><div className="profile-tile" aria-hidden="true">{profile.profilePicture ? <img src={profile.profilePicture} alt="" /> : <span>{profile.firstName.slice(0, 1)}</span>}</div><h1>Hey,<br/>{profile.firstName}.</h1><p className="slide-lede">{stats.postCount ? `${fmt(profile.followers ?? 0)} followers watched you show up.` : "The feed kept moving. You took it all in."}<br/>Let’s rewind it.</p><div className="slide-bottom">@{profile.handle || profile.firstName.toLowerCase()} <span>· 2026 EDITION</span></div></>}
          {slide === "posts" && <>{stats.postCount ? <><h2>Turns out you had<br/>a lot to say.</h2><div className="hero-number">{fmt(stats.postCount)}</div><p className="slide-lede">That’s <strong>{stats.perWeek}</strong> a week.</p><div className="outline-words" aria-hidden="true">POST POST POST</div><div className="slide-bottom">ORIGINAL POSTS PUBLISHED IN 2026</div></> : <><h2>You were here.<br/>Just… observing.</h2><div className="hero-number lurker">0</div><p className="slide-lede">You lurked all year.<br/>The feed noticed nothing. We noticed.</p><div className="slide-bottom">NEXT YEAR, LEAVE A LITTLE TRACE</div></>}</>}
          {slide === "reactions" && <><h2>People noticed.</h2><div className="hero-number">{fmt(stats.totalReactions)}</div><p className="slide-lede"><span className="sparkle">✳</span> reactions <span className="plus">+</span> {fmt(stats.totalComments)} comments</p><div className="reaction-sparkles" aria-hidden="true">✳　✦　✳</div><div className="slide-bottom">A LITTLE PROOF YOUR WORDS LANDED</div></>}
          {slide === "top" && stats.topPost && <><h2>One post<br/>made a mark.</h2><blockquote>“{stats.topPost.text.slice(0, 160)}{stats.topPost.text.length > 160 ? "…" : ""}”</blockquote><div className="top-post-stats"><b>↗ {fmt(stats.topPost.reactions)}</b><span>reactions</span><b>◯ {fmt(stats.topPost.comments)}</b><span>comments</span></div><div className="slide-bottom">{dateFmt(stats.topPost.date)} · YOUR MOST LOVED POST</div></>}
          {slide === "month" && <><h2>You found your<br/>posting rhythm.</h2><div className="hero-word">{stats.bestMonth.month}</div><p className="slide-lede">{stats.bestMonth.count} posts in {stats.bestMonth.days} days.</p><div className="month-chart" aria-label="Posts per month">{stats.months.map((m) => <div key={m.month} className={m.month === stats.bestMonth.month ? "best" : ""}><i style={{ height: `${Math.max(4, m.count / Math.max(1, ...stats.months.map(x => x.count)) * 100)}%` }} /><small>{m.month.slice(0, 1)}</small></div>)}</div><div className="slide-bottom">12 MONTHS, ONE CLEAR FAVOURITE</div></>}
          {slide === "day" && <><h2>Your calendar had<br/>a favourite.</h2><div className="weekday-list" aria-label="Posts by day of week">{stats.weekdays.map((d) => <div key={d.day} className={d.day === stats.bestDay.day ? "winner" : ""}><span>{d.day.slice(0, 3)}</span><i>{d.day === stats.bestDay.day ? d.day : ""}</i><b>{d.count}</b></div>)}</div><p className="slide-lede"><strong>{stats.bestDay.count} posts</strong> on {stats.bestDay.day}s.</p><div className="slide-bottom">YOUR PEAK POSTING DAY</div></>}
          {slide === "streak" && stats.longestStreak && <><h2>Consistency<br/>looked good on you.</h2><div className="hero-number">{stats.longestStreak.weeks}<small> weeks</small></div><p className="slide-lede">in a row. You kept the conversation going.</p><div className="streak-boxes" aria-label={`${stats.longestStreak.weeks} weeks in a row`}>{Array.from({ length: stats.longestStreak.weeks }, (_, i) => <i key={i} />)}</div><div className="slide-bottom">{dateFmt(stats.longestStreak.start)} — {dateFmt(stats.longestStreak.end)}</div></>}
          {slide === "archetype" && <><h2>You are…</h2><div className="archetype-name">{stats.postCount ? wrap.archetype.archetype : "The Quiet Observer"}</div><p className="slide-lede">{wrap.archetype.why}</p><button className="roast-button" onClick={doRoast} disabled={roasting}>{roasting ? "COOKING…" : "ROAST ME ↗"}</button>{roast && <p className="roast-copy" role="status">{roast}</p>}<div className="slide-bottom">A VERY UNOFFICIAL CREATOR ARCHETYPE</div></>}
          {slide === "sponsor" && <><div className="sponsor-top">SUPPORTED BY</div><div className="sponsor-brand">YOUR BRAND<br/><small>could be right here.</small></div><p className="slide-lede">The tools that help creators<br/>do their best work.</p><a className="sponsor-link" href="/sponsor">Partner with Year in Posts ↗</a><div className="slide-bottom">{remaining ? `YOUR SUMMARY UNLOCKS IN ${remaining}…` : "TAP RIGHT TO SEE YOUR SUMMARY →"}</div></>}
          {slide === "summary" && <><div className="summary-heading"><span>YEAR IN POSTS</span><b>2026</b></div><div className="summary-profile">{profile.profilePicture ? <img src={profile.profilePicture} alt="" /> : <span className="summary-avatar">{profile.firstName[0]}</span>}<div><strong>{profile.name}</strong><small>{profile.headline || "A year on the feed"}</small></div></div><div className="summary-title">My year<br/>in posts.</div><div className="summary-grid"><div className="summary-cell cell-posts"><small>POSTS</small><b>{fmt(stats.postCount)}</b></div><div className="summary-cell"><small>REACTIONS</small><b>{fmt(stats.totalReactions)}</b></div><div className="summary-cell"><small>BEST MONTH</small><b>{stats.bestMonth.month}</b></div><div className="summary-cell"><small>BEST DAY</small><b>{stats.bestDay.day}</b></div><div className="summary-cell"><small>STREAK</small><b>{stats.longestStreak ? `${stats.longestStreak.weeks} weeks` : "—"}</b></div><div className="summary-cell cell-archetype"><small>ARCHETYPE</small><b>{wrap.archetype.archetype}</b></div></div><div className="summary-footer">YEARINPOSTS.COM <span>NOT AFFILIATED WITH LINKEDIN</span></div><div className="summary-actions"><button className="primary-button" onClick={share}>Share my year ↗</button><a className="secondary-button" href={`/w/${wrap.slug}/card.png`} download="my-2026-year-in-posts.png">Save image ↓</a><button className="replay-button" onClick={() => go(0)}>↺ Replay</button></div><form className="email-capture" onSubmit={saveEmail}><label htmlFor="summary-email">Get next year’s wrap + creator tips</label><div><input id="summary-email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button aria-label="Join email list">→</button></div><span role="status">{emailState}</span></form></>}
        </div>
        <div className="slide-corner" aria-hidden="true" />
      </section>
      <button className="story-arrow story-arrow-right" onClick={() => go(index + 1)} aria-label={slide === "sponsor" && remaining > 0 ? `Next story in ${remaining} seconds` : "Next story"} disabled={index === slides.length - 1 || (slide === "sponsor" && remaining > 0)}>→</button>
    </div>
    <footer className="story-footer"><span>← → TO NAVIGATE</span><span>NOT AFFILIATED WITH LINKEDIN</span><a href="/remove">Remove my data</a></footer>
  </main>;
}
