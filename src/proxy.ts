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

// Resolve o link pelo cache Redis primeiro; só cai no Postgres em cache miss
// (e popula o cache na volta) — é o que evita bater no banco a cada clique.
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

// Grava o clique de forma assíncrona (chamada via event.waitUntil), então
// nunca deve lançar erro para não derrubar o redirect que já foi enviado.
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

// Sucessor do antigo middleware.ts no Next.js 16 (mesmo contrato de API,
// mas roda em runtime Node.js, não mais edge). É aqui que o "/slug" é
// resolvido antes de chegar em qualquer rota da aplicação.
export default async function proxy(
  request: NextRequest,
  event: NextFetchEvent,
): Promise<NextResponse> {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  if (segments.length !== 1) {
    return NextResponse.next();
  }
  const [slug] = segments;

  // Rate limit por IP evita que alguém sature o Postgres/Redis testando slugs.
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { success } = await redirectRatelimit.limit(ip);
  if (!success) {
    return new NextResponse("Too many requests", { status: 429 });
  }

  const link = await resolveLink(slug);
  if (!link) {
    // Deixa o Next.js seguir o roteamento normal (resulta em 404 da própria app).
    return NextResponse.next();
  }

  const isExpired =
    link.expiresAt !== null && new Date(link.expiresAt) < new Date();
  if (!link.active || isExpired) {
    return new NextResponse("This link is no longer active", { status: 410 });
  }

  // Revalida a URL de destino no momento do redirect (não só na criação) para
  // barrar o caso de um destino malicioso ter sido injetado depois via cache.
  if (!isSafeRedirectUrl(link.destinationUrl)) {
    return new NextResponse("Invalid destination", { status: 422 });
  }

  if (link.hasPassword) {
    return NextResponse.redirect(new URL(`/protected/${slug}`, request.url));
  }

  // waitUntil mantém a função viva o suficiente para gravar o clique sem
  // atrasar a resposta do redirect que já foi enviada ao usuário.
  event.waitUntil(recordClick(link.id, request).catch(() => {}));

  return NextResponse.redirect(link.destinationUrl);
}
