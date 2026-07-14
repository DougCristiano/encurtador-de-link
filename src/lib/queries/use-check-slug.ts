"use client";

import { useQuery } from "@tanstack/react-query";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { slugSchema } from "@/lib/schemas/link";

async function checkSlugAvailability(slug: string): Promise<boolean> {
  const res = await fetch(
    `/api/links/check-slug?slug=${encodeURIComponent(slug)}`,
  );
  if (!res.ok) throw new Error("Falha ao verificar slug");
  const data = await res.json();
  return data.available as boolean;
}

export function useCheckSlug(slug: string) {
  const debouncedSlug = useDebouncedValue(slug, 400);
  const isValidFormat = slugSchema.safeParse(debouncedSlug).success;

  const query = useQuery({
    queryKey: ["check-slug", debouncedSlug],
    queryFn: () => checkSlugAvailability(debouncedSlug),
    enabled: isValidFormat,
  });

  return {
    isChecking: slug !== debouncedSlug || (isValidFormat && query.isFetching),
    isValidFormat,
    available: isValidFormat ? query.data : undefined,
  };
}
