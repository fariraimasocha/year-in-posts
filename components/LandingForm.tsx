"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LandingForm({ count }: { count: number }) {
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/wrap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const data = await response.json();
      if (data.slug) { router.push(`/w/${data.slug}`); return; }
      if (response.status === 429 && data.waitlist) { setWaitlisted(true); setMessage("We’ve hit today’s free research limit. Leave your email and we’ll let you know when your wrap is ready."); }
      else setMessage(data.error || "That profile didn’t work. Check the URL and try again.");
    } catch { setMessage("Couldn’t reach the server. Please try again."); }
    finally { setBusy(false); }
  };
  const join = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { const response = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "waitlist" }) }); setMessage(response.ok ? "You’re on the list. We’ll be in touch." : "Please try again in a moment."); }
    catch { setMessage("Couldn’t save that just now. Try again shortly."); }
    finally { setBusy(false); }
  };
  return <>
    {!waitlisted ? <form className="landing-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="linkedin-url">LinkedIn profile URL</label>
      <span className="input-at" aria-hidden="true">↗</span>
      <input id="linkedin-url" type="url" required autoComplete="url" placeholder="linkedin.com/in/your-name" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button className="primary-button" disabled={busy}>{busy ? <><span className="spinner" /> Counting your posts…</> : "Unwrap 2026 →"}</button>
    </form> : <form className="waitlist-form" onSubmit={join}><label htmlFor="waitlist-email">Your email</label><div><input id="waitlist-email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="primary-button" disabled={busy}>{busy ? "Saving…" : "Join waitlist →"}</button></div></form>}
    {message && <p className={`form-message ${waitlisted ? "is-waitlist" : ""}`} role="status">{message}</p>}
    <nav className="landing-links" aria-label="More"><a href="/w/demo?mock=1">Watch the demo <span>↗</span></a><a href="/sponsor">Become a sponsor <span>↗</span></a></nav>
    <p className="landing-count"><span className="count-dot" /> {new Intl.NumberFormat("en").format(count)} WRAPS MADE SO FAR</p>
  </>;
}
