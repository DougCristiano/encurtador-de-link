import { eq } from "drizzle-orm";
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

import { users } from "@/db/schema";
import { db } from "@/lib/db";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      plan: "free" | "pro";
    } & NonNullable<import("next-auth").DefaultSession["user"]>;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    // "profile" só vem preenchido na troca inicial do OAuth (login novo).
    // Em chamadas seguintes o token é reaproveitado sem passar por aqui —
    // por isso um token emitido antes desta lógica existir fica sem
    // userId/plan, e a correção é sempre deslogar e logar de novo.
    async jwt({ token, profile }) {
      if (profile) {
        const githubId = String(profile.id);
        const email =
          typeof profile.email === "string"
            ? profile.email
            : `${githubId}@users.noreply.github.com`;

        const [existing] = await db
          .select()
          .from(users)
          .where(eq(users.githubId, githubId));

        // Cria o usuário na primeira vez que ele loga via GitHub (upsert
        // implícito): não existe passo de "cadastro" separado no fluxo.
        const user =
          existing ??
          (
            await db
              .insert(users)
              .values({
                githubId,
                email,
                name: typeof profile.name === "string" ? profile.name : null,
                image:
                  typeof profile.avatar_url === "string"
                    ? profile.avatar_url
                    : null,
              })
              .returning()
          )[0];

        token.userId = user.id;
        token.plan = user.plan;
      }

      return token;
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string;
        session.user.plan = token.plan as "free" | "pro";
      }
      return session;
    },
  },
});
