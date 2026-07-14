import Link from "next/link";

import { LinksTable } from "@/components/dashboard/links-table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { auth, signOut } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold">Meus links</h1>
          <Badge
            variant={session?.user?.plan === "pro" ? "default" : "secondary"}
          >
            {session?.user?.plan === "pro" ? "Pro" : "Free"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/novo" className={buttonVariants()}>
            Criar link
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <Button type="submit" variant="outline">
              Sair
            </Button>
          </form>
        </div>
      </header>

      <LinksTable />
    </div>
  );
}
