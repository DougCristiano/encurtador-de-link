import { eq } from "drizzle-orm";
import {
  type NextFetchEvent,
  type NextRequest,
  NextResponse,
} from "next/server";

import { clicks, links } from "@/db/schema";
import { db } from "@/lib/db";
import { parseDevice } from "@/lib/device";
import {
  type CachedLink,
  LINK_CACHE_TTL_SECONDS,
  linkCacheKey,
  redirectRatelimit,
  redis,
} from "@/lib/redis";
import { isSafeRedirectUrl } from "@/lib/url";

export const config = {
  matcher: [
    "/((?!api|_next|dashboard|links|login|protected|favicon.ico|.*\\..*).*)",
  ],
};

async function resolveLink(slug: string): Promise<CachedLink | null> {
  const cacheKey = linkCacheKey(slug);
  const cached = await redis.get<CachedLink>(cacheKey);
  if (cached) return cached;

  const link = await db.query.links.findFirst({
    where: eq(links.slug, slug),
  });
  if (!link) return null;

  const resolved: CachedLink = {
    id: link.id,
    destinationUrl: link.destinationUrl,
    active: link.active,
    expiresAt: link.expiresAt?.toISOString() ?? null,
    hasPassword: Boolean(link.passwordHash),
  };

  await redis.set(cacheKey, resolved, { ex: LINK_CACHE_TTL_SECONDS });

  return resolved;
}

async function recordClick(
  linkId: string,
  request: NextRequest,
): Promise<void> {
  await db.insert(clicks).values({
    linkId,
    referrer: request.headers.get("referer"),
    device: parseDevice(request.headers.get("user-agent")),
    country: request.headers.get("x-vercel-ip-country"),
  });
}

export default async function proxy(
  request: NextRequest,
  event: NextFetchEvent,
): Promise<NextResponse> {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  if (segments.length !== 1) {
    return NextResponse.next();
  }
  const [slug] = segments;

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { success } = await redirectRatelimit.limit(ip);
  if (!success) {
    return new NextResponse("Too many requests", { status: 429 });
  }

  const link = await resolveLink(slug);
  if (!link) {
    return NextResponse.next();
  }

  const isExpired =
    link.expiresAt !== null && new Date(link.expiresAt) < new Date();
  if (!link.active || isExpired) {
    return new NextResponse("This link is no longer active", { status: 410 });
  }

  if (!isSafeRedirectUrl(link.destinationUrl)) {
    return new NextResponse("Invalid destination", { status: 422 });
  }

  if (link.hasPassword) {
    return NextResponse.redirect(new URL(`/protected/${slug}`, request.url));
  }

  event.waitUntil(recordClick(link.id, request).catch(() => {}));

  return NextResponse.redirect(link.destinationUrl);
}
