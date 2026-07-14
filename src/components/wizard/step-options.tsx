"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWizardStore } from "@/stores/use-wizard-store";

export function StepOptions() {
  const expiresAt = useWizardStore((state) => state.expiresAt);
  const setExpiresAt = useWizardStore((state) => state.setExpiresAt);
  const utmSource = useWizardStore((state) => state.utmSource);
  const setUtmSource = useWizardStore((state) => state.setUtmSource);
  const utmMedium = useWizardStore((state) => state.utmMedium);
  const setUtmMedium = useWizardStore((state) => state.setUtmMedium);
  const utmCampaign = useWizardStore((state) => state.utmCampaign);
  const setUtmCampaign = useWizardStore((state) => state.setUtmCampaign);
  const password = useWizardStore((state) => state.password);
  const setPassword = useWizardStore((state) => state.setPassword);
  const goNext = useWizardStore((state) => state.goNext);
  const goBack = useWizardStore((state) => state.goBack);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        goNext();
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="expiresAt">Data de expiração (opcional)</Label>
        <Input
          id="expiresAt"
          type="datetime-local"
          value={expiresAt}
          onChange={(event) => setExpiresAt(event.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="utmSource">UTM Source</Label>
          <Input
            id="utmSource"
            placeholder="newsletter"
            value={utmSource}
            onChange={(event) => setUtmSource(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="utmMedium">UTM Medium</Label>
          <Input
            id="utmMedium"
            placeholder="email"
            value={utmMedium}
            onChange={(event) => setUtmMedium(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="utmCampaign">UTM Campaign</Label>
          <Input
            id="utmCampaign"
            placeholder="lancamento"
            value={utmCampaign}
            onChange={(event) => setUtmCampaign(event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha de proteção (opcional)</Label>
        <Input
          id="password"
          type="password"
          placeholder="Mínimo de 4 caracteres"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <div className="flex justify-between">
        <Button type="button" variant="outline" onClick={goBack}>
          Voltar
        </Button>
        <Button type="submit">Próximo</Button>
      </div>
    </form>
  );
}
