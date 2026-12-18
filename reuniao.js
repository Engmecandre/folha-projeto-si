// reuniao.js — Relatório para a reunião do Comitê de Qualidade (tela #/reuniao).
// Mesmo jeito da planilha "Plano de Ação – Qualidade": ações agrupadas por tema, com responsável,
// progresso, prazo, situação e o andamento (últimas anotações). Filtra por origem
// (Todos, Comitê Qualidade, Setor, Cliente/Terceiro), situação, responsável e tema.
// Também traz para o sistema as ações do Plano de Ação de 04/12 que ainda não estiverem nele.
// Carregado depois de indicadores.js e antes de armazenamento.js e app.js.
'use strict';

const SITUACOES = [
  ['atrasada', 'Atrasadas'],
  ['andamento', 'Em andamento'],
  ['aguardando', 'Aguardando terceiros'],
  ['naoIniciada', 'Não iniciadas'],
  ['concluida', 'Concluídas'],
  ['cancelada', 'Canceladas']
];
const NOME_SITUACAO = {
  atrasada: 'Atrasada', andamento: 'Em andamento', aguardando: 'Aguardando terceiros',
  naoIniciada: 'Não iniciada', concluida: 'Concluída', cancelada: 'Cancelada'
};
const PASSOS_PROGRESSO = [0, 25, 50, 75, 100];
const VERSAO_PLANO = 2;   // 2 = 18/12/2026: entram as ações canceladas 3.13 e 3.17 da planilha

const filtrosReuniao = {
  origem: '', quem: '', tema: '', concluidas: '30',
  situacoes: { atrasada: true, andamento: true, aguardando: true, naoIniciada: true, concluida: true, cancelada: false }
};

// ---------------------------------------------------------------------
// Dados de cada ação
// ---------------------------------------------------------------------
function situacaoDe(t) {
  if (estaCancelada(t)) return 'cancelada';
  if (t.status === 'Feito') return 'concluida';
  if (estaAtrasada(t)) return 'atrasada';
  if (t.status === 'Aguardando terceiros') return 'aguardando';
  if (t.status === 'Em andamento') return 'andamento';
  return 'naoIniciada';
}

// Progresso em %: o informado; senão o que veio da planilha ("Progresso em 07/12: 75%"); Feito = 100
function progressoDe(t) {
  if (t.status === 'Feito') return 100;
  if (typeof t.progresso === 'number') return t.progresso;
  const m = String(t.obs || '').match(/Progresso em [\d/]+: (\d+)%/);
  if (m) return Number(m[1]);
  if (t.status === 'A fazer' && !estaCancelada(t)) return 0;
  return null;
}

// Número do item no Plano de Ação ("1.2 (1A)"), quando a tarefa veio de lá
function itemDe(t) {
  if (t.itemPlano) return t.itemPlano;
  const m = String(t.obs || '').match(/Plano de Ação da Qualidade, item (.+?)\.(?:\s|$)/);
  return m ? m[1] : '';
}

// Andamento: as 2 últimas anotações; sem anotação, a observação (sem a linha do item)
function andamentoDe(t) {
  const notas = (t.historico || []).filter(h => h.nota).sort((a, b) => String(b.quando).localeCompare(String(a.quando))).slice(0, 2);
  if (notas.length) return notas.map(h => ({ quando: h.quando, quem: h.quem, texto: h.oQue }));
  const obs = String(t.obs || '').replace(/^Plano de Ação da Qualidade, item .+?\.(?=\s|$)(?:\s*Progresso em [\d/]+: \d+%\.)?\s*/, '').trim();
  return obs ? [{ quando: '', quem: '', texto: obs }] : [];
}

function passaFiltroReuniao(x) {
  const f = filtrosReuniao;
  if (f.origem && origemTipoDe(x.t, x.p) !== f.origem) return false;
  if (f.quem && !nomesDe(x.t.quem).includes(f.quem)) return false;
  if (f.tema) {
    const tm = temaDaTarefa(x.t, x.p);
    if (f.tema === '-' ? tm : (!tm || tm.id !== f.tema)) return false;
  }
  const s = situacaoDe(x.t);
  if (!f.situacoes[s]) return false;
  if (s === 'concluida' && f.concluidas !== 'todas') {
    const desde = somarDias(hojeISO(), -Number(f.concluidas));
    if ((x.t.feitaEm || '').slice(0, 10) < desde) return false;
  }
  return true;
}

