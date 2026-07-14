"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCheckSlug } from "@/lib/queries/use-check-slug";
import { useWizardStore } from "@/stores/use-wizard-store";

export function StepSlug() {
  const slug = useWizardStore((state) => state.slug);
  const setSlug = useWizardStore((state) => state.setSlug);
  const goNext = useWizardStore((state) => state.goNext);
  const goBack = useWizardStore((state) => state.goBack);

  const { isChecking, isValidFormat, available } = useCheckSlug(slug);

  const canProceed = slug.length === 0 || (isValidFormat && available === true);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canProceed) goNext();
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="slug">Slug personalizado (opcional)</Label>
        <div className="relative">
          <Input
            id="slug"
            placeholder="meu-link"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            {slug.length > 0 && isChecking && (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            )}
            {slug.length > 0 &&
              !isChecking &&
              isValidFormat &&
              available === true && (
                <CheckCircle2 className="size-4 text-green-600" />
              )}
            {slug.length > 0 &&
              !isChecking &&
              (available === false || !isValidFormat) && (
                <XCircle className="size-4 text-destructive" />
              )}
          </div>
        </div>
        {slug.length > 0 && !isValidFormat && (
          <p className="text-sm text-destructive">
            Use apenas letras, números, - e _, entre 3 e 30 caracteres
          </p>
        )}
        {slug.length > 0 && isValidFormat && available === false && (
          <p className="text-sm text-destructive">Este slug já está em uso</p>
        )}
        <p className="text-sm text-muted-foreground">
          Deixe em branco para gerar um slug automaticamente
        </p>
      </div>
      <div className="flex justify-between">
        <Button type="button" variant="outline" onClick={goBack}>
          Voltar
        </Button>
        <Button type="submit" disabled={!canProceed}>
          Próximo
        </Button>
      </div>
    </form>
  );
}
