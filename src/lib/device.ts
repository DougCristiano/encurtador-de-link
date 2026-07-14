import { UAParser } from "ua-parser-js";

import type { clicks } from "@/db/schema";

type Device = (typeof clicks.$inferInsert)["device"];

export function parseDevice(userAgent: string | null): Device {
  if (!userAgent) return "unknown";

  const { device } = UAParser(userAgent);

  if (device.type === "mobile") return "mobile";
  if (device.type === "tablet") return "tablet";
  // ua-parser-js deixa "type" indefinido para desktop (não tem um valor
  // explícito "desktop"), então a ausência de tipo é o próprio sinal.
  if (!device.type) return "desktop";

  return "unknown";
}
