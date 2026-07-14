import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

// Limite de 20 requisições por IP a cada 10s no redirect — protege o
// Postgres de ataques de força bruta tentando descobrir slugs válidos.
export const redirectRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "10 s"),
  prefix: "ratelimit:redirect",
});

export function linkCacheKey(slug: string) {
  return `link:${slug}`;
}

// TTL curto o suficiente para refletir edições/desativações de link em
// poucos minutos, sem deixar de absorver a maior parte do tráfego de clique.
export const LINK_CACHE_TTL_SECONDS = 300;

export type CachedLink = {
  id: string;
  destinationUrl: string;
  active: boolean;
  expiresAt: string | null;
  hasPassword: boolean;
};
