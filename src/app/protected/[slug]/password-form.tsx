"use client";

import { useActionState } from "react";

import { verifyLinkPassword } from "@/app/protected/[slug]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordForm({ slug }: { slug: string }) {
  const [state, formAction, isPending] = useActionState(
    verifyLinkPassword,
    undefined,
  );

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Este link é protegido por senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoFocus
          required
        />
        {state?.error && (
          <p className="text-sm text-destructive">{state.error}</p>
        )}
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Verificando..." : "Acessar"}
      </Button>
    </form>
  );
}
