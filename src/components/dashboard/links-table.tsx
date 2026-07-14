"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { CopyLinkButton } from "@/components/copy-link-button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLinks } from "@/lib/queries/use-links";
import type { LinkStatus } from "@/types/link";

const STATUS_LABEL: Record<LinkStatus, string> = {
  active: "Ativo",
  expired: "Expirado",
  inactive: "Inativo",
};

const STATUS_VARIANT: Record<
  LinkStatus,
  "default" | "secondary" | "destructive"
> = {
  active: "default",
  expired: "secondary",
  inactive: "destructive",
};

export function LinksTable() {
  const { data: links, isLoading, isError } = useLinks();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LinkStatus | "all">("all");

  const filtered = useMemo(() => {
    if (!links) return [];
    return links.filter((link) => {
      const matchesSearch =
        search.length === 0 ||
        link.slug.toLowerCase().includes(search.toLowerCase()) ||
        link.destinationUrl.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || link.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [links, search, statusFilter]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-sm text-destructive">
        Não foi possível carregar seus links.
      </p>
    );
  }

  if (!links || links.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
        <p className="text-muted-foreground">
          Você ainda não criou nenhum link.
        </p>
        <Link
          href="/dashboard/novo"
          className="text-sm font-medium underline underline-offset-4"
        >
          Criar o primeiro link
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Input
          placeholder="Buscar por slug ou destino..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <select
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as LinkStatus | "all")
          }
        >
          <option value="all">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="expired">Expirado</option>
          <option value="inactive">Inativo</option>
        </select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Slug</TableHead>
            <TableHead>Destino</TableHead>
            <TableHead>Cliques</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Criado em</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((link) => {
            const isOptimistic = link.id.startsWith("optimistic-");
            const shortUrl =
              typeof window !== "undefined"
                ? `${window.location.origin}/${link.slug}`
                : `/${link.slug}`;

            return (
              <TableRow
                key={link.id}
                className={isOptimistic ? "opacity-60" : undefined}
              >
                <TableCell className="font-medium">
                  {isOptimistic ? (
                    <span>{link.slug} (criando...)</span>
                  ) : (
                    <Link
                      href={`/links/${link.id}/analytics`}
                      className="underline underline-offset-4"
                    >
                      {link.slug}
                    </Link>
                  )}
                </TableCell>
                <TableCell className="max-w-xs truncate">
                  {link.destinationUrl}
                </TableCell>
                <TableCell>{link.clickCount}</TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[link.status]}>
                    {STATUS_LABEL[link.status]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {new Date(link.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {!isOptimistic && <CopyLinkButton url={shortUrl} />}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
