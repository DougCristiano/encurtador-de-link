# Encurtador de Links

Micro-SaaS de encurtamento de links com wizard de criação, analytics por link, QR code e quotas simuladas por plano (Free/Pro). Primeiro projeto do portfólio com autenticação e banco de dados reais — os anteriores simulavam ambos.

## Stack

- **Next.js 16** (App Router, Turbopack, `src/`)
- **Auth.js** (NextAuth) com provider GitHub OAuth — sessão JWT, cookie `httpOnly`
- **Drizzle ORM** + **Neon** (Postgres serverless) — escolhido em vez de Prisma pelo encaixe com acesso serverless/HTTP
- **Upstash Redis** — cache do redirect + rate limiting
- **Zustand** (estado do wizard) + **TanStack Query** (mutations otimistas)
- **Framer Motion** (transições entre passos do wizard)
- **Recharts** (gráfico de cliques) + **qrcode.react** (geração de QR code)
- **react-hook-form** + **zod** (validação de formulários — ver seção "Limitações conhecidas")
- **Biome** (lint + format, substitui ESLint)
- **pnpm** + **mise** (toolchain pinado: Node 22.14.0, pnpm 11.10.0)

## Funcionalidades

- Login via GitHub OAuth
- Wizard de criação de link em 4 passos (destino → slug → opções → revisão), com slug customizado ou gerado automaticamente, data de expiração, proteção por senha e UTM params
- Dashboard com listagem, busca e filtro de status (ativo/expirado/inativo)
- Página de analytics por link: total de cliques, gráfico ao longo do tempo, breakdown por referrer e dispositivo, download de QR code (gráfico e breakdown são exclusivos do plano Pro — Free vê só o total)
- Quota simulada: plano Free limita a 5 links ativos; Pro é ilimitado
- Link protegido por senha: interstitial dedicado que pede a senha antes de liberar o redirect real

## Arquitetura

### Autenticação

Login via GitHub OAuth. A sessão usa estratégia JWT (sem adapter de banco): no callback `jwt` (`src/lib/auth.ts`), o perfil do GitHub é sincronizado com a tabela `users` (upsert por `githubId`) — não existe uma tela de cadastro separada, o primeiro login já cria o usuário. O id interno e o plano do usuário são embutidos no token e expostos em `session.user`. Rotas do dashboard (grupo `(dashboard)`) são protegidas em `layout.tsx`, que redireciona para `/login` se não houver sessão.

**Cuidado ao editar `src/lib/auth.ts`:** o callback `jwt` só roda a sincronização quando `profile` está presente, isto é, na troca inicial do OAuth. Uma sessão aberta antes de uma mudança nesse callback mantém um token "velho" sem `userId`/`plan`. Se isso acontecer, a solução é sempre deslogar e logar de novo — não é um bug de banco de dados.

### Redirect: por que Proxy (não Middleware) + cache Redis

O núcleo técnico do projeto é a rota `/[slug]`: em vez de uma page normal, o redirect é resolvido em `src/proxy.ts`, que roda antes do roteamento do Next.js para qualquer request.

O Next.js 16 **deprecou o arquivo `middleware.ts`** em favor de uma nova convenção, `proxy.ts` (mesma API — `NextRequest`/`NextResponse`/`NextFetchEvent.waitUntil`, mesmo `config.matcher`). Optamos por já migrar para `proxy.ts`: um portfólio deve refletir as convenções atuais do framework, e um warning de depreciação no build passaria a impressão de código desatualizado. A ressalva é que o Proxy roda por padrão em **runtime Node.js** (o Middleware antigo rodava em edge por padrão, e essa opção nem está mais disponível para customizar em arquivos `proxy.ts`) — então a história de performance aqui não é "edge computing", e sim o cache.

Fluxo de `src/proxy.ts`:

1. Extrai o slug do path (só atua em paths de 1 segmento — outros seguem para o roteamento normal do Next).
2. Aplica **rate limiting** por IP via Upstash (`Ratelimit.slidingWindow(20, "10s")`), retornando `429` se excedido — protege o Postgres de tentativas de força bruta em slugs.
3. Resolve o link: primeiro tenta o **cache no Redis** (`link:<slug>`, TTL de 5 min); em cache miss, consulta o Postgres via Drizzle e popula o cache. Isso evita bater no banco a cada clique, que é o gargalo natural de um redirect de alto tráfego.
4. Valida expiração/status ativo (`410` se inválido) e reconfirma o protocolo do destino (`422` se não for `http(s)://` — proteção contra open redirect, checada de novo aqui e não só na criação, para cobrir o caso de o cache guardar um destino que se tornou inválido).
5. Se o link tem senha, redireciona para `/protected/[slug]` (interstitial que verifica a senha via Server Action e só então redireciona ao destino real — ver abaixo).
6. Caso contrário, registra o clique **de forma assíncrona** via `event.waitUntil` (referrer, dispositivo via `User-Agent`, país) — não bloqueia a resposta do redirect — e retorna o `307`.

