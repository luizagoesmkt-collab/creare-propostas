# Partiu Bahia

Guia de bolso digital de descoberta local para Porto Seguro e região (Sul da Bahia). PWA mobile-first construído com Next.js (App Router), TypeScript, Tailwind CSS e Supabase.

## O coração do produto

Duas lógicas convivem, separadas no nível do banco de dados:

- **Vitrine (lógica Instagram)**: o estabelecimento controla fotos, vídeos verticais, dicas, descrição e narrativa. Tabelas `establishments`, `media`, `tips`.
- **Reputação (lógica TripAdvisor)**: avaliações reais de turistas com conta. O estabelecimento **não** edita nota, reviews nem posição no ranking. Tabelas `reviews` e `ranking_scores`.

Essa fronteira é garantida por Row Level Security:

- `reviews`: nenhuma policy dá escrita ao owner do estabelecimento. Só o autor (conta de turista) cria e edita a própria avaliação. Um trigger impede o dono de avaliar o próprio lugar.
- `ranking_scores`: **nenhuma** policy de escrita existe para nenhum papel. A tabela só é escrita por funções `SECURITY DEFINER` disparadas por triggers de reviews e saves. O score usa média bayesiana (uma avaliação 5 estrelas isolada não domina o ranking).
- `establishments.verified` e `owner_id`: protegidos por trigger, só admin altera.

## Rodando o projeto

### 1. Crie um projeto no Supabase

Em [supabase.com](https://supabase.com), crie um projeto e rode as migrações no SQL Editor, na ordem:

1. `supabase/migrations/0001_schema.sql`
2. `supabase/migrations/0002_functions.sql`
3. `supabase/migrations/0003_rls.sql`
4. `supabase/migrations/0004_storage.sql`

(Com a CLI do Supabase: `supabase db push` também funciona.)

Recomendado: agende `select public.refresh_ranking_positions();` no pg_cron (a cada hora) para fechar as posições do ranking e alimentar as setas de quem subiu e quem caiu.

Para desenvolvimento, desative a confirmação de e-mail em Authentication > Providers > Email (ou configure SMTP).

### 2. Configure o ambiente

```bash
cp .env.example .env.local
# preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 3. Instale e rode

```bash
npm install
npm run dev
```

### 4. (Opcional) Popule com dados de demonstração

```bash
SUPABASE_URL=https://SEU-PROJETO.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key \
npx tsx scripts/seed.ts
```

Cria 6 estabelecimentos reais da região, dicas, avaliações e contas de teste (senha `partiu123`): `turista1@demo.partiubahia.app` e `owner1@demo.partiubahia.app`.

## Estrutura de pastas

```
supabase/migrations/   Schema, funções, RLS e Storage (a fronteira mora aqui)
scripts/seed.ts        Dados de demonstração
src/
  middleware.ts        Sessão Supabase + proteção de rotas
  lib/
    supabase/          Clients (browser e server)
    types.ts           Tipos do banco
    constants.ts       Categorias, regiões, momentos, labels
  components/ui/       Primitivas de interface (Button, Field, TopBar, BottomNav...)
  domains/             Código organizado por domínio de negócio
    auth/              Login, cadastro por papel, sessão
    establishments/    Vitrine: queries, actions, cards, galeria, dicas
    reviews/           Reputação: form e lista de avaliações
    ranking/           Linha do ranking com posição e variação
    saves/             Salvar lugares
    analytics/         Eventos (views, saves, rotas) e métricas do painel
  app/
    page.tsx           Home: ranking filtrável (categoria, região, momento)
    explorar/          Feed de descoberta visual
    e/[slug]/          Perfil do estabelecimento (vitrine + reputação)
    login/ cadastro/   Autenticação com papel de turista ou estabelecimento
    salvos/            Lugares salvos do turista
    painel/            Painel do owner: métricas, vitrine, mídia, dicas
```

## Fase atual

**Fase 1 (MVP) concluída**: autenticação por papel, vitrine completa, feed de descoberta, avaliações reais, ranking dinâmico e painel com métricas.

Próximas fases (não construídas ainda):

- **Fase 2**: agente concierge com IA (API da Anthropic, grounded no banco, nunca recomenda por patrocínio), roteiros pessoais, vitrine premium e destaque patrocinado sempre sinalizado.
- **Fase 3**: hospedagens com afiliação, gamificação do ranking, notificações.
