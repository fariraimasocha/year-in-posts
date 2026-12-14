"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import type { Wrap } from "../lib/types";
import { useCountUp, useReducedMotion, useStoryEngine } from "./useStoryEngine";

type SlideId = "year" | "intro" | "posts" | "reactions" | "top" | "month" | "day" | "streak" | "archetype" | "sponsor" | "summary";
const tracks = ["TECHNO HOUSE", "CHILL LOFI", "SYNTHWAVE", "OFF"] as const;
const musicFiles = ["/music/techno.mp3", "/music/lofi.mp3", "/music/synth.mp3"];
const colors: Record<SlideId, string> = { year: "#dfff5e", intro: "#6cd36b", posts: "#ec5dae", reactions: "#151515", top: "#f4f2ec", month: "#ee733a", day: "#c6b6f8", streak: "#3339f1", archetype: "#dfff5e", sponsor: "#3339f1", summary: "#151515" };
const labels: Record<SlideId, string> = { year: "2026 EDITION", intro: "YOUR YEAR, REWOUND", posts: "TOTAL POSTS", reactions: "TOTAL REACTIONS", top: "YOUR BIGGEST HIT", month: "BEST MONTH", day: "PEAK POSTING DAY", streak: "LONGEST STREAK", archetype: "YOUR 2026 ARCHETYPE", sponsor: "SUPPORTED BY", summary: "THAT WAS YOUR YEAR" };
/** How long each slide holds before advancing on its own. 0 pins the slide. The sponsor lock is part of its 7s. */
const durations: Record<SlideId, number> = { year: 4200, intro: 5200, posts: 5800, reactions: 5200, top: 7500, month: 6200, day: 6500, streak: 5800, archetype: 9000, sponsor: 7000, summary: 0 };
const SPONSOR_LOCK_MS = 3000;
const HOLD_TO_PAUSE_MS = 220;
const SWIPE_DISTANCE = 40;
const fmt = (n: number) => new Intl.NumberFormat("en").format(n);
const dateFmt = (date: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(date));
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;
const interactiveSelector = "a,button,input,label,form,textarea,select";
const isInteractive = (target: EventTarget | null) => target instanceof Element && !!target.closest(interactiveSelector);

function CountUp({ value }: { value: number }) {
  return <>{fmt(useCountUp(value))}</>;
}

function HeroNumber({ value }: { value: number }) {
  const text = fmt(useCountUp(value));
  const size = text.length >= 7 ? " is-xs" : text.length === 6 ? " is-sm" : text.length === 5 ? " is-md" : "";
  return <div className={`hero-number${size}`}>{text}</div>;
}

function PlayIcon() {
  return <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>;
}
function PauseIcon() {
  return <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>;
}

