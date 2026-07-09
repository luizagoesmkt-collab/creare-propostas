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
5. `supabase/migrations/0005_phase2.sql`

(Com a CLI do Supabase: `supabase db push` também funciona.)

Recomendado: agende `select public.refresh_ranking_positions();` no pg_cron (a cada hora) para fechar as posições do ranking e alimentar as setas de quem subiu e quem caiu.

Para desenvolvimento, desative a confirmação de e-mail em Authentication > Providers > Email (ou configure SMTP).

### 2. Configure o ambiente

```bash
cp .env.example .env.local
# preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY
# e ANTHROPIC_API_KEY para o concierge de IA (opcional: sem ela o app
# funciona e o concierge exibe aviso de indisponibilidade)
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

**Fase 2 concluída**:

- **Concierge de IA 24h** (`/concierge`): agente com tool use da API da Anthropic (`claude-opus-4-8`). O modelo nunca responde de cabeça: as ferramentas (`buscar_estabelecimentos`, `detalhes_estabelecimento`, `melhores_avaliados`, `montar_roteiro`) executam queries reais no Supabase, sempre filtrando por ativos, e só então o texto é redigido. As ferramentas não expõem plano nem patrocínio ao modelo, então a recomendação é incorruptível por construção. Filtro "aberto agora" com fuso America/Bahia (horários ilegíveis viram "confira o horário", nunca invenção). Limites de custo: 40 mensagens por usuário por dia, 30 turnos por conversa, 6 iterações de ferramenta por resposta. A chave da API vive só no servidor (`src/app/api/concierge/route.ts`).
- **Salvar e montar roteiro** (`/roteiro`): roteiros com períodos (manhã, tarde, noite), ordenação e itens a partir dos salvos. O concierge pode criar roteiros quando o usuário aceita, apenas com ids vindos das consultas reais. Entradas em roteiro geram `analytics_events` agregados para o painel (nunca dados individuais do turista).
- **Vitrine premium**: campo `plan` (free | premium) alterável apenas pela plataforma (trigger). Premium ganha vídeo em destaque no topo do perfil, prioridade de exibição no feed Explorar (nunca no ranking da home), selo de verificado e gráfico de evolução de 30 dias no painel. Premium melhora exposição, nunca nota.
- **Destaque patrocinado**: `sponsored_placements` (escrita só por admin) com slots `feed_top` e `category_strip`, sempre rotulados "Patrocinado". Sistema separado por completo do ranking e do concierge.

Próxima fase (não construída):

- **Fase 3**: hospedagens com afiliação, gamificação do ranking, notificações.
