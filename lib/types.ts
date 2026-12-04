export type WrapProfile = {
  name: string;
  firstName: string;
  headline?: string;
  profileUrl: string;
  profilePicture?: string;
  followers?: number;
  handle?: string;
  urn: string;
};

export type WrapPost = {
  text: string;
  reactions: number;
  comments: number;
  /** ISO 8601 UTC timestamp. */
  date: string;
};

export type WrapStats = {
  postCount: number;
  totalReactions: number;
  totalComments: number;
  perWeek: number;
  topPost: WrapPost | null;
  months: { month: string; count: number }[];
  weekdays: { day: string; count: number }[];
  bestMonth: { month: string; count: number; days: number };
  bestDay: { day: string; count: number };
  longestStreak: { weeks: number; start: string; end: string } | null;
};

export type Wrap = {
  slug: string;
  generatedAt: string;
  profile: WrapProfile;
  stats: WrapStats;
  archetype: { archetype: string; why: string };
};
