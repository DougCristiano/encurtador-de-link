export type LinkStatus = "active" | "expired" | "inactive";

export type LinkSummary = {
  id: string;
  slug: string;
  destinationUrl: string;
  active: boolean;
  hasPassword: boolean;
  expiresAt: string | null;
  createdAt: string;
  clickCount: number;
  status: LinkStatus;
};

export type ClickPoint = {
  date: string;
  count: number;
};

export type ClickBreakdown = {
  label: string;
  count: number;
};

export type LinkAnalytics = {
  link: LinkSummary;
  totalClicks: number;
  clicksOverTime: ClickPoint[];
  byReferrer: ClickBreakdown[];
  byDevice: ClickBreakdown[];
};
