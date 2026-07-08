-- Partiu Bahia, buckets de Storage (Fase 1)
--
-- establishment-media: fotos e videos da vitrine.
--   Convencao de caminho: {establishment_id}/{arquivo}
--   So o owner daquele estabelecimento escreve na pasta dele.
--
-- review-photos: fotos anexadas a avaliacoes.
--   Convencao de caminho: {user_id}/{arquivo}
--   So o proprio usuario escreve na pasta dele. O owner do estabelecimento
--   nao tem nenhum caminho de escrita ou remocao aqui (fronteira da reputacao).

insert into storage.buckets (id, name, public)
values
  ('establishment-media', 'establishment-media', true),
  ('review-photos', 'review-photos', true)
on conflict (id) do nothing;

create policy "storage: leitura publica dos buckets do app"
  on storage.objects for select
  using (bucket_id in ('establishment-media', 'review-photos'));

create policy "storage: owner escreve na pasta do seu estabelecimento"
  on storage.objects for insert
  with check (
    bucket_id = 'establishment-media'
    and exists (
      select 1 from public.establishments e
      where e.id::text = (storage.foldername(name))[1]
        and e.owner_id = auth.uid()
    )
  );

create policy "storage: owner remove midia do seu estabelecimento"
  on storage.objects for delete
  using (
    bucket_id = 'establishment-media'
    and exists (
      select 1 from public.establishments e
      where e.id::text = (storage.foldername(name))[1]
        and e.owner_id = auth.uid()
    )
  );

create policy "storage: usuario envia foto de review na propria pasta"
  on storage.objects for insert
  with check (
    bucket_id = 'review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "storage: usuario remove a propria foto de review"
  on storage.objects for delete
  using (
    bucket_id = 'review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
