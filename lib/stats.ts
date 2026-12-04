import type { WrapPost, WrapProfile, WrapStats } from './types';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const dateOf = (p: WrapPost) => new Date(p.date);
const monday = (date: Date) => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
};
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export function computeStats(profile: WrapProfile, posts: WrapPost[]): WrapStats {
  void profile;
  const countsByMonth = Array(12).fill(0) as number[];
  const countsByDay = Array(7).fill(0) as number[];
  const weeks = new Map<string, number>();
  let totalReactions = 0;
  let totalComments = 0;
  let topPost: WrapPost | null = null;
  for (const post of posts) {
    const d = dateOf(post);
    if (!Number.isFinite(d.getTime())) continue;
    if (d.getUTCFullYear() !== 2026) continue;
    countsByMonth[d.getUTCMonth()]++;
    countsByDay[(d.getUTCDay() + 6) % 7]++;
    const weekStart = monday(d);
    const weekKey = isoDay(weekStart);
    weeks.set(weekKey, (weeks.get(weekKey) ?? 0) + 1);
    totalReactions += Math.max(0, Number(post.reactions) || 0);
    totalComments += Math.max(0, Number(post.comments) || 0);
    const score = post.reactions + post.comments;
    const topScore = topPost ? topPost.reactions + topPost.comments : -1;
    if (!topPost || score > topScore || (score === topScore && post.date < topPost.date)) topPost = post;
  }
  const postCount = countsByMonth.reduce((a, b) => a + b, 0);
  const months = countsByMonth.map((count, i) => ({ month: MONTHS[i], count }));
  const weekdays = countsByDay.map((count, i) => ({ day: DAYS[i], count }));
  // Stable tie-breaking: earliest month/day wins.
  const bestMonthIndex = countsByMonth.every((n) => n === 0) ? -1 : countsByMonth.findIndex((n) => n === Math.max(...countsByMonth));
  const bestDayIndex = countsByDay.every((n) => n === 0) ? -1 : countsByDay.findIndex((n) => n === Math.max(...countsByDay));
  const bestMonth = { month: bestMonthIndex < 0 ? '' : MONTHS[bestMonthIndex], count: bestMonthIndex < 0 ? 0 : countsByMonth[bestMonthIndex], days: bestMonthIndex < 0 ? 0 : new Date(Date.UTC(2026, bestMonthIndex + 1, 0)).getUTCDate() };
  const bestDay = { day: bestDayIndex < 0 ? '' : DAYS[bestDayIndex], count: bestDayIndex < 0 ? 0 : countsByDay[bestDayIndex] };

  const orderedWeeks = [...weeks.keys()].sort();
  let longest: { weeks: number; start: string; end: string } | null = null;
  let runStart = 0;
  for (let i = 0; i <= orderedWeeks.length; i++) {
    const contiguous = i > 0 && i < orderedWeeks.length && Date.parse(orderedWeeks[i] + 'T00:00:00Z') - Date.parse(orderedWeeks[i - 1] + 'T00:00:00Z') === 7 * 86400000;
    if (i > 0 && !contiguous) {
      const size = i - runStart;
      if (size > 1 && (!longest || size > longest.weeks)) {
        const start = new Date(orderedWeeks[runStart] + 'T00:00:00Z');
        const end = new Date(orderedWeeks[i - 1] + 'T00:00:00Z');
        end.setUTCDate(end.getUTCDate() + 6);
        longest = { weeks: size, start: isoDay(start), end: isoDay(end) };
      }
      runStart = i;
    }
  }
  return { postCount, totalReactions, totalComments, perWeek: Math.round((postCount / 52) * 10) / 10, topPost, months, weekdays, bestMonth, bestDay, longestStreak: longest };
}