export default function StoryPlayer({ wrap, initialSlide }: { wrap: Wrap; initialSlide: string }) {
  const { profile, stats } = wrap;
  const slides = useMemo<SlideId[]>(() => {
    if (!stats.postCount) return ["year", "intro", "posts", "archetype", "sponsor", "summary"];
    return ["year", "intro", "posts", "reactions", ...(stats.topPost ? ["top" as const] : []), "month", "day", ...(stats.longestStreak && stats.longestStreak.weeks >= 2 ? ["streak" as const] : []), "archetype", "sponsor", "summary"];
  }, [stats]);
  const reducedMotion = useReducedMotion();
  const { index, dir, cycle, paused, go, setPause, togglePause } = useStoryEngine(slides.length, Math.max(0, slides.indexOf(initialSlide as SlideId)));
  const [track, setTrack] = useState<number>(() => typeof window === "undefined" ? 3 : Number(localStorage.getItem("yip-track") ?? 3));
  const [roast, setRoast] = useState("");
  const [roasting, setRoasting] = useState(false);
  const [email, setEmail] = useState("");
  const [emailState, setEmailState] = useState("");
  const [remaining, setRemaining] = useState(3);
  const [origin, setOrigin] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const slide = slides[index];
  const locked = slide === "sponsor" && remaining > 0;

  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => { setRemaining(3); }, [slide]);
  useEffect(() => {
    if (slide !== "sponsor" || paused || remaining <= 0) return;
    const id = window.setTimeout(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [slide, paused, remaining]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("s", slide);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }, [slide]);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    if (track !== 3) { audio.src = musicFiles[track]; audio.volume = 0.45; void audio.play().catch(() => {}); }
  }, [track]);

  const requestGo = useCallback((next: number) => {
    if (next > index && slide === "sponsor" && remaining > 0) return;
    if (next !== index) setRoast("");
    go(next);
  }, [go, index, remaining, slide]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input,textarea,select")) return;
      if (event.key === "ArrowRight") { event.preventDefault(); requestGo(index + 1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); requestGo(index - 1); }
      else if (event.key === " " || event.key === "k") { event.preventDefault(); togglePause(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, requestGo, togglePause]);

  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const gestureStart = useRef<{ x: number; y: number } | null>(null);
  const clearHold = () => {
    if (holdTimer.current !== null) { window.clearTimeout(holdTimer.current); holdTimer.current = null; }
  };
  const releaseHold = () => {
    clearHold();
    if (held.current) { held.current = false; setPause("hold", false); }
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || isInteractive(event.target)) return;
    gestureStart.current = { x: event.clientX, y: event.clientY };
    held.current = false;
    clearHold();
    holdTimer.current = window.setTimeout(() => { held.current = true; setPause("hold", true); }, HOLD_TO_PAUSE_MS);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const start = gestureStart.current;
    gestureStart.current = null;
    const wasHeld = held.current;
    releaseHold();
    if (wasHeld || isInteractive(event.target)) return;
    if (start) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
        requestGo(index + (dx < 0 ? 1 : -1));
        return;
      }
    }
    const rect = event.currentTarget.getBoundingClientRect();
    requestGo(event.clientX - rect.left < rect.width * 0.3 ? index - 1 : index + 1);
  };

  const toggleMusic = () => setTrack((current) => { const next = (current + 1) % tracks.length; localStorage.setItem("yip-track", String(next)); return next; });
  const doRoast = async () => {
    setRoasting(true);
    setPause("roast", true);
    try { const response = await fetch("/api/roast", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: wrap.slug }) }); const data = await response.json() as { roast?: string }; setRoast(data.roast || "The algorithm took one look at your drafts and asked for a quiet minute."); }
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

  return <main className="story-page">
    <audio ref={audioRef} loop preload="none" aria-hidden="true" />
    <header className="story-topbar">
      <a className="wordmark" href="/" aria-label="Year in Posts home"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span></a>
      <div className="story-controls">
        <button className="story-icon-button" onClick={togglePause} aria-label={paused ? "Play story" : "Pause story"}>{paused ? <PlayIcon /> : <PauseIcon />}</button>
        <button className="music-toggle" onClick={toggleMusic} aria-label={`Music: ${tracks[track]}. Change soundtrack`}><span className="music-bars" aria-hidden="true"><i/><i/><i/><i/></span>{tracks[track]}</button>
      </div>
    </header>
    <div className="story-shell">
      <button className="story-arrow story-arrow-left" onClick={() => requestGo(index - 1)} aria-label="Previous story" disabled={index === 0}>←</button>
      <section
        className={`story-card slide-${slide}${paused ? " is-paused" : ""}`}
        style={{ backgroundColor: colors[slide] }}
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${slides.length}: ${labels[slide]}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerLeave={releaseHold}
        onPointerCancel={releaseHold}
        onContextMenu={(event) => event.preventDefault()}
      >
        <div className="story-progress">
          {slides.map((id, i) => (
            <button
              key={id}
              className={`progress-segment${i < index ? " is-done" : ""}${i === index ? " is-active" : ""}`}
              onClick={() => requestGo(i)}
              aria-label={`Go to ${labels[id]}`}
              aria-current={i === index ? "step" : undefined}
            >
              {i === index && !reducedMotion && durations[id] > 0 && (
                <span
                  key={`${id}-${cycle}`}
                  className="segment-fill"
                  style={{ "--duration": `${durations[id] - (id === "sponsor" ? SPONSOR_LOCK_MS : 0)}ms`, "--delay": `${id === "sponsor" ? SPONSOR_LOCK_MS : 0}ms` } as CSSProperties}
                  onAnimationEnd={() => { if (index < slides.length - 1) go(index + 1); }}
                />
              )}
            </button>
          ))}
        </div>
        <div className="sr-only" aria-live="polite">{`Slide ${index + 1} of ${slides.length}: ${labels[slide]}`}</div>
        <div key={`${slide}-${cycle}`} className={`slide-content slide-enter${dir < 0 ? " from-left" : ""}`}>
          <div className="slide-kicker reveal">{labels[slide]}</div>
          {slide === "year" && <>
            <h1 className="year-title" aria-label="2026">{"2026".split("").map((letter, i) => <span key={i} className="letter" aria-hidden="true" style={delay(80 + i * 60)}>{letter}</span>)}</h1>
            <p className="slide-lede reveal" style={delay(210)}>Your year on the feed<br/>is ready.</p>
            <div className="year-mosaic" aria-hidden="true">{Array.from({ length: 35 }, (_, i) => <i key={i} className={(i * 7 + 3) % 5 === 0 ? "quiet" : (i * 3) % 4 === 0 ? "bright" : ""} style={delay(160 + (i * 37) % 320)}/>)}</div>
            <div className="slide-bottom reveal" style={delay(340)}><span>11 SCREENS · ONE VERY ONLINE YEAR</span><b className="tap-hint">TAP →</b></div>
          </>}
          {slide === "intro" && <>
            <div className="profile-tile" aria-hidden="true">{profile.profilePicture ? <img src={profile.profilePicture} alt="" /> : <span>{profile.firstName.slice(0, 1)}</span>}</div>
            <h1 className="mask-lines">
              <span className="mask-line" style={delay(180)}><span>Hey,</span></span>
              <span className="mask-line" style={delay(260)}><span>{profile.firstName}.</span></span>
            </h1>
            <p className="slide-lede reveal" style={delay(360)}>{stats.postCount ? `${fmt(profile.followers ?? 0)} followers watched you show up.` : "The feed kept moving. You took it all in."}<br/>Let’s rewind it.</p>
            <div className="slide-bottom reveal" style={delay(440)}>@{profile.handle || profile.firstName.toLowerCase()} <span>· 2026 EDITION</span></div>
          </>}
          {slide === "posts" && <>{stats.postCount ? <>
            <h2 className="reveal" style={delay(70)}>Turns out you had<br/>a lot to say.</h2>
            <div className="reveal" style={delay(140)}><HeroNumber value={stats.postCount} /></div>
            <p className="slide-lede reveal" style={delay(210)}>That’s <strong>{stats.perWeek}</strong> a week.</p>
            <div className="outline-words" aria-hidden="true">POST POST POST</div>
            <div className="slide-bottom reveal" style={delay(340)}>ORIGINAL POSTS PUBLISHED IN 2026</div>
          </> : <>
            <h2 className="reveal" style={delay(70)}>You were here.<br/>Just… observing.</h2>
            <div className="hero-number lurker reveal" style={delay(140)}>0</div>
            <p className="slide-lede reveal" style={delay(210)}>You lurked all year.<br/>The feed noticed nothing. We noticed.</p>
            <div className="slide-bottom reveal" style={delay(340)}>NEXT YEAR, LEAVE A LITTLE TRACE</div>
          </>}</>}
          {slide === "reactions" && <>
            <h2 className="reveal" style={delay(70)}>People noticed.</h2>
            <div className="reveal" style={delay(140)}><HeroNumber value={stats.totalReactions} /></div>
            <p className="slide-lede reveal" style={delay(210)}><span className="sparkle">✳</span> reactions <span className="plus">+</span> {fmt(stats.totalComments)} comments</p>
            <div className="reaction-sparkles" aria-hidden="true">✳　✦　✳</div>
            <div className="slide-bottom reveal" style={delay(340)}>A LITTLE PROOF YOUR WORDS LANDED</div>
          </>}
          {slide === "top" && stats.topPost && <>
            <h2 className="reveal" style={delay(70)}>One post<br/>made a mark.</h2>
            <blockquote className="reveal" style={delay(160)}>“{stats.topPost.text.slice(0, 160)}{stats.topPost.text.length > 160 ? "…" : ""}”</blockquote>
            <div className="top-post-stats"><b>↗ {fmt(stats.topPost.reactions)}</b><span>reactions</span><b>◯ {fmt(stats.topPost.comments)}</b><span>comments</span></div>
            <div className="slide-bottom reveal" style={delay(340)}>{dateFmt(stats.topPost.date)} · YOUR MOST LOVED POST</div>
          </>}
          {slide === "month" && <>
            <h2 className="reveal" style={delay(70)}>You found your<br/>posting rhythm.</h2>
            <div className="hero-word reveal" style={delay(140)}>{stats.bestMonth.month}</div>
            <p className="slide-lede reveal" style={delay(210)}>{stats.bestMonth.count} posts in {stats.bestMonth.days} days.</p>
            <div className="month-chart" aria-label="Posts per month">{stats.months.map((m, i) => <div key={m.month} className={m.month === stats.bestMonth.month ? "best" : ""}><i style={{ height: `${Math.max(4, m.count / Math.max(1, ...stats.months.map(x => x.count)) * 100)}%`, ...delay(260 + i * 55) }} /><small>{m.month.slice(0, 1)}</small></div>)}</div>
            <div className="slide-bottom reveal" style={delay(340)}>12 MONTHS, ONE CLEAR FAVOURITE</div>
          </>}
          {slide === "day" && <>
            <h2 className="reveal" style={delay(70)}>Your calendar had<br/>a favourite.</h2>
            <div className="weekday-list" aria-label="Posts by day of week">{stats.weekdays.map((d, i) => <div key={d.day} className={d.day === stats.bestDay.day ? "winner" : ""} style={delay(150 + i * 65)}><span>{d.day.slice(0, 3)}</span><i>{d.day === stats.bestDay.day ? d.day : ""}</i><b>{d.count}</b></div>)}</div>
            <p className="slide-lede reveal" style={delay(640)}><strong>{stats.bestDay.count} posts</strong> on {stats.bestDay.day}s.</p>
            <div className="slide-bottom reveal" style={delay(720)}>YOUR PEAK POSTING DAY</div>
          </>}
          {slide === "streak" && stats.longestStreak && <>
            <h2 className="reveal" style={delay(70)}>Consistency<br/>looked good on you.</h2>
            <div className="hero-number reveal" style={delay(140)}><CountUp value={stats.longestStreak.weeks} /><small> weeks</small></div>
            <p className="slide-lede reveal" style={delay(210)}>in a row. You kept the conversation going.</p>
            <div className="streak-boxes" aria-label={`${stats.longestStreak.weeks} weeks in a row`}>{Array.from({ length: stats.longestStreak.weeks }, (_, i) => <i key={i} style={delay(280 + i * 90)} />)}</div>
            <div className="slide-bottom reveal" style={delay(340)}>{dateFmt(stats.longestStreak.start)} — {dateFmt(stats.longestStreak.end)}</div>
          </>}
          {slide === "archetype" && <>
            <h2 className="reveal" style={delay(70)}>You are…</h2>
            <div className="archetype-name">{stats.postCount ? wrap.archetype.archetype : "The Quiet Observer"}</div>
            <p className="slide-lede reveal" style={delay(260)}>{wrap.archetype.why}</p>
            <button className="roast-button reveal" style={delay(340)} onClick={doRoast} disabled={roasting}>{roasting ? "COOKING…" : "ROAST ME ↗"}</button>
            {roast && <p className="roast-copy" role="status">{roast}</p>}
            <div className="slide-bottom reveal" style={delay(420)}>A VERY UNOFFICIAL CREATOR ARCHETYPE</div>
          </>}
          {slide === "sponsor" && <>
            <div className="sponsor-brand reveal" style={delay(140)}>YOUR BRAND<br/><small>could be right here.</small></div>
            <p className="slide-lede reveal" style={delay(210)}>The tools that help creators<br/>do their best work.</p>
            <a className="sponsor-link reveal" style={delay(280)} href="/sponsor">Partner with Year in Posts ↗</a>
            <div className="slide-bottom reveal" style={delay(340)}>{locked ? <span className="lock-text">YOUR SUMMARY UNLOCKS IN {remaining}…</span> : "TAP RIGHT TO SEE YOUR SUMMARY →"}</div>
          </>}
          {slide === "summary" && <>
            <div className="summary-heading reveal" style={delay(40)}><span>YEAR IN POSTS</span><b>2026</b></div>
            <div className="summary-profile reveal" style={delay(90)}>{profile.profilePicture ? <img src={profile.profilePicture} alt="" /> : <span className="summary-avatar">{profile.firstName[0]}</span>}<div><strong>{profile.name}</strong><small>{profile.headline || "A year on the feed"}</small></div></div>
            <div className="summary-title reveal" style={delay(140)}>My year<br/>in posts.</div>
            <div className="summary-grid">
              <div className="summary-cell cell-posts reveal" style={delay(200)}><small>POSTS</small><b>{fmt(stats.postCount)}</b></div>
              <div className="summary-cell reveal" style={delay(240)}><small>REACTIONS</small><b>{fmt(stats.totalReactions)}</b></div>
              <div className="summary-cell reveal" style={delay(280)}><small>BEST MONTH</small><b>{stats.bestMonth.month}</b></div>
              <div className="summary-cell reveal" style={delay(320)}><small>BEST DAY</small><b>{stats.bestDay.day}</b></div>
              <div className="summary-cell reveal" style={delay(360)}><small>STREAK</small><b>{stats.longestStreak ? `${stats.longestStreak.weeks} weeks` : "—"}</b></div>
              <div className="summary-cell cell-archetype reveal" style={delay(400)}><small>ARCHETYPE</small><b>{wrap.archetype.archetype}</b></div>
            </div>
            <div className="summary-footer reveal" style={delay(440)}>YEARINPOSTS.COM <span>NOT AFFILIATED WITH LINKEDIN</span></div>
            <div className="summary-actions reveal" style={delay(480)}><button className="primary-button" onClick={share}>Share my year ↗</button><a className="secondary-button" href={`/w/${wrap.slug}/card.png`} download="my-2026-year-in-posts.png">Save image ↓</a><button className="replay-button" onClick={() => requestGo(0)}><span aria-hidden="true">↺</span> Replay</button></div>
            <form className="email-capture reveal" style={delay(520)} onSubmit={saveEmail} onFocusCapture={() => setPause("focus", true)} onBlurCapture={() => setPause("focus", false)}><label htmlFor="summary-email">Get next year’s wrap + creator tips</label><div><input id="summary-email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button aria-label="Join email list">→</button></div><span role="status">{emailState}</span></form>
          </>}
        </div>
        <div className="slide-corner" aria-hidden="true" />
      </section>
      <button className="story-arrow story-arrow-right" onClick={() => requestGo(index + 1)} aria-label={locked ? `Next story in ${remaining} seconds` : "Next story"} disabled={index === slides.length - 1 || locked}>→</button>
    </div>
    <footer className="story-footer"><span>← → NAVIGATE · SPACE PAUSE</span><span>NOT AFFILIATED WITH LINKEDIN</span><a href="/remove">Remove my data</a></footer>
  </main>;
}
