import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { links } from "@/db/schema";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugSchema } from "@/lib/schemas/link";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") ?? "";

  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Slug inválido" },
      { status: 422 },
    );
  }

  const existing = await db.query.links.findFirst({
    where: eq(links.slug, parsed.data),
  });

  return NextResponse.json({ available: !existing });
}
