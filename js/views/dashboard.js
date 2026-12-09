/* Visão geral (dashboard). */
(function (HK) {
  'use strict';
  const U = HK.util;

  const PRIO = { Urgente: 0, Alta: 1, 'Média': 2, Baixa: 3 };

  HK.views.dashboard = {
    async render(el, route, alive) {
      const vis = HK.perm.visitante(); // visitante: vê tudo, menos o histórico (RLS não libera) e o vault local
      const [tickets, hist] = await Promise.all([
        HK.db.list('tickets'), vis ? [] : HK.db.list('historico', { limit: 10 }),
      ]);
      if (!alive()) return;

      // custo estimado da garrafa (views/custos.js); os gastos da equipe saíram do painel em 01/12/2026
      const cg = HK.custosGarrafa.resumo(), usd = HK.custosGarrafa.usd;
      const pend = tickets.filter((t) => ['Nova', 'Em análise', 'Em andamento'].includes(t.status));
      const urg = pend.filter((t) => ['Urgente', 'Alta'].includes(t.prioridade)).length;

      el.innerHTML = `
        <div class="card hero">
          <div><h2>Garrafa de alimentação para ROV</h2>
            <p>Conversor CC-CC dentro de uma garrafa submarina: entrada de 600 V, saída de 15 V e 1.500 W (100 A). Equipe: ${HK.state.integrantes.map((i) => U.esc(i.nome)).join(', ')}.</p></div>
        </div>

        <h2 class="section-title">Atalhos</h2>
        <div class="cards cols-3">
          <a class="shortcut" href="#/anotacoes">${U.icon('inbox')}<span>Anotações</span></a>
          <a class="shortcut" href="#/custos">${U.icon('wallet')}<span>Custo da garrafa<small>por garrafa, em US$</small></span></a>
          <a class="shortcut" href="#/documentos">${U.icon('file')}<span>Documentos</span></a>
          ${vis ? '' : `<a class="shortcut" href="#/apresentacao">${U.icon('slides')}<span>Apresentação<small>da garrafa</small></span></a>
          <a class="shortcut" href="${U.esc(HK.obsidianHref('00 - Painel Principal'))}" title="Abre o vault no Obsidian (precisa do Obsidian instalado com o vault)">${U.icon('book')}<span>Vault Obsidian</span></a>`}
        </div>

        <h2 class="section-title">Situação atual</h2>
        <div class="cards cols-4">
          ${U.kpi('Anotações a fazer', String(pend.length), urg ? `<span class="overdue">${urg} importante${urg > 1 ? 's' : ''}</span>` : 'nenhuma urgente', { icon: 'inbox', tone: urg ? 'critical' : '' })}
          ${U.kpi('Custo mínimo da garrafa', usd(cg.min, 0), 'lote de produção · só peças', { icon: 'wallet' })}
          ${U.kpi('Custo médio da garrafa', usd(cg.media, 0), 'entre o mínimo e o máximo', { icon: 'chart' })}
          ${U.kpi('Custo máximo da garrafa', usd(cg.max, 0), '<a href="#/custos">uma garrafa só · ver a lista</a>', { icon: 'wallet' })}
        </div>

        <div class="cards cols-2">
          <div class="card"><div class="card-head">${U.icon('inbox')}<h3>O que fazer</h3><a href="#/anotacoes" class="btn btn-sm btn-ghost">Abrir</a></div>
            ${pend.length ? `<ul class="list">${pend.sort((a, b) => PRIO[a.prioridade] - PRIO[b.prioridade] || a.criado_em.localeCompare(b.criado_em)).slice(0, 6).map((t) => `<li>
              <span class="grow"><a href="#/anotacoes"><b>${U.esc(t.titulo)}</b></a>${t.prazo ? `<small>até ${U.fmtDate(t.prazo)}</small>` : ''}</span>
              ${['Urgente', 'Alta'].includes(t.prioridade) ? U.chip('Importante', 'warning') : ''}</li>`).join('')}</ul>` : U.empty('Nada pendente.')}
          </div>
          ${vis ? `<div class="card"><div class="card-head">${U.icon('check')}<h3>Feito recentemente</h3><a href="#/anotacoes" class="btn btn-sm btn-ghost">Abrir</a></div>
            ${(() => { const feitas = tickets.filter((t) => t.status === 'Concluída').sort((a, b) => String(b.data_conclusao || '').localeCompare(String(a.data_conclusao || ''))).slice(0, 6);
              return feitas.length ? `<ul class="list">${feitas.map((t) => `<li><span class="grow"><a href="#/anotacoes"><b>${U.esc(t.titulo)}</b></a><small>${t.data_conclusao ? `feito em ${U.fmtDate(t.data_conclusao)}` : ''}</small></span>
              ${U.chip(t.status)}</li>`).join('')}</ul>` : U.empty('Nada concluído ainda.'); })()}
          </div>` : `<div class="card"><div class="card-head">${U.icon('history')}<h3>Últimas atualizações</h3><a href="#/admin/historico" class="btn btn-sm btn-ghost">Histórico</a></div>
            ${hist.length ? `<ul class="timeline">${hist.slice(0, 8).map((h) => { const x = HK.histTexto(h); return `<li>${U.icon(h.acao === 'INSERT' ? 'plus' : h.acao === 'DELETE' ? 'trash' : 'edit')}
              <div><b>${U.esc(x.quem)}</b> ${U.esc(x.texto)}${x.detalhe ? `<small>${U.esc(x.detalhe)}</small>` : ''}<small>${U.relTime(h.em)}</small></div></li>`; }).join('')}</ul>` : U.empty('Nenhuma alteração registrada ainda.')}
          </div>`}
        </div>
        ${vis ? '' : `<p class="muted" style="margin-top:var(--s5)">Conhecimento técnico (pesquisas, decisões, diário): vault Obsidian <b>${U.esc((window.HK_CONFIG || {}).obsidianVault || 'HACKIES 2026')}</b> —
          <a href="${U.esc(HK.obsidianHref('00 - Painel Principal'))}">abrir o Painel Principal no Obsidian</a>.</p>`}`;
    },
  };
})(window.HK = window.HK || {});
