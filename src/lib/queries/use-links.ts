"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { CreateLinkInput } from "@/lib/schemas/link";
import type { LinkSummary } from "@/types/link";

const LINKS_QUERY_KEY = ["links"] as const;

async function fetchLinks(): Promise<LinkSummary[]> {
  const res = await fetch("/api/links");
  if (!res.ok) throw new Error("Falha ao carregar links");
  return res.json();
}

async function createLink(input: CreateLinkInput): Promise<LinkSummary> {
  const res = await fetch("/api/links", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? "Falha ao criar link");
  }
  return res.json();
}

export function useLinks() {
  return useQuery({
    queryKey: LINKS_QUERY_KEY,
    queryFn: fetchLinks,
  });
}

export function useCreateLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createLink,
    // Insere o link otimisticamente na lista antes da resposta do servidor
    // (o slug real só é conhecido depois, daí o placeholder "gerando...");
    // se der erro, o rollback em onError restaura o estado anterior.
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: LINKS_QUERY_KEY });
      const previous = queryClient.getQueryData<LinkSummary[]>(LINKS_QUERY_KEY);

      const optimisticLink: LinkSummary = {
        id: `optimistic-${Date.now()}`,
        slug: input.slug || "gerando...",
        destinationUrl: input.destinationUrl,
        active: true,
        hasPassword: Boolean(input.password),
        expiresAt: input.expiresAt || null,
        createdAt: new Date().toISOString(),
        clickCount: 0,
        status: "active",
      };

      queryClient.setQueryData<LinkSummary[]>(LINKS_QUERY_KEY, (old) => [
        optimisticLink,
        ...(old ?? []),
      ]);

      return { previous, optimisticId: optimisticLink.id };
    },
    onError: (err, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LINKS_QUERY_KEY, context.previous);
      }
      toast.error(err instanceof Error ? err.message : "Falha ao criar link");
    },
    onSuccess: () => {
      toast.success("Link criado com sucesso");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: LINKS_QUERY_KEY });
    },
  });
}
