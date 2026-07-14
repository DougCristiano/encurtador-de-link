import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { links } from "@/db/schema";
import { db } from "@/lib/db";

import { PasswordForm } from "./password-form";

export default async function ProtectedLinkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const link = await db.query.links.findFirst({
    where: eq(links.slug, slug),
  });

  if (!link?.passwordHash) notFound();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <PasswordForm slug={slug} />
    </div>
  );
}
