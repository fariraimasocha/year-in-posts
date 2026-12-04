import { getWrapCount } from "../lib/storage";
import LandingForm from "../components/LandingForm";

export const metadata = {
  title: "Year in Posts — Your 2026 on the feed",
  description: "A story-style recap of your public LinkedIn posts from 2026. Free, personal, and ready to share.",
};

export default async function HomePage() {
  const count = await getWrapCount();
  return <main className="landing-page">
    <header className="landing-header"><a className="wordmark" href="/" aria-label="Year in Posts home"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span><b>2026</b></a><a className="header-link" href="/sponsor">Sponsor this year <span>↗</span></a></header>
    <section className="landing-hero">
      <div className="landing-copy">
        <p className="eyebrow"><span className="eyebrow-star">✳</span> A YEAR-END RECAP FOR YOUR LINKEDIN FEED</p>
        <h1>Your year<br/>on the feed.</h1>
        <p className="landing-description">The posts, the people, the moments that travelled further than you expected. Your 2026, replayed as a story.</p>
        <LandingForm count={count} />
        <p className="privacy-note">Free to make. Built from your public posts. <a href="/remove">Remove your data anytime.</a></p>
      </div>
      <div className="landing-art" aria-label="A preview of your year in posts">
        <div className="art-grid" aria-hidden="true">{Array.from({ length: 70 }, (_, i) => <i key={i} className={(i * 7 + 5) % 9 === 0 ? "empty" : (i * 3) % 8 === 0 ? "light" : (i * 5) % 6 === 0 ? "mid" : ""} />)}</div>
        <div className="art-sticker"><span>YOUR YEAR</span><b>20<br/>26</b></div>
        <div className="art-note"><span>01 — 11</span><b>POSTS.<br/>PEOPLE.<br/>PERSPECTIVE.</b><i>SCROLL TO REWIND ↘</i></div>
        <div className="art-orbit" aria-hidden="true">✳</div>
      </div>
    </section>
    <section className="landing-proof" aria-label="What you’ll see in your wrap">
      <div><small>YOUR POSTS</small><b>The stories you shared.</b></div><span className="proof-arrow">↗</span>
      <div><small>YOUR PEOPLE</small><b>The reactions that came back.</b></div><span className="proof-arrow">↗</span>
      <div><small>YOUR YEAR</small><b>A little perspective.</b></div>
    </section>
    <footer className="landing-footer"><a className="wordmark" href="/"><span className="brand-mark">Y</span><span>YEAR IN POSTS</span></a><span>NOT AFFILIATED WITH LINKEDIN</span><nav><a href="/sponsor">Sponsor</a><a href="/remove">Data removal</a></nav></footer>
  </main>;
}
