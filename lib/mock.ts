import type { Wrap } from "./types";

export const mockWrap: Wrap = {
  slug: "demo",
  profile: {
    name: "Farirai Masocha",
    firstName: "Farirai",
    headline: "Building useful things for people",
    profileUrl: "https://www.linkedin.com/in/fariraimasocha",
    profilePicture: "",
    followers: 1842,
    handle: "fariraimasocha",
    urn: "demo",
  },
  stats: {
    postCount: 42,
    totalReactions: 2864,
    totalComments: 391,
    perWeek: 0.8,
    topPost: {
      text: "The best work rarely starts with a perfect plan. It starts with a small thing you can put in front of someone, learn from, and make better. This year reminded me to keep shipping, stay curious, and build in public.",
      reactions: 428,
      comments: 67,
      date: "2026-08-19",
    },
    months: [
      { month: "January", count: 2 }, { month: "February", count: 3 },
      { month: "March", count: 4 }, { month: "April", count: 2 },
      { month: "May", count: 5 }, { month: "June", count: 3 },
      { month: "July", count: 4 }, { month: "August", count: 8 },
      { month: "September", count: 5 }, { month: "October", count: 2 },
      { month: "November", count: 3 }, { month: "December", count: 1 },
    ],
    weekdays: [
      { day: "Monday", count: 8 }, { day: "Tuesday", count: 10 },
      { day: "Wednesday", count: 7 }, { day: "Thursday", count: 9 },
      { day: "Friday", count: 5 }, { day: "Saturday", count: 2 },
      { day: "Sunday", count: 1 },
    ],
    bestMonth: { month: "August", count: 8, days: 18 },
    bestDay: { day: "Tuesday", count: 10 },
    longestStreak: { weeks: 6, start: "2026-07-20", end: "2026-08-30" },
  },
  archetype: {
    archetype: "The Thoughtful Builder",
    why: "You turn what you learn into something other people can use.",
  },
};

export const emptyMockWrap: Wrap = {
  ...mockWrap,
  slug: "demo-empty",
  stats: {
    ...mockWrap.stats,
    postCount: 0,
    totalReactions: 0,
    totalComments: 0,
    perWeek: 0,
    topPost: null,
    months: mockWrap.stats.months.map(({ month }) => ({ month, count: 0 })),
    weekdays: mockWrap.stats.weekdays.map(({ day }) => ({ day, count: 0 })),
    bestMonth: { month: "—", count: 0, days: 0 },
    bestDay: { day: "—", count: 0 },
    longestStreak: null,
  },
  archetype: {
    archetype: "The Quiet Observer",
    why: "You took it all in. Next year, the feed is yours.",
  },
};