### Link protegido por senha

Links com senha não passam pelo redirect direto do proxy: o usuário cai em `/protected/[slug]` (`src/app/protected/[slug]/`), digita a senha, e uma Server Action (`actions.ts`, `verifyLinkPassword`) valida o hash com bcrypt. Esse fluxo não usa o cache do Redis — consulta o Postgres diretamente e repete as mesmas checagens de ativo/expirado/destino seguro do proxy, porque é um caminho de código separado.

### Condição de corrida em slugs

A unicidade de slug é garantida por **constraint única no Postgres**, não só validação no client. Na criação (`POST /api/links`), o insert usa `onConflictDoNothing()`: se o slug foi tomado por outra requisição concorrente entre o check de disponibilidade e o insert, a constraint do banco rejeita silenciosamente e a API responde `409`. Para slugs gerados automaticamente, a API tenta até 5 slugs aleatórios (`nanoid`, alfabeto alfanumérico de 7 caracteres) antes de desistir.

### Quotas

Plano Free: até 5 links ativos (`FREE_PLAN_ACTIVE_LINK_LIMIT` em `src/lib/quota.ts`), analytics só com contador total de cliques. Plano Pro (simulado, sem cobrança real): ilimitado, com gráfico de cliques ao longo do tempo e breakdown por referrer/dispositivo. Verificação de quota aplicada na criação do link (`POST /api/links`).

### Wizard e mutação otimista

O wizard (`src/components/wizard/`) guarda o estado dos 4 passos em Zustand (`src/stores/use-wizard-store.ts`) e usa Framer Motion para as transições. Ao enviar, `useCreateLink` (`src/lib/queries/use-links.ts`) insere o link otimisticamente na lista do dashboard antes da resposta do servidor confirmar — com um slug placeholder ("gerando...") até o real chegar — e faz rollback automático se a criação falhar.

## Estrutura de pastas

```
src/
  app/
    (marketing)/        # landing page pública
    (dashboard)/         # dashboard, criação de link, analytics — protegidas por sessão
    protected/[slug]/    # interstitial de senha para links protegidos
    login/               # tela de login
    api/                 # rotas de API (links, check-slug, next-auth)
  components/
    wizard/               # passos do wizard de criação de link
    dashboard/            # tabela de links
    analytics/            # gráfico, breakdown, QR code
    ui/                   # componentes shadcn (gerados, não editados manualmente)
  lib/                   # lógica de domínio: auth, db, redis, quota, slug, url, analytics
  db/schema.ts           # schema Drizzle (users, links, clicks)
  stores/                # estado global (Zustand) do wizard
  proxy.ts               # resolução do redirect /[slug] (ver seção acima)
```

## Rodando localmente

```bash
mise install       # instala node/pnpm nas versões pinadas
pnpm install
cp .env.example .env   # preencher DATABASE_URL, AUTH_GITHUB_ID/SECRET, AUTH_SECRET, UPSTASH_*
pnpm db:push        # cria as tabelas no Neon
pnpm dev
```

Scripts úteis: `pnpm lint` (Biome), `pnpm lint:fix`, `pnpm build`, `pnpm db:studio` (Drizzle Studio), `pnpm db:generate`/`pnpm db:migrate` (migrations versionadas, alternativa ao `db:push`).

## Deploy

Este projeto **não roda em GitHub Pages** (nem em qualquer hospedagem puramente estática): o redirect (`proxy.ts`), as rotas de API, a autenticação e as Server Actions dependem de execução server-side, e GitHub Pages só serve arquivos estáticos.

A hospedagem recomendada é a **Vercel**, que suporta nativamente Proxy/Middleware, API Routes e Server Actions do Next.js sem configuração adicional — basta apontar as mesmas variáveis do `.env` no painel do projeto.

## Custo

100% serverless, sem cartão de crédito em nenhuma etapa: Vercel (frontend + Proxy), Neon free tier (Postgres), Upstash free tier (Redis), GitHub OAuth App (auth).

## Limitações conhecidas

- `@hookform/resolvers@5.4.0` tem uma incompatibilidade estrutural de tipos com `zod@4.4.x` (o resolver espera um marcador de versão interna do zod que não bate com a 4.4.x, quebrando o `tsc` mesmo funcionando em runtime). Por isso os formulários deste projeto **não usam `zodResolver`** — a validação é feita chamando `schema.safeParse()` manualmente dentro do `onSubmit` do react-hook-form, com `form.setError` para reportar os erros.
