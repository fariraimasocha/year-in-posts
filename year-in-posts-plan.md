# Year in Posts: a 2026 LinkedIn wrap (launch on 9 Dec 2026)

## Context
Build a story-style yearly recap of LinkedIn posts, like git-wrapped.com but for LinkedIn. Data comes from the SocialCrawl API. Launch before LinkedIn's own year-end recap. It's completely free for users and makes money from a sponsor screen plus an email funnel. The visual reference is the git-wrapped screenshots in `/Users/fariraimasocha/Desktop/git-wrapped/`.

## Design language (copied from the screenshots, not git-wrapped's branding)
- A 9:16 card centred on a dark (#0c0c0c) page, with rounded corners.
- 11 progress segments across the top, tap zones on the left and right, and ← → arrow buttons outside the card.
- Top row: a small square logo with "YEAR IN POSTS" on the left, and the music button (bars icon + genre name) on the right.
- Every screen follows the same pattern:
  1. a small label in capitals, monospace (e.g. `TOTAL POSTS`)
  2. a teaser headline
  3. a big number in a heavy extended display font, revealed after about 600ms
  4. one supporting line, plus a small caption at the bottom
- Each screen has a flat colour background with one tilted square shape (offset shadow) in a corner.
- Fonts: a heavy extended display font for the big text (e.g. Unbounded / Archivo Expanded via `next/font`), Inter for body text, JetBrains Mono for labels.
- Palette: lime #DFFF5E, green #6CD36B, blue #3339F1, pink #EC5DAE, orange #EE733A, lavender #C6B6F8, cream #F4F2EC, black.

## Screens (11)
| # | id | bg | content |
|---|----|----|---------|
| 1 | year | lime | Huge "2026", a grid of small squares, "Your year on the feed is ready." TAP → |
| 2 | intro | green | Tilted photo, "Hey, {firstName}." "{followers} followers watched you post. Let's rewind it." Caption: @handle · 2026 EDITION |
| 3 | posts | pink | TOTAL POSTS · {n} · "That's {perWeek} a week." Outlined "post post post" in the background |
| 4 | reactions | black | TOTAL REACTIONS · {reactions} + {comments} comments · sparkles · "People noticed." |
| 5 | top | cream | YOUR BIGGEST HIT · post text snippet (~140 chars) · reactions · comments · date |
| 6 | month | orange | BEST MONTH · "{Month}" · "{n} posts in {days} days." 12-column square bar chart with the best month highlighted |
| 7 | day | lavender | PEAK POSTING DAY · Monday…Sunday in outline, winner in solid · "{n} posts on {Day}s." |
| 8 | streak | blue | LONGEST STREAK · "{n} weeks in a row." · row of squares · caption showing the date range |
| 9 | archetype | lime | YOU ARE… · "{archetype}" · one line explaining why · [Roast me] button (roast shows on this screen, never stored) |
| 10 | sponsor | blue | "Supported by" + sponsor card. Next is locked for 3s. "TAP RIGHT TO SEE YOUR SUMMARY" |
| 11 | summary | dark | Share card (bento) + Share / Save image + Replay |

Screens with no data are skipped (no top post if 0 posts, no streak if under 2 weeks). Zero posts gives a special "You lurked all year" screen at #3, then it jumps to the archetype screen.

## Music
- Three royalty-free mp3 loops in `/public/music/`: `techno.mp3`, `lofi.mp3`, `synth.mp3`. **The user downloads them** (e.g. from Pixabay Music); I build the player.
- One `<audio loop>`. Playback starts on the first tap because browsers block autoplay. The button cycles TECHNO HOUSE → CHILL LOFI → SYNTHWAVE → OFF, and the choice is saved in localStorage.

## Share (MVP)
- One card style (**bento**): photo, name, "My 2026", tiles for posts, reactions, best month, best day, streak, archetype. Footer: yearinposts domain. Colour pickers and extra styles (poster, headline, OG) come after launch.
- The card PNG comes from `/w/[slug]/card.png` (`next/og`, 1080×1350). The same image is the page's link preview.
- **Share:** `navigator.share({ files: [png], url })` where it's supported. Otherwise it opens `https://www.linkedin.com/sharing/share-offsite/?url=<wrap url>` and copies the link.
- **Save image:** downloads the PNG.
- Optional email field under the buttons: "Get next year's wrap + creator tips."
- "Vs a friend" and "You vs 2025" are left out.

## Decisions
1. **Free, using search only.** Posts come from `GET /v1/linkedin/search/posts?from_member=<urn>&since=2026-01-01&sort_by=date_posted`, walking pages. The profile comes from `GET /v1/linkedin/profile`. Each result is cached by profile slug in D1. Cost is about 100–150 credits a wrap, roughly £0.30.
2. **Money:** a sponsor screen (#10), sold before launch, plus a /sponsor page and email capture.
3. **Spending cap:** a daily credit budget (`DAILY_CREDIT_BUDGET`). Once it's used up, a new profile gets an email waitlist. Cached profiles are always served.
4. **Privacy:** normal wraps are public. Roasts are never stored and have no URL. A /remove opt-out page. noindex. A "Not affiliated with LinkedIn" footer, and no LinkedIn branding.
5. **Stack:** Next.js on Cloudflare (`cf init`, `cf dev`, `cf deploy`) with D1, `next/og`, and Claude Haiku (`claude-haiku-5-5`) for the archetype and roast.
6. **Project location:** `~/Desktop/year-in-posts`. The user adds `SOCIALCRAWL_API_KEY` (and `ANTHROPIC_API_KEY`) to `.dev.vars`.

## Files
- `lib/socialcrawl.ts`: fetch wrapper, `getProfile(url)`, `getPosts(urn)` (walks pages and adds the credits used).
- `lib/stats.ts`: pure `computeStats(profile, posts)` that returns totals, top post, months[12], weekdays[7], longest weekly streak. `lib/stats.test.ts` is a small assert-based check (streak spanning a year boundary, zero posts, ties).
- `lib/archetype.ts`: Haiku prompt that returns `{archetype, why}` as JSON, plus `roast(posts)`.
- `db/schema.sql`: `wraps(slug PK, json, created_at)`, `spend(day PK, credits)`, `emails(email, slug, source, created_at)`.
- `app/page.tsx`: landing page. Headline "Your year on the feed.", LinkedIn URL input, "Unwrap 2026 →", counter of wraps so far, "watch a demo" link (`?mock=1`).
- `app/api/wrap/route.ts`: cache → budget → SocialCrawl → stats → archetype → save.
- `app/api/roast/route.ts`, `app/api/email/route.ts`.
- `app/w/[slug]/page.tsx`: the story player. Loading screen with jokey captions ("Scrolling your feed…", "Counting your humble-brags…"), slides as a plain array, `?s=<id>` deep links.
- `app/w/[slug]/card.png/route.tsx`: the bento card via `next/og`.
- `components/slides/*.tsx`: one small component per screen.
- `app/sponsor`, `app/remove`.
- `lib/mock.ts`: mock wrap data for `?mock=1` and for building screens before the API key arrives.

## Order (launch 9 Dec)
1. Scaffold with `cf init`, then mock data and all 11 screens (can start now, no key needed).
2. Once the user adds the key: data test on their own LinkedIn URL. Log the raw JSON, map the real field names, and compare post counts.
3. Wire up the API, D1, budget, archetype and roast.
4. Share card, share/save buttons, music player.
5. Sponsor, remove and waitlist pages, polish, mobile testing, then `cf deploy`.

## Verification
- `node lib/stats.test.ts` (or tsx) passes.
- `cf dev`: open `/w/demo?mock=1` and tap through all 11 screens. Check that `?s=` deep links work, music switches tracks, and next is locked for 3s on the sponsor screen.
- Real run on the user's URL: post count within about 20% of the profile, second load served from cache with `spend` unchanged.
- Set the budget to 0: a new profile shows the waitlist, a cached one still loads.
- Roast creates no D1 row.
- Card PNG renders at `/w/<slug>/card.png` and in the LinkedIn Post Inspector.
