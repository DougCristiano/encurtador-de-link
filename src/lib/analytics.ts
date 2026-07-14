import { eq } from "drizzle-orm";

import { clicks, links } from "@/db/schema";
import { db } from "@/lib/db";
import { computeLinkStatus } from "@/lib/link-status";
import type { LinkAnalytics, LinkSummary } from "@/types/link";

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export async function getLinkAnalytics(
  linkId: string,
  userId: string,
): Promise<LinkAnalytics | null> {
  const link = await db.query.links.findFirst({
    where: eq(links.id, linkId),
  });

  if (!link || link.userId !== userId) return null;

  const linkClicks = await db
    .select()
    .from(clicks)
    .where(eq(clicks.linkId, linkId));

  const summary: LinkSummary = {
    id: link.id,
    slug: link.slug,
    destinationUrl: link.destinationUrl,
    active: link.active,
    hasPassword: Boolean(link.passwordHash),
    expiresAt: link.expiresAt?.toISOString() ?? null,
    createdAt: link.createdAt.toISOString(),
    clickCount: linkClicks.length,
    status: computeLinkStatus(link.active, link.expiresAt),
  };

  const clicksByDate = new Map<string, number>();
  const clicksByReferrer = new Map<string, number>();
  const clicksByDevice = new Map<string, number>();

  for (const click of linkClicks) {
    const date = click.timestamp.toISOString().slice(0, 10);
    clicksByDate.set(date, (clicksByDate.get(date) ?? 0) + 1);

    const referrerLabel = click.referrer
      ? safeHostname(click.referrer)
      : "Direto";
    clicksByReferrer.set(
      referrerLabel,
      (clicksByReferrer.get(referrerLabel) ?? 0) + 1,
    );

    clicksByDevice.set(
      click.device,
      (clicksByDevice.get(click.device) ?? 0) + 1,
    );
  }

  return {
    link: summary,
    totalClicks: linkClicks.length,
    clicksOverTime: Array.from(clicksByDate.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    byReferrer: Array.from(clicksByReferrer.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    byDevice: Array.from(clicksByDevice.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
  };
}
