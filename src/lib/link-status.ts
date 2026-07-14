import type { LinkStatus } from "@/types/link";

export function computeLinkStatus(
  active: boolean,
  expiresAt: Date | null,
): LinkStatus {
  if (!active) return "inactive";
  if (expiresAt && expiresAt < new Date()) return "expired";
  return "active";
}
