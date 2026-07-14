import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";

import { clicks, links } from "@/db/schema";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { computeLinkStatus } from "@/lib/link-status";
import { canCreateLink } from "@/lib/quota";
import { createLinkSchema } from "@/lib/schemas/link";
import { generateSlug } from "@/lib/slug";
import type { LinkSummary } from "@/types/link";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const userLinks = await db.query.links.findMany({
    where: eq(links.userId, session.user.id),
    orderBy: (link, { desc }) => [desc(link.createdAt)],
  });

  const linkIds = userLinks.map((link) => link.id);
  const clickRows = linkIds.length
    ? await db
        .select({ linkId: clicks.linkId })
        .from(clicks)
        .where(inArray(clicks.linkId, linkIds))
    : [];

  const clickCounts = new Map<string, number>();
  for (const row of clickRows) {
    clickCounts.set(row.linkId, (clickCounts.get(row.linkId) ?? 0) + 1);
  }

  const summaries: LinkSummary[] = userLinks.map((link) => ({
    id: link.id,
    slug: link.slug,
    destinationUrl: link.destinationUrl,
    active: link.active,
    hasPassword: Boolean(link.passwordHash),
    expiresAt: link.expiresAt?.toISOString() ?? null,
    createdAt: link.createdAt.toISOString(),
    clickCount: clickCounts.get(link.id) ?? 0,
    status: computeLinkStatus(link.active, link.expiresAt),
  }));

  return NextResponse.json(summaries);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos" },
      { status: 422 },
    );
  }

  const allowed = await canCreateLink(session.user.id, session.user.plan);
  if (!allowed) {
    return NextResponse.json(
      {
        error:
          "Você atingiu o limite de links ativos do plano Free. Faça upgrade para o Pro para criar mais.",
      },
      { status: 403 },
    );
  }

  const {
    destinationUrl,
    slug,
    expiresAt,
    utmSource,
    utmMedium,
    utmCampaign,
    password,
  } = parsed.data;

  const finalDestinationUrl = appendUtmParams(destinationUrl, {
    utmSource,
    utmMedium,
    utmCampaign,
  });

  const passwordHash = password ? await bcrypt.hash(password, 10) : null;

  // Sem slug informado, gera até 5 candidatos aleatórios e confia na
  // constraint UNIQUE do banco (onConflictDoNothing) para resolver colisão,
  // em vez de checar disponibilidade antes — mais barato e sem race condition.
  const attemptSlugs = slug ? [slug] : Array.from({ length: 5 }, generateSlug);

  for (const candidateSlug of attemptSlugs) {
    const [created] = await db
      .insert(links)
      .values({
        userId: session.user.id,
        slug: candidateSlug,
        destinationUrl: finalDestinationUrl,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        passwordHash,
      })
      .onConflictDoNothing()
      .returning();

    if (created) {
      const summary: LinkSummary = {
        id: created.id,
        slug: created.slug,
        destinationUrl: created.destinationUrl,
        active: created.active,
        hasPassword: Boolean(created.passwordHash),
        expiresAt: created.expiresAt?.toISOString() ?? null,
        createdAt: created.createdAt.toISOString(),
        clickCount: 0,
        status: computeLinkStatus(created.active, created.expiresAt),
      };
      return NextResponse.json(summary, { status: 201 });
    }

    if (slug) {
      return NextResponse.json(
        { error: "Este slug já está em uso" },
        { status: 409 },
      );
    }
  }

  return NextResponse.json(
    { error: "Não foi possível gerar um slug único, tente novamente" },
    { status: 500 },
  );
}

function appendUtmParams(
  destinationUrl: string,
  utm: { utmSource?: string; utmMedium?: string; utmCampaign?: string },
): string {
  const url = new URL(destinationUrl);
  if (utm.utmSource) url.searchParams.set("utm_source", utm.utmSource);
  if (utm.utmMedium) url.searchParams.set("utm_medium", utm.utmMedium);
  if (utm.utmCampaign) url.searchParams.set("utm_campaign", utm.utmCampaign);
  return url.toString();
}
