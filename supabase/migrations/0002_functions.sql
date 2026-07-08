-- Partiu Bahia, funcoes e triggers (Fase 1)

-- ---------------------------------------------------------------------------
-- Papel do usuario logado. SECURITY DEFINER para nao entrar em recursao de RLS.
-- ---------------------------------------------------------------------------

create or replace function public.current_user_role()
returns user_role
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Cria profile no signup. O papel vem do metadata do cadastro,
-- mas admin nunca e auto-atribuivel.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'tourist');
begin
  if requested_role not in ('tourist', 'owner') then
    requested_role := 'tourist';
  end if;

  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    requested_role::user_role,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'Viajante')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Protecoes de campos sensiveis
-- ---------------------------------------------------------------------------

-- Owner nao promove o proprio papel; so admin altera role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(public.current_user_role(), 'tourist') <> 'admin' then
    raise exception 'Apenas administradores alteram o papel de um usuario.';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Owner edita a vitrine, mas nunca o selo verified nem a titularidade.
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
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger protect_establishment_fields
  before update on public.establishments
  for each row execute function public.protect_establishment_fields();

-- Dono nao avalia o proprio estabelecimento.
create or replace function public.forbid_self_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.establishments e
    where e.id = new.establishment_id and e.owner_id = new.author_id
  ) then
    raise exception 'O dono nao pode avaliar o proprio estabelecimento.';
  end if;
  return new;
end;
$$;

create trigger forbid_self_review
  before insert or update on public.reviews
  for each row execute function public.forbid_self_review();

-- ---------------------------------------------------------------------------
-- Ranking: recalculo do score. SECURITY DEFINER e o UNICO caminho de escrita
-- em ranking_scores (a tabela nao tem policies de escrita).
--
-- Formula (media bayesiana): protege contra 1 avaliacao 5 estrelas dominar.
--   score = (v / (v + m)) * R + (m / (v + m)) * C + bonus_saves
--   v = qtd de reviews, R = media real, m = 5 (peso do prior), C = 3.8 (prior)
--   bonus_saves = least(saves, 200) * 0.002  (engajamento pesa pouco, qualidade pesa muito)
-- ---------------------------------------------------------------------------

create or replace function public.recompute_ranking_score(target uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v int;
  r numeric;
  s int;
  m constant numeric := 5;
  c constant numeric := 3.8;
begin
  select count(*), coalesce(avg(rating), 0)
    into v, r
    from public.reviews where establishment_id = target;

  select count(*) into s
    from public.saves where establishment_id = target;

  insert into public.ranking_scores as rs
    (establishment_id, rating_avg, review_count, saves_count, score, updated_at)
  values (
    target,
    round(r, 2),
    v,
    s,
    round((v / (v + m)) * r + (m / (v + m)) * c + least(s, 200) * 0.002, 4),
    now()
  )
  on conflict (establishment_id) do update
    set rating_avg   = excluded.rating_avg,
        review_count = excluded.review_count,
        saves_count  = excluded.saves_count,
        score        = excluded.score,
        updated_at   = excluded.updated_at;
end;
$$;

create or replace function public.on_review_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_ranking_score(coalesce(new.establishment_id, old.establishment_id));
  return coalesce(new, old);
end;
$$;

create trigger recompute_score_on_review
  after insert or update or delete on public.reviews
  for each row execute function public.on_review_change();

create or replace function public.on_save_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_ranking_score(coalesce(new.establishment_id, old.establishment_id));
  return coalesce(new, old);
end;
$$;

create trigger recompute_score_on_save
  after insert or delete on public.saves
  for each row execute function public.on_save_change();

-- Linha de ranking nasce junto com o estabelecimento.
create or replace function public.on_establishment_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_ranking_score(new.id);
  return new;
end;
$$;

create trigger init_ranking_on_establishment
  after insert on public.establishments
  for each row execute function public.on_establishment_created();

-- ---------------------------------------------------------------------------
-- Posicoes do ranking (quem subiu, quem caiu).
-- Rode periodicamente (pg_cron a cada hora, ou manualmente):
--   select public.refresh_ranking_positions();
-- ---------------------------------------------------------------------------

create or replace function public.refresh_ranking_positions()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ranking_scores rs
     set prev_rank_position = rs.rank_position,
         rank_position = ranked.pos
    from (
      select r.establishment_id,
             row_number() over (order by r.score desc, r.review_count desc) as pos
        from public.ranking_scores r
        join public.establishments e on e.id = r.establishment_id
       where e.is_active
    ) ranked
   where ranked.establishment_id = rs.establishment_id;
end;
$$;
