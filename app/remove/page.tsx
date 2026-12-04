"use client";

import { useState } from "react";

export default function RemovePage() {
  const [url, setUrl] = useState(""); const [email, setEmail] = useState(""); const [status, setStatus] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setStatus("");
    try { const res = await fetch("/api/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, email }) }); const data = await res.json(); setStatus(res.ok ? data.message || "Your request is received. We’ll remove the matching wrap." : data.error || "Couldn’t submit your request. Please try again."); }
    catch { setStatus("Couldn’t submit your request. Please try again."); } finally { setBusy(false); }
  };
  return <main className="info-page remove-page"><header className="landing-header"><a className="wordmark" href="/"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span></a><a className="header-link" href="/">← Back home</a></header><div className="info-content"><p className="eyebrow">YOUR POSTS, YOUR CALL</p><h1>Want your<br/>wrap gone?</h1><p className="info-lede">Year in Posts uses public LinkedIn posts to create a shareable recap. Send the profile URL and the email address you used, and we’ll remove its stored wrap and associated data.</p><form className="info-form remove-form" onSubmit={submit}><label htmlFor="remove-url">LinkedIn profile URL</label><input id="remove-url" type="url" required placeholder="https://www.linkedin.com/in/your-name" value={url} onChange={(e) => setUrl(e.target.value)} /><label htmlFor="remove-email">Your email</label><input id="remove-email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="primary-button" disabled={busy}>{busy ? "Sending request…" : "Request removal →"}</button><span role="status">{status}</span></form><div className="privacy-detail"><b>What happens next</b><p>We’ll look up the profile, remove any matching wrap, and use your email only to verify and respond to this request.</p></div></div><footer className="info-footer"><span>NOT AFFILIATED WITH LINKEDIN</span><a href="/sponsor">Sponsor this year</a></footer></main>;
}
