"use client";

import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

import { Button } from "@/components/ui/button";
import { useCreateLink } from "@/lib/queries/use-links";
import { useWizardStore } from "@/stores/use-wizard-store";

export function StepReview() {
  const router = useRouter();
  const state = useWizardStore((state) => state);
  const goBack = useWizardStore((state) => state.goBack);
  const reset = useWizardStore((state) => state.reset);
  const createLink = useCreateLink();

  const previewUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${state.slug || "..."}`
      : `/${state.slug || "..."}`;

  function handleConfirm() {
    createLink.mutate(
      {
        destinationUrl: state.destinationUrl,
        slug: state.slug || undefined,
        expiresAt: state.expiresAt
          ? new Date(state.expiresAt).toISOString()
          : undefined,
        utmSource: state.utmSource || undefined,
        utmMedium: state.utmMedium || undefined,
        utmCampaign: state.utmCampaign || undefined,
        password: state.password || undefined,
      },
      {
        onSuccess: () => {
          reset();
          router.push("/dashboard");
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Destino</p>
        <p className="break-all text-sm">{state.destinationUrl}</p>
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Link final</p>
        <p className="break-all font-medium">{previewUrl}</p>
      </div>

      {state.expiresAt && (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Expira em</p>
          <p className="text-sm">
            {new Date(state.expiresAt).toLocaleString()}
          </p>
        </div>
      )}

      {state.password && (
        <p className="text-sm text-muted-foreground">Protegido por senha</p>
      )}

      <div className="flex justify-center rounded-lg border p-4">
        <QRCodeSVG value={previewUrl} size={160} />
      </div>

      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={goBack}
          disabled={createLink.isPending}
        >
          Voltar
        </Button>
        <Button onClick={handleConfirm} disabled={createLink.isPending}>
          {createLink.isPending ? "Criando..." : "Confirmar e criar link"}
        </Button>
      </div>
    </div>
  );
}
