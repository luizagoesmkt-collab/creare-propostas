-- Partiu Bahia, Row Level Security (Fase 1)
--
-- Leitura da fronteira vitrine vs reputacao:
--   * VITRINE (establishments, media, tips): owner tem escrita na propria linha.
--   * REPUTACAO (reviews, ranking_scores): owner nao aparece em NENHUMA policy
--     de escrita. reviews so o autor turista escreve; ranking_scores nao tem
--     policy de escrita para ninguem (so funcoes SECURITY DEFINER escrevem).

alter table public.profiles         enable row level security;
alter table public.establishments   enable row level security;
alter table public.media            enable row level security;
alter table public.tips             enable row level security;
alter table public.reviews          enable row level security;
alter table public.saves            enable row level security;
alter table public.itineraries      enable row level security;
alter table public.itinerary_items  enable row level security;
alter table public.analytics_events enable row level security;
alter table public.ranking_scores   enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create policy "profiles: leitura publica"
  on public.profiles for select
  using (true);

create policy "profiles: usuario edita o proprio perfil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
-- (trocar o proprio role e bloqueado pelo trigger protect_profile_role)

-- ---------------------------------------------------------------------------
-- establishments (vitrine)
-- ---------------------------------------------------------------------------

create policy "establishments: ativos sao publicos, owner ve os seus"
  on public.establishments for select
  using (is_active or owner_id = auth.uid() or public.current_user_role() = 'admin');

create policy "establishments: owner cria o seu"
  on public.establishments for insert
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('owner', 'admin')
  );

create policy "establishments: owner edita o seu"
  on public.establishments for update
  using (owner_id = auth.uid() or public.current_user_role() = 'admin')
  with check (owner_id = auth.uid() or public.current_user_role() = 'admin');
-- (verified e owner_id sao protegidos pelo trigger protect_establishment_fields)

create policy "establishments: owner remove o seu"
  on public.establishments for delete
  using (owner_id = auth.uid() or public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- media e tips (vitrine): escrita apenas pelo owner do estabelecimento pai
-- ---------------------------------------------------------------------------

create policy "media: leitura publica"
  on public.media for select
  using (true);

create policy "media: escrita pelo owner do estabelecimento"
  on public.media for all
  using (
    exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.owner_id = auth.uid()
    )
  );

create policy "tips: leitura publica"
  on public.tips for select
  using (true);

create policy "tips: escrita pelo owner do estabelecimento"
  on public.tips for all
  using (
    exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- reviews (reputacao): owner do estabelecimento NAO tem nenhum caminho de
-- escrita aqui. Apenas o autor (turista) gerencia a propria avaliacao.
-- ---------------------------------------------------------------------------

create policy "reviews: leitura publica"
  on public.reviews for select
  using (true);

create policy "reviews: turista logado avalia em nome proprio"
  on public.reviews for insert
  with check (
    author_id = auth.uid()
    and public.current_user_role() = 'tourist'
  );

create policy "reviews: autor edita a propria avaliacao"
  on public.reviews for update
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy "reviews: autor ou admin remove"
  on public.reviews for delete
  using (author_id = auth.uid() or public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- saves
-- ---------------------------------------------------------------------------

create policy "saves: turista ve os seus"
  on public.saves for select
  using (tourist_id = auth.uid());

create policy "saves: turista salva em nome proprio"
  on public.saves for insert
  with check (tourist_id = auth.uid());

create policy "saves: turista remove o seu"
  on public.saves for delete
  using (tourist_id = auth.uid());

-- ---------------------------------------------------------------------------
-- itineraries (UI na Fase 2)
-- ---------------------------------------------------------------------------

create policy "itineraries: dono do roteiro faz tudo"
  on public.itineraries for all
  using (tourist_id = auth.uid())
  with check (tourist_id = auth.uid());

create policy "itinerary_items: via roteiro do dono"
  on public.itinerary_items for all
  using (
    exists (
      select 1 from public.itineraries i
      where i.id = itinerary_id and i.tourist_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.itineraries i
      where i.id = itinerary_id and i.tourist_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- analytics_events: qualquer visitante gera evento; so o owner le os proprios
-- ---------------------------------------------------------------------------

create policy "analytics: qualquer um registra evento"
  on public.analytics_events for insert
  with check (true);

create policy "analytics: owner le eventos do seu estabelecimento"
  on public.analytics_events for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- ranking_scores (reputacao): leitura publica, escrita por NINGUEM via API.
-- Nao existe policy de insert/update/delete de proposito: somente as funcoes
-- SECURITY DEFINER de 0002_functions.sql escrevem nesta tabela.
-- ---------------------------------------------------------------------------

create policy "ranking: leitura publica"
  on public.ranking_scores for select
  using (true);
