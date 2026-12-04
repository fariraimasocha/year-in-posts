"use client";

import { useState } from "react";

export default function SponsorPage() {
  const [email, setEmail] = useState(""); const [status, setStatus] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { const res = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "sponsor" }) }); setStatus(res.ok ? "Thanks. We’ll send the partnership details shortly." : "Couldn’t save that. Please try again."); }
    catch { setStatus("Couldn’t save that. Please try again."); } finally { setBusy(false); }
  };
  return <main className="info-page sponsor-page"><header className="landing-header"><a className="wordmark" href="/"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span></a><a className="header-link" href="/">← Back home</a></header><div className="info-content"><p className="eyebrow">PARTNERSHIPS · 2026</p><h1>Be part of<br/>the rewind.</h1><p className="info-lede">Year in Posts gives creators a moment to see what their work meant this year. One thoughtfully placed sponsor appears in every wrap, after the story and before the share card.</p><div className="sponsor-preview"><small>ONE SPONSOR SCREEN</small><b>Seen by people<br/>who make things.</b><span>Keep it useful. Keep it human.</span></div><h2>Let’s make it a good fit.</h2><p>Tell us where to reach you and we’ll send the audience overview, placement details, and launch availability.</p><form className="info-form" onSubmit={submit}><label htmlFor="sponsor-email">Work email</label><div><input id="sponsor-email" type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="primary-button" disabled={busy}>{busy ? "Sending…" : "Request details →"}</button></div><span role="status">{status}</span></form><p className="info-fine">No automated pitch sequence. Just one reply from the person building this.</p></div><footer className="info-footer"><span>NOT AFFILIATED WITH LINKEDIN</span><a href="/remove">Remove your data</a></footer></main>;
}
