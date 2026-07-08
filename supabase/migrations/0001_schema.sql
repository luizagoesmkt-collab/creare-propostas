-- Partiu Bahia, schema inicial (Fase 1)
--
-- Fronteira inegociável do produto:
--   * A empresa controla a VITRINE: establishments (campos descritivos), media, tips.
--   * A empresa NUNCA controla a REPUTACAO: reviews e ranking_scores.
--     Nenhuma policy concede escrita de reviews ou ranking_scores a owners;
--     ranking_scores so e escrito por funcoes SECURITY DEFINER disparadas por triggers.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type user_role as enum ('tourist', 'owner', 'admin');

create type establishment_category as enum (
  'restaurante', 'bar', 'beach_club', 'balada', 'cafe', 'passeio', 'loja'
);

create type region as enum (
  'centro', 'orla_norte', 'taperapuan', 'arraial_dajuda',
  'trancoso', 'caraiva', 'coroa_vermelha', 'cabralia'
);

-- Momentos de consumo usados nos filtros do ranking e do feed
create type moment as enum ('cafe_da_manha', 'por_do_sol', 'balada', 'familia');

create type media_kind as enum ('photo', 'video');

create type analytics_event_type as enum ('view', 'save', 'route_request', 'share');

-- ---------------------------------------------------------------------------
-- profiles: espelho de auth.users com papel
-- ---------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        user_role not null default 'tourist',
  display_name text not null default 'Viajante',
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- establishments: a vitrine. Campos aqui sao controlados pelo owner,
-- EXCETO verified e owner_id (protegidos por trigger em 0002).
-- Nenhum campo de reputacao mora nesta tabela, de proposito.
-- ---------------------------------------------------------------------------

create table public.establishments (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  slug          text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  name          text not null check (char_length(name) between 2 and 120),
  category      establishment_category not null,
  region        region not null,
  description   text not null default '',
  whatsapp      text,
  instagram     text,
  address       text,
  lat           double precision,
  lng           double precision,
  price_level   smallint check (price_level between 1 and 4),
  moments       moment[] not null default '{}',
  opening_hours jsonb not null default '{}'::jsonb,
  cover_url     text,
  is_active     boolean not null default true,
  verified      boolean not null default false, -- so admin altera (trigger)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index establishments_category_idx on public.establishments (category);
create index establishments_region_idx on public.establishments (region);
create index establishments_owner_idx on public.establishments (owner_id);

-- ---------------------------------------------------------------------------
-- media e tips: conteudo da vitrine, controlado pelo owner
-- ---------------------------------------------------------------------------

create table public.media (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  kind             media_kind not null,
  url              text not null,
  position         int not null default 0,
  created_at       timestamptz not null default now()
);

create index media_establishment_idx on public.media (establishment_id, position);

create table public.tips (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  title            text not null check (char_length(title) between 2 and 80),
  body             text not null check (char_length(body) between 2 and 400),
  media_url        text,
  position         int not null default 0,
  created_at       timestamptz not null default now()
);

create index tips_establishment_idx on public.tips (establishment_id, position);

-- ---------------------------------------------------------------------------
-- reviews: a reputacao. Imutavel pelo owner por construcao:
-- nenhuma policy de update/delete existe para owners (ver 0003).
-- ---------------------------------------------------------------------------

create table public.reviews (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  author_id        uuid not null references public.profiles (id) on delete cascade,
  rating           smallint not null check (rating between 1 and 5),
  body             text not null check (char_length(body) >= 15),
  photo_url        text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (establishment_id, author_id)
);

create index reviews_establishment_idx on public.reviews (establishment_id, created_at desc);

-- ---------------------------------------------------------------------------
-- saves e itineraries (itineraries ganha UI na Fase 2, schema ja preparado)
-- ---------------------------------------------------------------------------

create table public.saves (
  tourist_id       uuid not null references public.profiles (id) on delete cascade,
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  created_at       timestamptz not null default now(),
  primary key (tourist_id, establishment_id)
);

create table public.itineraries (
  id         uuid primary key default gen_random_uuid(),
  tourist_id uuid not null references public.profiles (id) on delete cascade,
  name       text not null default 'Meu roteiro',
  created_at timestamptz not null default now()
);

create table public.itinerary_items (
  id               uuid primary key default gen_random_uuid(),
  itinerary_id     uuid not null references public.itineraries (id) on delete cascade,
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  day              int not null default 1,
  note             text,
  position         int not null default 0
);

-- ---------------------------------------------------------------------------
-- analytics_events: alimenta o painel do estabelecimento
-- ---------------------------------------------------------------------------

create table public.analytics_events (
  id               bigint generated always as identity primary key,
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  event_type       analytics_event_type not null,
  user_id          uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now()
);

create index analytics_events_establishment_idx
  on public.analytics_events (establishment_id, event_type, created_at desc);

-- ---------------------------------------------------------------------------
-- ranking_scores: calculado pelo sistema, NUNCA escrito por owner.
-- Sem policies de escrita; apenas funcoes SECURITY DEFINER (0002) escrevem.
-- ---------------------------------------------------------------------------

create table public.ranking_scores (
  establishment_id   uuid primary key references public.establishments (id) on delete cascade,
  rating_avg         numeric(3, 2) not null default 0,
  review_count       int not null default 0,
  saves_count        int not null default 0,
  score              numeric(8, 4) not null default 0,
  rank_position      int,
  prev_rank_position int,
  updated_at         timestamptz not null default now()
);

create index ranking_scores_score_idx on public.ranking_scores (score desc);
