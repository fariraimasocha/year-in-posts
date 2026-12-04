# Year in Posts

A 2026 LinkedIn year recap. This app runs on Next.js and Cloudflare Workers, with cached wraps and spend accounting in D1.

## Local setup

Requirements: Node.js 20+, pnpm, and a Cloudflare account only for remote setup/deploy. Install packages and copy `.dev.vars.example` to `.dev.vars`, then add the SocialCrawl and Anthropic API keys. Keep `.dev.vars` private.

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm run db:local
pnpm run build
pnpm run dev
```

The local Worker is at `http://localhost:8787`. Use `?mock=1` on the landing page for the demo flow and open `/w/demo/card.png` to preview the share card. `.dev.vars` is consumed by Wrangler's Worker runtime. `pnpm run dev:next` starts Next's development server for UI-only work; D1-backed routes require the local Worker runtime.

## Cloudflare setup

Create a D1 database named `year-in-posts`, then replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc` with its ID. Apply the schema with `pnpm run db:remote`. Add `SOCIALCRAWL_API_KEY`, `ANTHROPIC_API_KEY`, and `DAILY_CREDIT_BUDGET` as Worker secrets/vars in Cloudflare. Set `NEXT_PUBLIC_SITE_URL` to the public canonical origin.

To build and inspect the Worker locally:

```sh
pnpm run build
pnpm run preview
```

To publish after the production environment is configured:

```sh
pnpm run deploy
```

`pnpm run upload` builds and uploads an unpublished Worker version. Do not use it as a substitute for configuring the D1 ID and production secrets.

## Operator notes

- The wrap API checks cached records before charging for new profile work. D1 `spend` tracks daily credits against `DAILY_CREDIT_BUDGET`.
- Monitor Worker logs and D1 spend rows during the first real profile runs. Compare returned post counts against the source profile before launch.
- Sponsor copy and contact details need to be filled in on the sponsor page before launch. The remove endpoint/page should be checked against the deployed domain and process opt-out requests promptly.
- Add royalty-free music loops at `public/music/techno.mp3`, `lofi.mp3`, and `synth.mp3`; they are intentionally not bundled.
- Public wrap pages should remain `noindex` and include the “Not affiliated with LinkedIn” notice.

## Checks

```sh
pnpm run check
node --experimental-strip-types lib/stats.test.ts
```
