import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BreakdownList } from "@/components/analytics/breakdown-list";
import { ClicksChart } from "@/components/analytics/clicks-chart";
import { QrCodeCard } from "@/components/analytics/qr-code-card";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Badge } from "@/components/ui/badge";
import { getLinkAnalytics } from "@/lib/analytics";
import { auth } from "@/lib/auth";

export default async function LinkAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) notFound();

  const analytics = await getLinkAnalytics(id, session.user.id);
  if (!analytics) notFound();

  const headersList = await headers();
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const shortUrl = `${protocol}://${host}/${analytics.link.slug}`;

  const isPro = session.user.plan === "pro";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <Link
        href="/dashboard"
        className="text-sm text-muted-foreground underline underline-offset-4"
      >
        ← Voltar
      </Link>

      <header className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{analytics.link.slug}</h1>
            <Badge>{analytics.link.status}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {analytics.link.destinationUrl}
          </p>
        </div>
        <CopyLinkButton url={shortUrl} />
      </header>

      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Total de cliques</p>
        <p className="text-3xl font-semibold">{analytics.totalClicks}</p>
      </div>

      {isPro ? (
        <>
          <div className="rounded-lg border p-4">
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">
              Cliques ao longo do tempo
            </h2>
            <ClicksChart data={analytics.clicksOverTime} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-4">
              <BreakdownList
                title="Por referrer"
                items={analytics.byReferrer}
              />
            </div>
            <div className="rounded-lg border p-4">
              <BreakdownList
                title="Por dispositivo"
                items={analytics.byDevice}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Analytics detalhado (gráfico de cliques, referrer e dispositivo) é
          exclusivo do plano Pro.
        </div>
      )}

      <QrCodeCard url={shortUrl} slug={analytics.link.slug} />
    </div>
  );
}
