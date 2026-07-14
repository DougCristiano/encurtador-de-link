import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="text-2xl font-semibold">Entrar</h1>
      <form
        action={async () => {
          "use server";
          const { callbackUrl } = await searchParams;
          await signIn("github", { redirectTo: callbackUrl ?? "/dashboard" });
        }}
      >
        <Button type="submit">Entrar com GitHub</Button>
      </form>
    </div>
  );
}
