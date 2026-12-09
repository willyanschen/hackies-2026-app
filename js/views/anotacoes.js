/* Anotações — o que fazer (desde 08/12/2026, no lugar de Solicitações). Usa a mesma tabela `tickets`, mas sem número,
 * categoria, quadro nem comentários: só uma lista "a fazer" e "feito", com título, anotação e prazo opcional.
 * Visitante (com ou sem login) só lê. A tela antiga continua em views/solicitacoes.js, fora do menu. */
(function (HK) {
  'use strict';
  const U = HK.util;
  const ABERTAS = ['Nova', 'Em análise', 'Em andamento'];
  const PESO = { Urgente: 0, Alta: 1, 'Média': 2, Baixa: 3 };
  let D = [];

  async function load() { D = await HK.db.list('tickets'); }

  function form(n0) {
    const n = n0 || {};
    const m = U.modal({
      title: n0 ? 'Editar anotação' : 'Nova anotação',
      body: `<form class="form" novalidate style="grid-template-columns:1fr">
        ${U.field('O que fazer', `<input type="text" name="titulo" required value="${U.esc(n.titulo)}">`, { req: true })}
        ${U.field('Anotação', `<textarea name="descricao" rows="6">${U.esc(n.descricao)}</textarea>`, { hint: 'Detalhes, links, o que já foi visto.' })}
        ${U.field('Prazo', `<input type="date" name="prazo" value="${U.esc(n.prazo || '')}">`)}
        <label class="nota-check-form"><input type="checkbox" name="importante" ${['Urgente', 'Alta'].includes(n.prioridade) ? 'checked' : ''}> Importante</label></form>`,
      footer: (n0 && HK.perm.canEdit(n0) ? '<button class="btn btn-danger" data-del>Excluir</button><span class="grow"></span>' : '')
        + '<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-submit>Salvar</button>',
    });
    const del = m.el.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      if (!(await U.confirm(`Excluir a anotação "${n0.titulo}"?`, { danger: true, okLabel: 'Excluir' }))) return;
      try { await HK.db.remove('tickets', n0.id); m.close(); U.toast('Anotação excluída.'); HK.refresh(); } catch (e) { U.toast(U.errMsg(e), 'error'); }
    });
    U.bindForm(m, async (v) => {
      const imp = m.el.querySelector('[name=importante]').checked;
      const row = { titulo: v.titulo, descricao: v.descricao || '', prazo: v.prazo || null, prioridade: imp ? 'Alta' : 'Média' };
      if (n0) await HK.db.update('tickets', n0.id, row);
      else await HK.db.insert('tickets', { ...row, categoria: 'Tarefa', status: 'Nova', solicitante_id: HK.state.me ? HK.state.me.id : null });
      m.close(); U.toast('Anotação salva.'); HK.refresh();
    });
  }

  async function alternar(n) {
    const feita = n.status === 'Concluída';
    const row = feita ? { status: 'Nova', data_conclusao: null } : { status: 'Concluída', resumo_solucao: n.resumo_solucao || 'Feito.', data_conclusao: new Date().toISOString().slice(0, 10) };
    try { await HK.db.update('tickets', n.id, row); HK.refresh(); } catch (e) { U.toast(U.errMsg(e), 'error'); }
  }

  function item(n) {
    const feita = n.status === 'Concluída';
    const pode = HK.perm.canEdit(n);
    const imp = !feita && ['Urgente', 'Alta'].includes(n.prioridade);
    const prazo = n.prazo && !feita ? `<small class="${U.daysUntil(n.prazo) < 0 ? 'overdue' : 'muted'}">até ${U.fmtDate(n.prazo)}</small>` : '';
    return `<li class="nota${feita ? ' feita' : ''}">
      ${pode ? `<button class="nota-check" data-ok="${n.id}" aria-label="${feita ? 'Marcar como a fazer' : 'Marcar como feito'}" title="${feita ? 'Voltar para a fazer' : 'Marcar como feito'}">${feita ? U.icon('check') : ''}</button>` : `<span class="nota-check" aria-hidden="true">${feita ? U.icon('check') : ''}</span>`}
      <div class="nota-corpo">
        <div class="nota-titulo">${imp ? '<span class="nota-imp" title="Importante">●</span> ' : ''}${U.esc(n.titulo)} ${prazo}</div>
        ${n.descricao ? `<p class="nota-texto">${U.esc(n.descricao)}</p>` : ''}
      </div>
      ${pode ? `<button class="btn-icon" data-ed="${n.id}" aria-label="Editar">${U.icon('edit')}</button>` : ''}</li>`;
  }

  function draw(el) {
    const ord = (a, b) => (PESO[a.prioridade] ?? 2) - (PESO[b.prioridade] ?? 2) || String(a.prazo || '9999').localeCompare(String(b.prazo || '9999')) || String(a.criado_em).localeCompare(String(b.criado_em));
    const afazer = D.filter((n) => ABERTAS.includes(n.status)).sort(ord);
    const feitas = D.filter((n) => n.status === 'Concluída').sort((a, b) => String(b.data_conclusao || b.atualizado_em).localeCompare(String(a.data_conclusao || a.atualizado_em)));
    el.innerHTML = `
      <div class="toolbar"><p class="muted" style="margin:0">O que falta fazer no projeto. Marque quando terminar.</p><span class="grow"></span>
        ${HK.perm.membro() ? `<button class="btn btn-primary" id="n-new">${U.icon('plus')} Nova anotação</button>` : ''}</div>
      <div class="cards cols-2">
        <div class="card"><div class="card-head"><h3>A fazer</h3><span class="badge">${afazer.length}</span></div>
          ${afazer.length ? `<ul class="notas">${afazer.map(item).join('')}</ul>` : U.empty('Nada pendente.')}</div>
        <div class="card"><div class="card-head"><h3>Feito</h3><span class="badge">${feitas.length}</span></div>
          ${feitas.length ? `<ul class="notas">${feitas.map(item).join('')}</ul>` : U.empty('Nada concluído ainda.')}</div>
      </div>`;
    const nb = el.querySelector('#n-new'); if (nb) nb.addEventListener('click', () => form(null));
    el.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => form(D.find((n) => n.id === b.dataset.ed))));
    el.querySelectorAll('button[data-ok]').forEach((b) => b.addEventListener('click', () => alternar(D.find((n) => n.id === b.dataset.ok))));
  }

  HK.views.anotacoes = {
    async render(el, route, alive) { await load(); if (!alive()) return; draw(el); },
  };
})(window.HK = window.HK || {});