function ordemItem(a, b) {
  const ia = itemDe(a.t), ib = itemDe(b.t);
  if (ia && ib) return ia.localeCompare(ib, 'pt-BR', { numeric: true });
  if (ia || ib) return ia ? -1 : 1;
  return (a.t.prazo || '9999').localeCompare(b.t.prazo || '9999') || String(a.t.criadaEm).localeCompare(String(b.t.criadaEm));
}

// Agrupa por tema, na ordem da prioridade (nota); "Sem tema" no fim
function gruposPorTema(lista) {
  const mapa = new Map();
  lista.forEach(x => {
    const tm = temaDaTarefa(x.t, x.p);
    const k = tm ? tm.id : '-';
    if (!mapa.has(k)) mapa.set(k, { tm, itens: [] });
    mapa.get(k).itens.push(x);
  });
  const ordem = temasOrdenados(estado.temas || []).map(tm => tm.id);
  return [...mapa.entries()]
    .sort(([a], [b]) => (a === '-' ? 1e6 : ordem.indexOf(a)) - (b === '-' ? 1e6 : ordem.indexOf(b)))
    .map(([, g]) => { g.itens.sort(ordemItem); return g; });
}

// Resumo por tema (como a aba "Resumo" da planilha): conta tudo da origem escolhida, menos canceladas
function resumoReuniao(base) {
  const linhas = gruposPorTema(base.filter(x => !estaCancelada(x.t))).map(g => {
    const c = { tm: g.tm, acoes: g.itens.length, concluida: 0, andamento: 0, aguardando: 0, naoIniciada: 0, atrasada: 0, soma: 0, comProg: 0 };
    g.itens.forEach(x => {
      c[situacaoDe(x.t)]++;
      const pg = progressoDe(x.t);
      if (pg !== null) { c.soma += pg; c.comProg++; }
    });
    return c;
  });
  const total = linhas.reduce((s, c) => {
    ['acoes', 'concluida', 'andamento', 'aguardando', 'naoIniciada', 'atrasada', 'soma', 'comProg'].forEach(k => { s[k] += c[k]; });
    return s;
  }, { tm: null, acoes: 0, concluida: 0, andamento: 0, aguardando: 0, naoIniciada: 0, atrasada: 0, soma: 0, comProg: 0 });
  return { linhas, total };
}

// ---------------------------------------------------------------------
// Ações do Plano de Ação de 04/12 que ainda não estão no sistema
// ---------------------------------------------------------------------
function chaveAcao(texto) { return classeDe(texto).slice(0, 60); }
function acoesPlanoFaltando() {
  const ja = new Set(todasTarefas().map(x => chaveAcao(x.t.oQueFazer)));
  // as tarefas de projetos que o perfil não vê também contam
  estado.projetos.forEach(p => p.b5_plano.forEach(t => ja.add(chaveAcao(t.oQueFazer))));
  return criarTarefasPlano().filter(t => !ja.has(chaveAcao(t.oQueFazer)));
}
function incluirAcoesPlano() {
  const novas = acoesPlanoFaltando();
  novas.forEach(t => estado.tarefas.push(t));
  if (estado.config) estado.config.planoVersao = VERSAO_PLANO;
  return novas.length;
}
// No modo navegador, completa sozinho uma única vez. No servidor é pelo botão da tela
// (assim duas pessoas abrindo ao mesmo tempo não criam ações repetidas).
function completarPlanoAutomatico() {
  if (modoServidor() || !estado.config || (estado.config.planoVersao || 0) >= VERSAO_PLANO) return;
  incluirAcoesPlano();
  salvar();
}

