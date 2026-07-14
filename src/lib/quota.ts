import { and, count, eq } from "drizzle-orm";

import { links } from "@/db/schema";
import { db } from "@/lib/db";

export const FREE_PLAN_ACTIVE_LINK_LIMIT = 5;

export async function getActiveLinkCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(links)
    .where(and(eq(links.userId, userId), eq(links.active, true)));

  return row?.value ?? 0;
}

export async function canCreateLink(
  userId: string,
  plan: "free" | "pro",
): Promise<boolean> {
  if (plan === "pro") return true;

  const activeCount = await getActiveLinkCount(userId);
  return activeCount < FREE_PLAN_ACTIVE_LINK_LIMIT;
}
