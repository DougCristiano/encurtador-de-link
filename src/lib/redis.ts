import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

export const redirectRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "10 s"),
  prefix: "ratelimit:redirect",
});

export function linkCacheKey(slug: string) {
  return `link:${slug}`;
}

export const LINK_CACHE_TTL_SECONDS = 300;

export type CachedLink = {
  id: string;
  destinationUrl: string;
  active: boolean;
  expiresAt: string | null;
  hasPassword: boolean;
};
