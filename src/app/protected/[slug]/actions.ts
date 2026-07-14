"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { clicks, links } from "@/db/schema";
import { db } from "@/lib/db";
import { parseDevice } from "@/lib/device";
import { isSafeRedirectUrl } from "@/lib/url";

export type VerifyPasswordState = { error?: string };

// Server Action usada pelo formulário de senha em /protected/[slug].
// Repete as mesmas checagens de ativo/expirado/destino seguro do proxy.ts
// porque este fluxo não passa pelo cache do Redis — é um caminho à parte,
// então precisa validar tudo de novo direto no Postgres.
export async function verifyLinkPassword(
  _prevState: VerifyPasswordState | undefined,
  formData: FormData,
): Promise<VerifyPasswordState> {
  const slug = formData.get("slug")?.toString() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  const link = await db.query.links.findFirst({
    where: eq(links.slug, slug),
  });

  if (!link?.passwordHash) {
    return { error: "Link inválido" };
  }

  if (!link.active || (link.expiresAt && link.expiresAt < new Date())) {
    return { error: "Este link não está mais ativo" };
  }

  const isValid = await bcrypt.compare(password, link.passwordHash);
  if (!isValid) {
    return { error: "Senha incorreta" };
  }

  if (!isSafeRedirectUrl(link.destinationUrl)) {
    return { error: "Destino inválido" };
  }

  const headersList = await headers();
  await db.insert(clicks).values({
    linkId: link.id,
    referrer: headersList.get("referer"),
    device: parseDevice(headersList.get("user-agent")),
    country: headersList.get("x-vercel-ip-country"),
  });

  redirect(link.destinationUrl);
}
