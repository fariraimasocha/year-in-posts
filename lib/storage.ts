import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { Wrap } from './types';

export function db() {
  const binding = getCloudflareContext().env.DB;
  if (!binding) throw new Error('Cloudflare D1 binding DB is not configured');
  return binding;
}

export async function getWrap(slug: string): Promise<Wrap | null> {
  const row = await db().prepare('SELECT json FROM wraps WHERE slug = ?').bind(slug).first<{ json: string }>();
  if (!row) return null;
  try { return JSON.parse(row.json) as Wrap; } catch { return null; }
}

export async function getWrapCount(): Promise<number> {
  const row = await db().prepare('SELECT COUNT(*) AS count FROM wraps').first<{ count: number }>();
  return Number(row?.count ?? 0);
}

export function canonicalProfileUrl(input: string) {
  const url = new URL(input);
  if (!['linkedin.com', 'www.linkedin.com', 'm.linkedin.com'].includes(url.hostname.toLowerCase())) throw new Error('Enter a public LinkedIn profile URL.');
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2 || parts[0].toLowerCase() !== 'in') throw new Error('Enter a LinkedIn member profile URL, not a post or company page.');
  const handle = parts[1].toLowerCase();
  if (!/^[a-z0-9%_-]+$/.test(handle)) throw new Error('That LinkedIn profile URL is not valid.');
  return { url: `https://www.linkedin.com/in/${handle}/`, profileKey: `linkedin:in:${handle}`, handle };
}

export async function findCached(profileKey: string) {
  const row = await db().prepare('SELECT slug, json FROM wraps WHERE profile_key = ?').bind(profileKey).first<{ slug: string; json: string }>();
  if (!row) return null;
  try { return { slug: row.slug, wrap: JSON.parse(row.json) as Wrap }; } catch { return null; }
}

export async function isSuppressed(profileKey: string) {
  return Boolean(await db().prepare("SELECT 1 FROM suppressions WHERE profile_key = ? AND status = 'approved'").bind(profileKey).first());
}

export async function acquireLease(profileKey: string, token: string, now: number, ttlMs = 120_000) {
  const result = await db().prepare(`INSERT INTO leases(profile_key, token, expires_at) VALUES(?, ?, ?)
    ON CONFLICT(profile_key) DO UPDATE SET token=excluded.token, expires_at=excluded.expires_at
    WHERE leases.expires_at < ?`).bind(profileKey, token, now + ttlMs, now).run();
  return result.meta.changes === 1;
}

export async function renewLease(profileKey: string, token: string, now: number, ttlMs = 120_000) {
  const result = await db().prepare('UPDATE leases SET expires_at = ? WHERE profile_key = ? AND token = ?')
    .bind(now + ttlMs, profileKey, token).run();
  return result.meta.changes === 1;
}

export async function releaseLease(profileKey: string, token: string) {
  await db().prepare('DELETE FROM leases WHERE profile_key = ? AND token = ?').bind(profileKey, token).run();
}

export async function reserveCredits(day: string, amount: number, budget: number) {
  const result = await db().prepare(`INSERT INTO spend(day, credits) SELECT ?, ? WHERE ? >= ?
    ON CONFLICT(day) DO UPDATE SET credits=spend.credits + excluded.credits
    WHERE spend.credits + excluded.credits <= ?`).bind(day, amount, budget, amount, budget, budget).run();
  return result.meta.changes === 1;
}

export async function settleCredits(day: string, reserved: number, actual: number) {
  const refund = Math.max(0, reserved - actual);
  if (refund) await db().prepare('UPDATE spend SET credits = MAX(0, credits - ?) WHERE day = ?').bind(refund, day).run();
}

export async function saveWrap(profileKey: string, token: string, wrap: Wrap) {
  const result = await db().prepare(`INSERT INTO wraps(slug, profile_key, json)
    SELECT ?, ?, ? WHERE EXISTS(SELECT 1 FROM leases WHERE profile_key = ? AND token = ?)
    AND NOT EXISTS(SELECT 1 FROM suppressions WHERE profile_key = ? AND status = 'approved')`)
    .bind(wrap.slug, profileKey, JSON.stringify(wrap), profileKey, token, profileKey).run();
  if (result.meta.changes !== 1) throw new Error('The profile lease expired or this profile has an approved removal request.');
}

export async function recordSuppression(profileKey: string, email: string) {
  const statements = [
    db().prepare(`INSERT INTO suppressions(profile_key, requested_email) VALUES(?, ?)
      ON CONFLICT(profile_key) DO UPDATE SET requested_email=excluded.requested_email,
      status=CASE WHEN suppressions.status='approved' THEN 'approved' ELSE 'pending_review' END,
      requested_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`).bind(profileKey, email),
  ];
  await db().batch(statements);
}
