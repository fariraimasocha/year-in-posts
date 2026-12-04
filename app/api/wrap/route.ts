import { NextResponse } from 'next/server';
import { getArchetype } from '../../../lib/archetype';
import { getPosts, getProfile, MAX_WRAP_CREDITS } from '../../../lib/socialcrawl';
import { canonicalProfileUrl, findCached, acquireLease, isSuppressed, releaseLease, renewLease, reserveCredits, saveWrap, settleCredits } from '../../../lib/storage';
import { computeStats } from '../../../lib/stats';
import type { Wrap } from '../../../lib/types';

export const runtime = 'edge';

const jsonError = (message: string, status: number) => NextResponse.json({ error: message }, { status });
const utcDay = () => new Date().toISOString().slice(0, 10);

export async function POST(request: Request) {
  let body: { url?: string };
  try { body = await request.json(); } catch { return jsonError('Send a JSON body with a LinkedIn profile URL.', 400); }
  if (typeof body.url !== 'string' || body.url.length > 500) return jsonError('Enter a LinkedIn profile URL.', 400);
  let canonical: ReturnType<typeof canonicalProfileUrl>;
  try { canonical = canonicalProfileUrl(body.url); } catch (error) { return jsonError(error instanceof Error ? error.message : 'Invalid profile URL.', 400); }

  try {
    if (await isSuppressed(canonical.profileKey)) return jsonError('This profile has an approved removal request.', 410);
    const cached = await findCached(canonical.profileKey);
    if (cached) return NextResponse.json({ slug: cached.slug });

    const token = crypto.randomUUID();
    const now = Date.now();
    if (!(await acquireLease(canonical.profileKey, token, now))) {
      for (let i = 0; i < 25; i++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        const later = await findCached(canonical.profileKey);
        if (later) return NextResponse.json({ slug: later.slug });
        if (await isSuppressed(canonical.profileKey)) return jsonError('This profile has an approved removal request.', 410);
      }
      return NextResponse.json({ error: 'A wrap for this profile is already being prepared. Try again shortly.' }, { status: 409, headers: { 'Retry-After': '5' } });
    }

    const day = utcDay();
    const budget = Math.max(0, Number(process.env.DAILY_CREDIT_BUDGET ?? 10000) || 0);
    // Documented upper bound: 5 credits for the profile plus 5 per search
    // page, at most 50 pages. Reserve before any paid API calls.
    if (!(await reserveCredits(day, MAX_WRAP_CREDITS, budget))) {
      await releaseLease(canonical.profileKey, token);
      return NextResponse.json({ waitlist: true }, { status: 429 });
    }
    let charged = 0;
    let completed = false;
    try {
      const profileResult = await getProfile(canonical.url);
      charged += profileResult.credits;
      if (!profileResult.value.urn) throw new Error('SocialCrawl did not return a member URN for this profile.');
      const postsResult = await getPosts(profileResult.value.urn, undefined, async () => {
        if (!(await renewLease(canonical.profileKey, token, Date.now()))) throw new Error('The wrap request lease expired.');
      });
      charged += postsResult.credits;
      const posts = postsResult.value;
      const stats = computeStats(profileResult.value, posts);
      const slug = `${canonical.handle.slice(0, 56)}-${crypto.randomUUID().slice(0, 8)}`;
      const wrap: Wrap = {
        slug,
        generatedAt: new Date().toISOString(),
        profile: profileResult.value,
        stats: { ...stats, topPost: stats.topPost ? { ...stats.topPost, text: stats.topPost.text.slice(0, 500) } : null },
        archetype: await getArchetype(posts),
      };
      await saveWrap(canonical.profileKey, token, wrap);
      completed = true;
      return NextResponse.json({ slug });
    } finally {
      // Unknown failures conservatively retain the whole reservation; successful
      // calls reconcile to reported API credits.
      await settleCredits(day, MAX_WRAP_CREDITS, completed ? charged : MAX_WRAP_CREDITS);
      await releaseLease(canonical.profileKey, token);
    }
  } catch (error) {
    console.error('wrap generation failed', error);
    return jsonError('We could not prepare this wrap. Please try again later.', 502);
  }
}
