import type { WrapPost, WrapProfile } from './types';

const API = 'https://www.socialcrawl.dev/v1/linkedin';
const PAGE_CREDITS = 5;
const MAX_PAGES = 50;
export const MAX_WRAP_CREDITS = PAGE_CREDITS * (MAX_PAGES + 1); // profile + documented 50-page walk

type Json = Record<string, any>;
type CrawlResult<T> = { value: T; credits: number };

async function call(path: string, params: Record<string, string>, key: string): Promise<Json> {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const response = await fetch(url, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(28_000) });
  const raw = await response.text();
  if (!response.ok) throw new Error(`SocialCrawl ${response.status}: ${raw.slice(0, 300)}`);
  try { return JSON.parse(raw) as Json; } catch { throw new Error('SocialCrawl returned invalid JSON'); }
}

const dataOf = (json: Json): any => json.data ?? json;
const recordsOf = (json: Json): any[] => {
  const data = dataOf(json);
  if (Array.isArray(data)) return data;
  for (const key of ['posts', 'results', 'items']) if (Array.isArray(data?.[key])) return data[key];
  return [];
};
const paginationOf = (json: Json): Json => json.pagination ?? dataOf(json)?.pagination ?? {};
const n = (v: unknown) => typeof v === 'number' ? v : Number(v) || 0;
const first = (...values: any[]) => values.find((x) => x !== undefined && x !== null);

export function normalizeProfile(json: Json, url: string): WrapProfile {
  const p = dataOf(json)?.profile ?? dataOf(json)?.author ?? dataOf(json);
  const ext = p.ext ?? {};
  const fullName = String(first(p.display_name, p.name, p.full_name, [p.first_name, p.last_name].filter(Boolean).join(' '), 'LinkedIn creator'));
  const profileUrl = String(first(p.url, p.profile_url, url));
  const urn = String(first(ext.urn, p.urn, p.id, ''));
  const handle = new URL(profileUrl).pathname.split('/').filter(Boolean).at(-1) ?? '';
  return {
    name: fullName,
    firstName: String(first(p.first_name, fullName.split(/\s+/)[0], 'there')),
    headline: first(p.headline, p.description) || undefined,
    profileUrl,
    profilePicture: first(p.avatar_url, p.picture, p.image, p.profile_picture, p.avatar) || undefined,
    followers: first(p.followers, p.followers_count) == null ? undefined : n(first(p.followers, p.followers_count)),
    handle,
    urn,
  };
}

function normalizePost(post: Json): WrapPost | null {
  post = post.post ?? post;
  const engagement = post.engagement ?? {};
  const published = first(post.published_at, post.date_posted, post.created_at, post.timestamp, post.date, post.published);
  let date = typeof published === 'string' ? published : published ? new Date(Number(published)).toISOString() : '';
  if (/^\d{10,13}$/.test(date)) date = new Date(Number(date.length === 10 ? `${date}000` : date)).toISOString();
  const parsed = new Date(date);
  if (!date || !Number.isFinite(parsed.getTime())) return null;
  return {
    text: String(first(post.text, post.content, post.title, '')).slice(0, 3000),
    reactions: n(first(post.reactions, post.likes, post.reaction_count, post.likes_count, engagement.likes, engagement.reactions)),
    comments: n(first(post.comments, post.comment_count, post.comments_count, engagement.comments)),
    date: parsed.toISOString(),
  };
}

export async function getProfile(url: string, key = process.env.SOCIALCRAWL_API_KEY): Promise<CrawlResult<WrapProfile>> {
  if (!key) throw new Error('SOCIALCRAWL_API_KEY is not configured');
  const json = await call('profile', { url }, key);
  return { value: normalizeProfile(json, url), credits: n(json.credits_used ?? json.credits ?? 5) };
}

export async function getPosts(urn: string, key = process.env.SOCIALCRAWL_API_KEY, onPage?: () => Promise<void>): Promise<CrawlResult<WrapPost[]>> {
  if (!key) throw new Error('SOCIALCRAWL_API_KEY is not configured');
  const posts: WrapPost[] = [];
  let cursor = '';
  const cursors = new Set<string>();
  let credits = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    const params: Record<string, string> = { from_member: urn, since: '2026-01-01T00:00:00Z', sort_by: 'date_posted' };
    if (cursor) params.cursor = cursor;
    const json = await call('search/posts', params, key);
    await onPage?.();
    credits += n(json.credits_used ?? json.credits ?? PAGE_CREDITS);
    for (const row of recordsOf(json)) {
      const post = normalizePost(row);
      if (post && post.date >= '2026-01-01T00:00:00.000Z' && post.date < '2027-01-01T00:00:00.000Z') posts.push(post);
    }
    const pagination = paginationOf(json);
    const next = String(first(pagination.next_cursor, json.next_cursor, ''));
    if (!next || pagination.has_more === false || pagination.stopped_at === 'since' || recordsOf(json).length === 0) return { value: dedupe(posts), credits };
    if (cursors.has(next)) throw new Error('SocialCrawl repeated a pagination cursor; refusing an incomplete wrap');
    cursors.add(next);
    cursor = next;
  }
  throw new Error('SocialCrawl reached the documented 50-page limit; refusing an incomplete wrap');
}

function dedupe(posts: WrapPost[]) {
  const seen = new Set<string>();
  return posts.filter((post) => {
    const key = `${post.date}\u0000${post.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
