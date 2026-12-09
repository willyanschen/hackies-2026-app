-- =====================================================================
-- 10. MIGRAÇÃO 2026-12-08 — volta o visitante com login; fecha a leitura sem login
--     Pedido de Willyans Chen: sai o botão "Entrar como visitante" e volta a conta
--     de visitante com senha (papel "visitante"). A leitura anônima da migração 9
--     é desfeita: o papel anon volta a não ler nada. Idempotente.
-- =====================================================================
drop policy if exists anon_integrantes_select on public.integrantes;
drop policy if exists anon_entregaveis_select on public.entregaveis;
drop policy if exists anon_tickets_select on public.tickets;
drop policy if exists anon_comentarios_select on public.ticket_comentarios;
drop policy if exists anon_catdoc_select on public.categorias_documento;
drop policy if exists anon_documentos_select on public.documentos;
drop policy if exists anon_versoes_select on public.documento_versoes;
drop policy if exists anon_docs_select on storage.objects;
revoke select on public.integrantes, public.entregaveis, public.tickets, public.ticket_comentarios,
  public.categorias_documento, public.documentos, public.documento_versoes from anon;