// ---------------------------------------------------------------------
// Tela
// ---------------------------------------------------------------------
function renderReuniao() {
  projetoAberto = null;
  document.body.dataset.tela = 'reuniao';
  const f = filtrosReuniao;
  const pessoas = pessoasConhecidas();
  if (f.quem && !pessoas.includes(f.quem)) f.quem = '';
  const faltam = acoesPlanoFaltando().length;
  const ed = podeEditar();
  $('#conteudo').innerHTML = `
    <section class="reuniao">
      <div class="cabecalho-tela">
        <div>
          <h1>Reunião do Comitê de Qualidade</h1>
          <p class="sub">Plano de ação para discutir na reunião: agrupado por tema, na ordem da prioridade. Toque numa ação para anotar o andamento, mudar o status ou o prazo.</p>
        </div>
        <div class="botoes-mural">
          <button class="botao-sec" data-acao="r-imprimir" data-ajuda="rImprimir">${icone('impressora') || ''} Imprimir</button>
        </div>
      </div>
      ${faltam && ed ? `<div class="reuniao-faltam" role="status">
        <p><strong>${faltam} ${faltam === 1 ? 'ação' : 'ações'} do Plano de Ação de 04/12 ainda não ${faltam === 1 ? 'está' : 'estão'} no sistema.</strong></p>
        <button class="botao" data-acao="r-incluir-plano">${icone('mais')} Incluir agora</button>
      </div>` : ''}
      <div class="reuniao-filtros">
        <div class="filtros-rapidos" role="group" aria-label="Origem" data-ajuda="tFiltroOrigem">
          <span class="rotulo-grupo">Origem</span>
          ${[['', 'Todos'], ['qualidade', 'Comitê Qualidade'], ['setor', 'Setor'], ['externo', 'Cliente/Terceiro']].map(([v, txt]) =>
            `<button type="button" class="chip-filtro ${f.origem === v ? 'ativo' : ''}" data-acao="r-origem" data-v="${v}" aria-pressed="${f.origem === v}">${f.origem === v ? icone('check') : ''}${esc(txt)}</button>`).join('')}
        </div>
        <div class="filtros-rapidos" role="group" aria-label="Situação" data-ajuda="rSituacao">
          <span class="rotulo-grupo">Situação</span>
          ${SITUACOES.map(([k, txt]) => `<button type="button" class="chip-filtro sit-${k} ${f.situacoes[k] ? 'ativo' : ''}" data-acao="r-situacao" data-v="${k}" aria-pressed="${!!f.situacoes[k]}">${f.situacoes[k] ? icone('check') : ''}${esc(txt)}</button>`).join('')}
        </div>
        <div class="filtros">
          <label class="filtro"><span>Responsável</span>
            <select id="rf-quem"><option value="">Todos</option>${pessoas.map(n => `<option ${f.quem === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <label class="filtro"><span>Tema</span>
            <select id="rf-tema"><option value="">Todos</option>${temasOrdenados(estado.temas || []).map(tm => `<option value="${tm.id}" ${f.tema === tm.id ? 'selected' : ''}>${esc(tm.nome)}</option>`).join('')}<option value="-" ${f.tema === '-' ? 'selected' : ''}>Sem tema</option></select></label>
          <label class="filtro" data-ajuda="rConcluidas"><span>Concluídas</span>
            <select id="rf-concluidas">${[['30', 'dos últimos 30 dias'], ['90', 'dos últimos 90 dias'], ['todas', 'todas']].map(([v, txt]) => `<option value="${v}" ${f.concluidas === v ? 'selected' : ''}>${txt}</option>`).join('')}</select></label>
        </div>
      </div>
      <div id="reuniao-corpo"></div>
      ${ed ? novaAcaoComiteHTML() : ''}
    </section>`;
  renderCorpoReuniao();
}

function renderCorpoReuniao() {
  const caixa = $('#reuniao-corpo');
  if (!caixa) return;
  const f = filtrosReuniao;
  const base = todasTarefas().filter(x => !f.origem || origemTipoDe(x.t, x.p) === f.origem);
  const lista = base.filter(passaFiltroReuniao);
  const { linhas, total } = resumoReuniao(base);
  const media = c => c.comProg ? Math.round(c.soma / c.comProg) + '%' : '—';
  const ed = podeEditar();
  const nomeOrigem = { '': 'Todas as origens', qualidade: 'Origem: Comitê Qualidade', setor: 'Origem: Setor', externo: 'Origem: Cliente/Terceiro' }[f.origem];
  const sits = SITUACOES.filter(([k]) => f.situacoes[k]).map(([, txt]) => txt).join(', ');
  caixa.innerHTML = `
    <p class="so-impressao">Emitido em ${fmtData(hojeISO())} por ${esc(quemSou())} · ${nomeOrigem} · Situação: ${esc(sits)}${f.quem ? ' · Responsável: ' + esc(f.quem) : ''}${f.tema ? ' · Tema: ' + esc(f.tema === '-' ? 'Sem tema' : (temaPorId(f.tema) || {}).nome || '') : ''}</p>
    <h2 class="reuniao-titulo-sec">Resumo por tema</h2>
    <div class="tabela-rolagem">
      <table class="tabela-reuniao resumo-reuniao">
        <thead><tr><th>Tema</th><th>Ações</th><th>Concluídas</th><th>Em andamento</th><th>Aguardando</th><th>Não iniciadas</th><th>Atrasadas</th><th>Progresso médio</th></tr></thead>
        <tbody>
          ${linhas.map(c => `<tr><td>${c.tm ? `${seloCor(corTema(c.tm))} ${esc(c.tm.nome)}` : 'Sem tema'}</td><td>${c.acoes}</td><td>${c.concluida}</td><td>${c.andamento}</td><td>${c.aguardando}</td><td>${c.naoIniciada}</td><td class="${c.atrasada ? 'num-alerta' : ''}">${c.atrasada}</td><td>${media(c)}</td></tr>`).join('')}
          <tr class="linha-total"><td>Total</td><td>${total.acoes}</td><td>${total.concluida}</td><td>${total.andamento}</td><td>${total.aguardando}</td><td>${total.naoIniciada}</td><td class="${total.atrasada ? 'num-alerta' : ''}">${total.atrasada}</td><td>${media(total)}</td></tr>
        </tbody>
      </table>
    </div>
    <h2 class="reuniao-titulo-sec">Plano de ação <span class="reuniao-conta">${lista.length} ${lista.length === 1 ? 'ação' : 'ações'}</span></h2>
    ${lista.length ? `<div class="tabela-rolagem">
      <table class="tabela-reuniao plano-reuniao">
        <thead><tr><th>Item</th><th>Ação</th><th>Responsável</th><th>Progresso</th><th>Prazo</th><th>Situação</th><th>Andamento / observações</th></tr></thead>
        ${gruposPorTema(lista).map(g => `
          <tbody>
            <tr class="linha-tema"><th colspan="7">${g.tm ? `${seloCor(corTema(g.tm))} ${esc(g.tm.nome.toUpperCase())}${notaTema(g.tm) !== null ? ` <span class="nota-tema">nota ${notaTema(g.tm)}</span>` : ''}` : 'SEM TEMA'} <span class="reuniao-conta">${g.itens.length}</span></th></tr>
            ${g.itens.map(x => linhaReuniaoHTML(x, ed)).join('')}
          </tbody>`).join('')}
      </table>
    </div>` : '<p class="vazio-msg">Nenhuma ação com estes filtros.</p>'}`;
}

function linhaReuniaoHTML({ t, p }, ed) {
  const s = situacaoDe(t);
  const pg = progressoDe(t);
  const and = andamentoDe(t);
  const origem = origemTipoDe(t, p) === 'qualidade' ? '' : `<span class="chip-origem">${esc(textoOrigem(t, p))}</span>`;
  const podeProg = ed && s !== 'concluida' && s !== 'cancelada';
  return `<tr class="sit-${s}">
    <td class="col-item">${esc(itemDe(t)) || '—'}</td>
    <td class="col-acao"><button class="botao-link link-acao" data-acao="r-abrir" data-id="${t.id}">${esc(t.oQueFazer)}</button>
      ${p ? `<span class="chip-origem">${esc(nomeProjetoCurto(p))}</span>` : ''}${origem}${ehUrgente(t) ? '<span class="chip-urgente">Urgente</span>' : ''}</td>
    <td class="col-quem">${esc(t.quem) || '—'}</td>
    <td class="col-prog">
      <span class="barra-prog" aria-hidden="true"><span style="width:${pg || 0}%"></span></span>
      ${podeProg ? `<select class="sel-prog" data-acao-prog="${t.id}" aria-label="Progresso de ${esc(t.oQueFazer.slice(0, 40))}">
          ${pg === null ? '<option value="">—</option>' : ''}${PASSOS_PROGRESSO.map(v => `<option value="${v}" ${pg === v ? 'selected' : ''}>${v}%</option>`).join('')}
          ${pg !== null && !PASSOS_PROGRESSO.includes(pg) ? `<option value="${pg}" selected>${pg}%</option>` : ''}
        </select><span class="so-impressao">${pg === null ? '—' : pg + '%'}</span>` : `<span class="prog-txt">${pg === null ? '—' : pg + '%'}</span>`}
    </td>
    <td class="col-prazo">${t.prazo ? fmtData(t.prazo) : '—'}</td>
    <td class="col-sit"><span class="selo-sit sit-${s}">${NOME_SITUACAO[s]}</span>${s === 'concluida' && t.feitaEm ? `<small>em ${fmtData(t.feitaEm.slice(0, 10))}</small>` : ''}${s === 'cancelada' && t.cancelada ? `<small>${esc(t.cancelada)}</small>` : ''}${s === 'aguardando' && t.aguardando ? `<small>${esc(t.aguardando)}</small>` : ''}</td>
    <td class="col-and">${and.map(a => `<p>${a.quando ? `<strong>${fmtData(String(a.quando).slice(0, 10))}${a.quem ? ' · ' + esc(a.quem) : ''}:</strong> ` : ''}${esc(a.texto.length > 280 ? a.texto.slice(0, 277) + '…' : a.texto)}</p>`).join('') || '—'}</td>
  </tr>`;
}

// Ação nova decidida na reunião: já nasce com origem Comitê Qualidade
function novaAcaoComiteHTML() {
  return `
    <form class="nova-acao-comite" id="form-acao-comite" data-ajuda="rNovaAcao">
      <h2 class="reuniao-titulo-sec">Nova ação decidida na reunião</h2>
      <div class="nova-acao-grade">
        <label class="campo campo-largo"><span class="rotulo">O que fazer</span>
          <input id="rc-texto" type="text" maxlength="300" placeholder="Comece com verbo. Ex.: Testar a borracha nova com água"></label>
        <label class="campo"><span class="rotulo">Responsável</span>
          <input id="rc-quem" type="text" list="lista-pessoas-reuniao" placeholder="Nome">
          <datalist id="lista-pessoas-reuniao">${pessoasConhecidas().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
        <label class="campo"><span class="rotulo">Prazo</span>
          <input id="rc-prazo" type="date" value="${somarDias(hojeISO(), 7)}"></label>
        <label class="campo"><span class="rotulo">Tema</span>
          <select id="rc-tema"><option value="">Sem tema</option>${temasOrdenados(temasAtivos()).map(tm => `<option value="${tm.id}" ${filtrosReuniao.tema === tm.id ? 'selected' : ''}>${esc(tm.nome)}</option>`).join('')}</select></label>
        <button class="botao" type="submit">${icone('mais')} Incluir ação</button>
      </div>
    </form>`;
}

function criarAcaoComite() {
  if (!podeEditar()) return;
  const texto = $('#rc-texto').value.trim();
  if (!texto) { $('#rc-texto').focus(); aviso('Escreva o que fazer.'); return; }
  const t = tarefaVazia();
  Object.assign(t, {
    oQueFazer: texto, quem: $('#rc-quem').value.trim(), prazo: $('#rc-prazo').value,
    tema: $('#rc-tema').value, categoria: 'Qualidade e reclamação',
    origemTipo: 'qualidade', progresso: 0
  });
  registrarTarefa(t, 'Criou a tarefa na reunião do Comitê de Qualidade');
  estado.tarefas.push(t);
  salvar();
  $('#rc-texto').value = '';
  renderCorpoReuniao();
  aviso('Ação incluída. Ela também aparece no Kanban de tarefas.');
  $('#rc-texto').focus();
}

function mudarProgresso(id, valor) {
  const a = acharTarefa(id);
  if (!a || !podeEditar()) return;
  const v = Number(valor);
  if (!PASSOS_PROGRESSO.includes(v) && !(v >= 0 && v <= 100)) return;
  a.t.progresso = v;
  if (v > 0 && a.t.status === 'A fazer') { a.t.status = 'Em andamento'; registrarTarefa(a.t, 'Mudou de "A fazer" para "Em andamento"'); }
  tocar(a.t);
  registrarTarefa(a.t, `Alterou o progresso: ${v}%`);
  salvar();
  renderCorpoReuniao();
}

// ---------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled || document.body.dataset.tela !== 'reuniao') return;
  const f = filtrosReuniao;
  switch (b.dataset.acao) {
    case 'r-origem': f.origem = b.dataset.v; renderReuniao(); break;
    case 'r-situacao': f.situacoes[b.dataset.v] = !f.situacoes[b.dataset.v]; renderReuniao(); break;
    case 'r-abrir': abrirTarefa(b.dataset.id); break;
    case 'r-imprimir': window.print(); break;
    case 'r-incluir-plano': {
      if (!podeEditar()) return;
      const n = incluirAcoesPlano();
      salvar();
      renderReuniao();
      aviso(n ? `${n} ${n === 1 ? 'ação incluída' : 'ações incluídas'} do Plano de Ação de 04/12.` : 'Nada a incluir: todas as ações já estão no sistema.');
      break;
    }
  }
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (document.body.dataset.tela !== 'reuniao') return;
  if (el.id === 'rf-quem') { filtrosReuniao.quem = el.value; renderCorpoReuniao(); return; }
  if (el.id === 'rf-tema') { filtrosReuniao.tema = el.value; renderCorpoReuniao(); return; }
  if (el.id === 'rf-concluidas') { filtrosReuniao.concluidas = el.value; renderCorpoReuniao(); return; }
  if (el.dataset.acaoProg && el.value !== '') mudarProgresso(el.dataset.acaoProg, el.value);
});

document.addEventListener('submit', ev => {
  if (ev.target.id !== 'form-acao-comite') return;
  ev.preventDefault();
  criarAcaoComite();
});
