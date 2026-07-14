"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWizardStore } from "@/stores/use-wizard-store";

const schema = z.object({
  destinationUrl: z
    .string()
    .trim()
    .url("URL inválida")
    .refine(
      (value) => value.startsWith("http://") || value.startsWith("https://"),
      "A URL precisa começar com http:// ou https://",
    ),
});

export function StepDestination() {
  const destinationUrl = useWizardStore((state) => state.destinationUrl);
  const setDestinationUrl = useWizardStore((state) => state.setDestinationUrl);
  const goNext = useWizardStore((state) => state.goNext);

  const form = useForm<z.infer<typeof schema>>({
    defaultValues: { destinationUrl },
  });

  function onSubmit(data: z.infer<typeof schema>) {
    const result = schema.safeParse(data);
    if (!result.success) {
      form.setError("destinationUrl", {
        message: result.error.issues[0]?.message,
      });
      return;
    }
    setDestinationUrl(result.data.destinationUrl);
    goNext();
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="destinationUrl">URL de destino</Label>
        <Input
          id="destinationUrl"
          placeholder="https://exemplo.com/pagina"
          autoFocus
          {...form.register("destinationUrl")}
        />
        {form.formState.errors.destinationUrl && (
          <p className="text-sm text-destructive">
            {form.formState.errors.destinationUrl.message}
          </p>
        )}
      </div>
      <Button type="submit" className="self-end">
        Próximo
      </Button>
    </form>
  );
}
