-- Partiu Bahia, Fase 2: concierge de IA, roteiros, vitrine premium e patrocinio.
--
-- As fronteiras da Fase 1 continuam valendo:
--   * Owner nunca escreve em reviews nem ranking_scores.
--   * plan (free | premium) e patrocinio afetam APENAS exposicao de vitrine,
--     nunca nota, ranking ou a recomendacao do concierge.
--   * sponsored_placements e plan sao geridos pela plataforma (admin), nao
--     pelo owner: pagamento e ativacao acontecem fora do app no MVP.

-- ---------------------------------------------------------------------------
-- Plano do estabelecimento (vitrine premium)
-- ---------------------------------------------------------------------------

create type establishment_plan as enum ('free', 'premium');

alter table public.establishments
  add column plan establishment_plan not null default 'free';

-- Owner nao se autopromove a premium: so admin altera o plano.
create or replace function public.protect_establishment_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(public.current_user_role(), 'tourist') <> 'admin' then
    if new.verified is distinct from old.verified then
      raise exception 'O selo de verificado e concedido apenas pela plataforma.';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'A titularidade nao pode ser transferida pelo proprio owner.';
    end if;
    if new.plan is distinct from old.plan then
      raise exception 'O plano e alterado apenas pela plataforma.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Roteiros: periodo do dia nos itens + evento de analytics de intencao
-- ---------------------------------------------------------------------------

create type itinerary_period as enum ('manha', 'tarde', 'noite');

alter table public.itinerary_items
  add column period itinerary_period not null default 'manha';

-- Novo tipo de evento para o painel (agregado, nunca expoe o turista individual)
alter type analytics_event_type add value if not exists 'itinerary_add';

-- ---------------------------------------------------------------------------
-- Destaque patrocinado: sistema separado do ranking e do concierge
-- ---------------------------------------------------------------------------

create type sponsored_slot as enum ('feed_top', 'category_strip');

create table public.sponsored_placements (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  slot             sponsored_slot not null,
  is_active        boolean not null default true,
  starts_at        timestamptz not null default now(),
  ends_at          timestamptz,
  created_at       timestamptz not null default now()
);

create index sponsored_active_idx
  on public.sponsored_placements (slot, is_active, starts_at, ends_at);

alter table public.sponsored_placements enable row level security;

create policy "sponsored: leitura publica"
  on public.sponsored_placements for select
  using (true);

-- Escrita apenas por admin: patrocinio e contratado com a plataforma,
-- nunca autoconcedido pelo owner.
create policy "sponsored: apenas admin gerencia"
  on public.sponsored_placements for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Concierge: historico de conversa + controle de custo por usuario
-- Guardamos apenas o texto necessario para continuidade da conversa.
-- ---------------------------------------------------------------------------

create table public.ai_conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.ai_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role            text not null check (role in ('user', 'assistant')),
  content         text not null,
  created_at      timestamptz not null default now()
);

create index ai_messages_conversation_idx
  on public.ai_messages (conversation_id, created_at);

alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

create policy "ai_conversations: dono da conversa faz tudo"
  on public.ai_conversations for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "ai_messages: via conversa do dono"
  on public.ai_messages for all
  using (
    exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

-- Contagem diaria de mensagens do usuario (rate limit do concierge).
create or replace function public.count_ai_messages_today(target_user uuid)
returns integer
language sql
security definer
set search_path = public
stable
as $$
  select count(*)::int
    from public.ai_messages m
    join public.ai_conversations c on c.id = m.conversation_id
   where c.user_id = target_user
     and m.role = 'user'
     and m.created_at >= date_trunc('day', now() at time zone 'America/Bahia');
$$;
