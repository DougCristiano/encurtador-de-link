# Encurtador de Links

Micro-SaaS de encurtamento de links com analytics por link, QR code e quotas simuladas por plano (Free/Pro). Primeiro projeto do portfólio com autenticação e banco de dados reais.

## Stack

- **Next.js 16** (App Router, Turbopack)
- **Auth.js** (NextAuth) com provider GitHub OAuth — sessão JWT, cookie `httpOnly`
- **Drizzle ORM** + **Neon** (Postgres serverless)
- **Upstash Redis** — cache do redirect + rate limiting
- **Zustand** (estado do wizard) + **TanStack Query** (mutations otimistas)
- **Framer Motion** (transições do wizard)
- **Recharts** (gráfico de cliques) + **qrcode.react** (QR code)
- **Biome** (lint + format)
- **pnpm** + **mise** (toolchain pinado)

## Autenticação

Login via GitHub OAuth. A sessão usa estratégia JWT (sem adapter de banco): no callback `jwt`, o perfil do GitHub é sincronizado com a tabela `users` (upsert por `githubId`), e o id interno + plano do usuário são embutidos no token. Rotas do dashboard (`(dashboard)`) são protegidas em `layout.tsx`, que redireciona para `/login` se não houver sessão.

## Redirect: por que Proxy (não Middleware) + cache Redis

O núcleo técnico do projeto é a rota `/[slug]`: em vez de uma page normal, o redirect é resolvido em `src/proxy.ts`, que roda antes do roteamento do Next.js para qualquer request.

O Next.js 16 **deprecou o arquivo `middleware.ts`** em favor de uma nova convenção, `proxy.ts` (mesma API — `NextRequest`/`NextResponse`/`NextFetchEvent.waitUntil`, mesmo `config.matcher`). Optamos por já migrar para `proxy.ts`: um portfólio deve refletir as convenções atuais do framework, e o warning de depreciação no build passaria a impressão de código desatualizado. A ressalva é que o Proxy roda por padrão em **runtime Node.js** (o Middleware antigo rodava em edge por padrão, e essa opção nem está mais disponível para customizar em arquivos `proxy.ts`) — então a história de performance aqui não é "edge computing", e sim o cache.

Fluxo de `src/proxy.ts`:

1. Extrai o slug do path (só atua em paths de 1 segmento — outros seguem para o roteamento normal do Next).
2. Aplica **rate limiting** por IP via Upstash (`Ratelimit.slidingWindow`), retornando `429` se excedido.
3. Resolve o link: primeiro tenta o **cache no Redis** (`link:<slug>`, TTL de 5 min); em cache miss, consulta o Postgres via Drizzle e popula o cache. Isso evita bater no banco a cada clique.
4. Valida expiração/status ativo (`410` se inválido) e protocolo do destino (`422` se não for `http(s)://` — proteção contra open redirect).
5. Se o link tem senha, redireciona para `/protected/[slug]` (interstitial que verifica a senha via Server Action e só então redireciona ao destino real).
6. Caso contrário, registra o clique **de forma assíncrona** via `event.waitUntil` (referrer, dispositivo via `User-Agent`, país) — não bloqueia a resposta do redirect — e retorna o `307`.

## Condição de corrida em slugs

A unicidade de slug é garantida por **constraint única no Postgres**, não só validação no client. Na criação (`POST /api/links`), o insert usa `onConflictDoNothing()`: se o slug foi tomado por outra requisição concorrente entre o check de disponibilidade e o insert, a constraint do banco rejeita silenciosamente e a API responde `409`. Para slugs gerados automaticamente, a API tenta até 5 slugs aleatórios antes de desistir.

## Quotas

Plano Free: até 5 links ativos, analytics só com contador total de cliques. Plano Pro (simulado): ilimitado, com gráfico de cliques ao longo do tempo e breakdown por referrer/dispositivo. Verificação de quota em `src/lib/quota.ts`, aplicada na criação do link.

## Rodando localmente

```bash
mise install       # instala node/pnpm nas versões pinadas
pnpm install
cp .env.example .env   # preencher DATABASE_URL, AUTH_GITHUB_ID/SECRET, AUTH_SECRET, UPSTASH_*
pnpm db:push        # cria as tabelas no Neon
pnpm dev
```

Scripts úteis: `pnpm lint` (Biome), `pnpm build`, `pnpm db:studio` (Drizzle Studio).

## Custo

100% serverless, sem cartão de crédito em nenhuma etapa: Vercel (frontend + Proxy), Neon free tier (Postgres), Upstash free tier (Redis), GitHub OAuth App (auth).
