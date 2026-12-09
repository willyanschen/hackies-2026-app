-- =====================================================================
-- 9. MIGRAÇÃO 2026-12-08 — entrar como visitante SEM login (papel "anon")
--    Pedido de Willyans Chen: a página inicial deixa entrar como visitante
--    sem senha. O visitante anônimo SÓ LÊ: anotações (tabela tickets) e seus
--    comentários, entregáveis, nomes dos integrantes, categorias de documento,
--    documentos NÃO restritos e os arquivos deles. Continua fechado para ele:
--    gastos, cotações, contribuições, configurações, histórico e perfis.
--    Nenhuma política de escrita é dada ao anon. Idempotente: pode rodar de novo.
-- =====================================================================
grant select on public.integrantes, public.entregaveis, public.tickets, public.ticket_comentarios,
  public.categorias_documento, public.documentos, public.documento_versoes to anon;

drop policy if exists anon_integrantes_select on public.integrantes;
create policy anon_integrantes_select on public.integrantes for select to anon using (true);
drop policy if exists anon_entregaveis_select on public.entregaveis;
create policy anon_entregaveis_select on public.entregaveis for select to anon using (true);
drop policy if exists anon_tickets_select on public.tickets;
create policy anon_tickets_select on public.tickets for select to anon using (true);
drop policy if exists anon_comentarios_select on public.ticket_comentarios;
create policy anon_comentarios_select on public.ticket_comentarios for select to anon using (true);
drop policy if exists anon_catdoc_select on public.categorias_documento;
create policy anon_catdoc_select on public.categorias_documento for select to anon using (true);
drop policy if exists anon_documentos_select on public.documentos;
create policy anon_documentos_select on public.documentos for select to anon using (not restrito);
drop policy if exists anon_versoes_select on public.documento_versoes;
create policy anon_versoes_select on public.documento_versoes for select to anon
  using (exists (select 1 from public.documentos d where d.id = documento_id and not d.restrito));
drop policy if exists anon_docs_select on storage.objects;
create policy anon_docs_select on storage.objects for select to anon
  using (bucket_id = 'documentos' and exists (
           select 1 from public.documentos d
           where d.id::text = (storage.foldername(name))[1] and not d.restrito));
