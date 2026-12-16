// tarefas.js — Kanban de tarefas leves (o dia a dia da Engenharia).
// Uma tarefa pode estar ligada a um projeto (fica no bloco 5 da folha) ou ser "Rotina/Suporte".
// As tarefas de projeto moram em projeto.b5_plano; as de rotina em estado.tarefas.
// Carregado antes de app.js: usa as funções de app.js ($, esc, salvar, abrirModal...) só na hora em que é chamado.
'use strict';

const STATUS_TAREFA = ['A fazer', 'Em andamento', 'Aguardando terceiros', 'Feito'];
// Categorias tiradas do levantamento do Jira (projeto ENG, 16/12/2026)
const CATEGORIAS = [
  'Qualidade e reclamação', 'Pedido especial', 'Desenho e ajuste', 'Suporte à linha', 'Melhoria',
  'P&D e testes', 'Cadastro e estrutura', 'Instrução de trabalho', 'Fornecedor e compras', 'Reunião e rotina', 'Outros'
];
// Priorização colorida pedida pelo Diretor Industrial
const PRIORIDADES = [
  ['', 'Normal (sem cor)'],
  ['vermelha', 'Vermelha · urgente'],
  ['laranja', 'Laranja · alta'],
  ['amarela', 'Amarela · média']
];
const ORDEM_PRIORIDADE = { vermelha: 0, laranja: 1, amarela: 2, '': 3 };
const DIAS_PARADA = 15;        // sem nenhuma mudança há mais que isso = "parada"
const PRAZO_PADRAO = 7;        // prazo sugerido para tarefa nova (dias)
const DIAS_FEITO_VISIVEL = 14; // a coluna Feito mostra só as recentes
const ROTINA = 'rotina';
const CHAVE_ULTIMOS = 'folhaSI.tarefaUltimos';
const PESSOAS_PADRAO = ['André', 'Marcos', 'Gustavo', 'Arthur'];

const filtrosTarefa = { quem: '', projeto: '', busca: '', soAlertas: false };
let feitoCompleto = false;
let tarefaArrastada = null;
let tarefaAberta = null;   // id da tarefa no painel

// ---------------------------------------------------------------------
// Modelo
// ---------------------------------------------------------------------
function novoIdTarefa() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function somarDias(iso, dias) { const d = dataDeISO(iso); d.setDate(d.getDate() + dias); return isoDe(d); }
function diasEntre(isoA, isoB) { return Math.round((dataDeISO(isoB) - dataDeISO(isoA)) / 86400000); }

function tarefaVazia() {
  const agora = new Date().toISOString();
  return {
    id: novoIdTarefa(), oQueFazer: '', quem: '', prazo: '', status: 'A fazer',
    categoria: '', prioridade: '', aguardando: '', obs: '',
    criadaEm: agora, atualizadaEm: agora, feitaEm: '', historico: []
  };
}

// Completa uma tarefa (ou ação antiga do bloco 5) com os campos novos, sem mudar o que existe.
function completarTarefa(t) {
  if (!t || typeof t !== 'object') t = {};
  const m = tarefaVazia();
  m.criadaEm = ''; m.atualizadaEm = '';   // não inventa datas para ação antiga
  for (const k of Object.keys(m)) if (t[k] === undefined || t[k] === null) t[k] = m[k];
  if (!Array.isArray(t.historico)) t.historico = [];
  if (!STATUS_TAREFA.includes(t.status)) t.status = 'A fazer';
  if (vazio(t.id)) t.id = novoIdTarefa();
  return t;
}

// Todas as tarefas visíveis ao perfil: [{ t, p }] (p = projeto ou null para Rotina/Suporte)
function todasTarefas() {
  const lista = estado.tarefas.map(t => ({ t, p: null }));
  estado.projetos.filter(visivel).forEach(p => p.b5_plano.forEach(t => lista.push({ t, p })));
  return lista;
}
function acharTarefa(id) {
  let i = estado.tarefas.findIndex(t => t.id === id);
  if (i >= 0) return { t: estado.tarefas[i], p: null, lista: estado.tarefas, i };
  for (const p of estado.projetos) {
    i = p.b5_plano.findIndex(t => t.id === id);
    if (i >= 0) return { t: p.b5_plano[i], p, lista: p.b5_plano, i };
  }
  return null;
}

function pessoasConhecidas() {
  const s = new Set(PESSOAS_PADRAO);
  estado.projetos.forEach(p => { if (!vazio(p.responsavel)) s.add(p.responsavel.trim()); p.b5_plano.forEach(t => !vazio(t.quem) && s.add(t.quem.trim())); });
  estado.tarefas.forEach(t => !vazio(t.quem) && s.add(t.quem.trim()));
  return [...s].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
function projetosAbertos() {
  return estado.projetos.filter(visivel)
    .filter(p => !(p.etapaAtual === 5 && p.etapas[5].status === 'Concluída'))
    .sort((a, b) => a.numero.localeCompare(b.numero));
}
function nomeProjetoCurto(p) { return p ? `${p.numero} · ${p.nome || 'Projeto sem nome'}` : 'Rotina/Suporte'; }

function lerUltimos() {
  try { return JSON.parse(localStorage.getItem(CHAVE_ULTIMOS)) || {}; } catch (e) { return {}; }
}
function gravarUltimos(u) { try { localStorage.setItem(CHAVE_ULTIMOS, JSON.stringify(u)); } catch (e) { /* ignora */ } }

function registrarTarefa(t, oQue) {
  t.historico.unshift({ quem: perfil, quando: new Date().toISOString(), oQue });
  if (t.historico.length > 50) t.historico.length = 50;
}
function tocar(t) { t.atualizadaEm = new Date().toISOString(); }

// ---------------------------------------------------------------------
// Alertas
// ---------------------------------------------------------------------
function alertasTarefa(t) {
  const a = [];
  if (t.status === 'Feito') return a;
  const hoje = hojeISO();
  if (!vazio(t.prazo) && t.prazo < hoje) {
    const n = diasEntre(t.prazo, hoje);
    a.push({ chave: 'tAlertaPrazo', texto: `Prazo vencido há ${n} ${n === 1 ? 'dia' : 'dias'}` });
  }
  if (!vazio(t.atualizadaEm)) {
    const n = diasEntre(t.atualizadaEm.slice(0, 10), hoje);
    if (n > DIAS_PARADA) {
      a.push(t.status === 'Aguardando terceiros'
        ? { chave: 'tAlertaParada', texto: `Esperando há ${n} dias: cobrar` }
        : { chave: 'tAlertaParada', texto: `Parada há ${n} dias` });
    }
  }
  return a;
}

// ---------------------------------------------------------------------
// Tela
// ---------------------------------------------------------------------
function renderTarefas() {
  projetoAberto = null;
  document.body.dataset.tela = 'tarefas';
  const ed = podeEditar();
  const u = lerUltimos();
  const pessoas = pessoasConhecidas();
  const abertos = projetosAbertos();
  if (filtrosTarefa.projeto && filtrosTarefa.projeto !== ROTINA && !abertos.concat(estado.projetos.filter(visivel)).some(p => p.id === filtrosTarefa.projeto)) filtrosTarefa.projeto = '';
  const projUlt = u.projeto === ROTINA || abertos.some(p => p.id === u.projeto) ? u.projeto : ROTINA;
  const opcoesProjeto = (sel, comTodos) => `
    ${comTodos ? `<option value="" ${sel === '' ? 'selected' : ''}>Todos</option>` : ''}
    <option value="${ROTINA}" ${sel === ROTINA ? 'selected' : ''}>Rotina/Suporte</option>
    ${(comTodos ? estado.projetos.filter(visivel).sort((a, b) => a.numero.localeCompare(b.numero)) : abertos)
      .map(p => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(nomeProjetoCurto(p))}</option>`).join('')}`;

  $('#conteudo').innerHTML = `
    <section class="tarefas">
      <div class="barra-titulo">
        <div>
          <h1>Kanban de tarefas</h1>
          <p class="sub">O dia a dia da Engenharia. ${ed ? 'Arraste a tarefa para mudar o status. No celular, toque na tarefa.' : 'Toque numa tarefa para ver os detalhes.'}
            Projetos grandes ficam no <a href="#/mural">Mural de projetos</a>.</p>
        </div>
      </div>

      ${ed ? `
      <form id="nova-tarefa" class="nova-tarefa" autocomplete="off" aria-label="Nova tarefa">
        <label class="campo nt-titulo" data-ajuda="tTitulo"><span class="rotulo">Nova tarefa: o que fazer?</span>
          <input id="nt-titulo" type="text" placeholder="Comece com verbo. Ex.: Ajustar desenho do bagageiro 7.5" required maxlength="200"></label>
        <label class="campo" data-ajuda="tQuem"><span class="rotulo">Quem</span>
          <input id="nt-quem" type="text" list="lista-pessoas" value="${esc(u.quem || '')}" placeholder="Nome"></label>
        <label class="campo" data-ajuda="tProjeto"><span class="rotulo">Projeto</span>
          <select id="nt-projeto">${opcoesProjeto(projUlt, false)}</select></label>
        <label class="campo" data-ajuda="tPrazo"><span class="rotulo">Prazo</span>
          <input id="nt-prazo" type="date" value="${somarDias(hojeISO(), PRAZO_PADRAO)}"></label>
        <label class="campo nt-opcional" data-ajuda="tCategoria"><span class="rotulo">Categoria</span>
          <select id="nt-categoria"><option value="">(escolher depois)</option>${CATEGORIAS.map(c => `<option ${u.categoria === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="campo nt-opcional" data-ajuda="tPrioridade"><span class="rotulo">Prioridade</span>
          <select id="nt-prioridade">${PRIORIDADES.map(([v, txt]) => `<option value="${v}">${esc(txt)}</option>`).join('')}</select></label>
        <div class="nt-botoes">
          <button type="submit" class="botao" data-ajuda="tCriar">${icone('mais')} Criar tarefa</button>
          <button type="button" class="botao-sec" data-acao="t-ja-fiz" data-ajuda="tJaFiz">${icone('check')} Já fiz</button>
        </div>
      </form>
      <datalist id="lista-pessoas">${pessoas.map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}

      <div class="filtros">
        <label class="filtro" data-ajuda="tFiltroQuem"><span>Quem</span>
          <select id="tf-quem"><option value="">Todos</option>${pessoas.map(n => `<option ${filtrosTarefa.quem === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="filtro" data-ajuda="tFiltroProjeto"><span>Projeto</span>
          <select id="tf-projeto">${opcoesProjeto(filtrosTarefa.projeto, true)}</select></label>
        <label class="filtro filtro-busca" data-ajuda="tBusca"><span>Buscar</span>
          <span class="busca-caixa">${icone('busca')}<input id="tf-busca" type="search" placeholder="Palavra da tarefa" value="${esc(filtrosTarefa.busca)}"></span></label>
        <label class="campo-check filtro-check" data-ajuda="tSoAlertas"><input id="tf-alertas" type="checkbox" ${filtrosTarefa.soAlertas ? 'checked' : ''}><span>Só com alerta</span></label>
      </div>
      <div id="resumo-tarefas" class="resumo-tarefas" role="status"></div>
      <div class="quadro quadro-tarefas" id="quadro-tarefas"></div>
    </section>`;
  renderQuadroTarefas();
}

function passaFiltroTarefa({ t, p }) {
  const f = filtrosTarefa;
  if (f.quem && (t.quem || '').trim() !== f.quem) return false;
  if (f.projeto === ROTINA && p) return false;
  if (f.projeto && f.projeto !== ROTINA && (!p || p.id !== f.projeto)) return false;
  if (f.soAlertas && !alertasTarefa(t).length) return false;
  if (f.busca) {
    const termo = classeDe(f.busca).replace(/-/g, ' ').trim();
    const alvo = classeDe([t.oQueFazer, t.quem, t.categoria, t.aguardando, t.obs, p ? p.numero + ' ' + p.nome : 'rotina suporte'].join(' ')).replace(/-/g, ' ');
    if (termo && !alvo.includes(termo)) return false;
  }
  return true;
}

function ordenarTarefas(a, b) {
  const pa = ORDEM_PRIORIDADE[a.t.prioridade] ?? 3, pb = ORDEM_PRIORIDADE[b.t.prioridade] ?? 3;
  if (pa !== pb) return pa - pb;
  const va = alertasTarefa(a.t).length, vb = alertasTarefa(b.t).length;
  if (va !== vb) return vb - va;
  const xa = a.t.prazo || '9999', xb = b.t.prazo || '9999';
  if (xa !== xb) return xa < xb ? -1 : 1;
  return (a.t.criadaEm || '') < (b.t.criadaEm || '') ? -1 : 1;
}

function renderQuadroTarefas() {
  if (!$('#quadro-tarefas')) return;
  const todas = todasTarefas();
  const lista = todas.filter(passaFiltroTarefa);
  const limiteFeito = somarDias(hojeISO(), -DIAS_FEITO_VISIVEL);
  let h = '';
  for (const st of STATUS_TAREFA) {
    let col = lista.filter(x => x.t.status === st);
    if (st === 'Feito') col.sort((a, b) => (b.t.feitaEm || '').localeCompare(a.t.feitaEm || ''));
    else col.sort(ordenarTarefas);
    const total = col.length;
    let rodape = '';
    if (st === 'Feito' && !feitoCompleto) {
      const recentes = col.filter(x => (x.t.feitaEm || '').slice(0, 10) >= limiteFeito);
      if (recentes.length < total) rodape = `<button class="botao-link" data-acao="t-feito-todas">Mostrar todas as feitas (${total})</button>`;
      col = recentes;
    } else if (st === 'Feito' && total) {
      rodape = `<button class="botao-link" data-acao="t-feito-todas">Mostrar só as dos últimos ${DIAS_FEITO_VISIVEL} dias</button>`;
    }
    h += `
      <div class="coluna coluna-tarefa st-${classeDe(st)}" data-status="${st}">
        <div class="coluna-cab" data-ajuda="tCol-${classeDe(st)}">
          <span class="coluna-nome">${st}</span>
          <span class="coluna-qtd" aria-label="${total} tarefas">${total}</span>
        </div>
        <div class="coluna-cartoes">
          ${col.map(cartaoTarefaHTML).join('') || `<p class="coluna-vazia">${st === 'Feito' && total ? '' : 'Nenhuma tarefa'}</p>`}
          ${rodape}
        </div>
      </div>`;
  }
  $('#quadro-tarefas').innerHTML = h;

  const abertas = todas.filter(x => x.t.status !== 'Feito');
  const vencidas = abertas.filter(x => alertasTarefa(x.t).some(a => a.chave === 'tAlertaPrazo')).length;
  const paradas = abertas.filter(x => alertasTarefa(x.t).some(a => a.chave === 'tAlertaParada')).length;
  const filtrado = Object.values(filtrosTarefa).some(Boolean);
  $('#resumo-tarefas').innerHTML = `
    <span><strong>${abertas.length}</strong> ${abertas.length === 1 ? 'aberta' : 'abertas'}</span>
    <span class="${vencidas ? 'resumo-alerta' : ''}">${icone('alerta')} <strong>${vencidas}</strong> com prazo vencido</span>
    <span class="${paradas ? 'resumo-atencao' : ''}">${icone('relogio')} <strong>${paradas}</strong> parada${paradas === 1 ? '' : 's'} há mais de ${DIAS_PARADA} dias</span>
    ${filtrado ? `<span class="resumo-filtro">Mostrando ${lista.length} de ${todas.length} · <button class="botao-link" data-acao="t-limpar-filtros">Limpar filtros</button></span>` : ''}`;
}

function cartaoTarefaHTML({ t, p }) {
  const al = alertasTarefa(t);
  const pri = PRIORIDADES.find(([v]) => v === t.prioridade);
  return `
    <article class="cartao-tarefa ${t.prioridade ? 'pri-' + t.prioridade : ''} ${t.status === 'Feito' ? 'feita' : ''}" data-tid="${t.id}"
             draggable="${podeEditar()}" tabindex="0" aria-label="Tarefa: ${esc(t.oQueFazer || 'sem título')}. ${esc(t.status)}. Abrir detalhes">
      <div class="cartao-topo">
        <span class="selo ${p ? 'selo-projeto' : 'selo-rotina'}" title="${esc(nomeProjetoCurto(p))}">${p ? esc(p.numero) : 'Rotina/Suporte'}</span>
        ${t.prioridade ? `<span class="selo selo-pri pri-${t.prioridade}">${esc(pri[1].split(' · ')[0])}</span>` : ''}
      </div>
      <h3 class="cartao-nome">${esc(t.oQueFazer || 'Tarefa sem título')}</h3>
      <div class="cartao-info">
        <span>${icone('usuario')} ${esc(t.quem || 'Sem responsável')}</span>
        <span>${icone('calendario')} ${t.status === 'Feito' && t.feitaEm ? 'Feita em ' + fmtData(t.feitaEm.slice(0, 10)) : t.prazo ? fmtData(t.prazo) : 'Sem prazo'}</span>
      </div>
      ${t.categoria ? `<span class="etiqueta etiqueta-cat">${esc(t.categoria)}</span>` : ''}
      ${t.status === 'Aguardando terceiros' && t.aguardando ? `<div class="cartao-aguardando">${icone('relogio')} ${esc(t.aguardando)}</div>` : ''}
      ${al.length ? `<ul class="alertas">${al.map(a => `<li class="alerta alerta-${a.chave}">${icone('alerta')} ${esc(a.texto)}</li>`).join('')}</ul>` : ''}
    </article>`;
}

// ---------------------------------------------------------------------
// Criar, mover, editar
// ---------------------------------------------------------------------
function criarTarefa(jaFeita) {
  if (!podeEditar()) return;
  const tit = $('#nt-titulo');
  const titulo = tit.value.trim();
  if (!titulo) {
    tit.focus();
    aviso('Escreva o que fazer. Os outros campos já vêm preenchidos.');
    return;
  }
  const t = tarefaVazia();
  t.oQueFazer = titulo;
  t.quem = $('#nt-quem').value.trim();
  t.prazo = $('#nt-prazo').value;
  t.categoria = $('#nt-categoria').value;
  t.prioridade = $('#nt-prioridade').value;
  const destino = $('#nt-projeto').value;
  if (jaFeita) { t.status = 'Feito'; t.feitaEm = t.criadaEm; if (vazio(t.prazo) || t.prazo > hojeISO()) t.prazo = hojeISO(); }
  registrarTarefa(t, jaFeita ? 'Registrou a tarefa já feita' : 'Criou a tarefa');
  const p = destino === ROTINA ? null : proj(destino);
  if (p) {
    p.b5_plano.push(t);
    registrar(p, `Criou a tarefa "${titulo.slice(0, 50)}" no Kanban`);
  } else {
    estado.tarefas.push(t);
  }
  gravarUltimos({ quem: t.quem, projeto: p ? p.id : ROTINA, categoria: t.categoria });
  salvar();
  // Limpa só o título: o resto fica para a próxima tarefa (criar várias seguidas)
  tit.value = '';
  $('#nt-prioridade').value = '';
  renderQuadroTarefas();
  atualizarListaPessoas();
  tit.focus();
  const c = document.querySelector(`[data-tid="${t.id}"]`);
  if (c) { c.classList.add('pulsar'); setTimeout(() => c.classList.remove('pulsar'), 2200); }
  aviso(jaFeita ? `Registrada como feita: ${titulo}` : `Tarefa criada: ${titulo}`);
}
function atualizarListaPessoas() {
  const dl = $('#lista-pessoas');
  if (dl) dl.innerHTML = pessoasConhecidas().map(n => `<option value="${esc(n)}">`).join('');
}

function mudarStatus(achado, novo) {
  const { t, p } = achado;
  if (t.status === novo) return false;
  const antes = t.status;
  t.status = novo;
  t.feitaEm = novo === 'Feito' ? new Date().toISOString() : '';
  tocar(t);
  registrarTarefa(t, `Mudou de "${antes}" para "${novo}"`);
  if (p && novo === 'Feito') registrar(p, `Concluiu a tarefa "${t.oQueFazer.slice(0, 50)}"`);
  salvar();
  return true;
}

function moverTarefa(id, novo) {
  const a = acharTarefa(id);
  if (!a || !podeEditar() || !mudarStatus(a, novo)) return;
  renderQuadroTarefas();
  if (novo === 'Aguardando terceiros' && vazio(a.t.aguardando)) {
    abrirTarefa(id, 'tp-aguardando');
    aviso('Anote de quem a tarefa depende, para saber quem cobrar.');
  } else {
    aviso(`"${a.t.oQueFazer.slice(0, 60)}" → ${novo}`);
  }
}

function abrirTarefa(id, focoId) {
  const a = acharTarefa(id);
  if (!a || (a.p && !visivel(a.p))) return;
  tarefaAberta = id;
  const { t, p } = a;
  const ed = podeEditar();
  const dis = ed ? '' : 'disabled';
  const projSel = p ? p.id : ROTINA;
  const opcoesP = projetosAbertos();
  if (p && !opcoesP.includes(p)) opcoesP.unshift(p);
  const corpo = `
    <div class="painel-tarefa">
      <span class="rotulo rotulo-status" data-ajuda="tStatus">Status ${icone('info')}</span>
      <div class="status-botoes" role="group" aria-label="Status da tarefa">
        ${STATUS_TAREFA.map(s => `<button type="button" class="status-botao st-${classeDe(s)} ${t.status === s ? 'ativo' : ''}" data-acao="t-status" data-status="${s}" aria-pressed="${t.status === s}" ${dis}>${t.status === s ? icone('check') : ''} ${s}</button>`).join('')}
      </div>
      <label class="campo" data-ajuda="tTitulo"><span class="rotulo">O que fazer</span>
        <textarea id="tp-oQueFazer" data-t="oQueFazer" rows="2" ${dis}>${esc(t.oQueFazer)}</textarea></label>
      <div class="grade-2">
        <label class="campo" data-ajuda="tQuem"><span class="rotulo">Quem</span>
          <input id="tp-quem" data-t="quem" type="text" list="lista-pessoas-painel" value="${esc(t.quem)}" ${dis}></label>
        <label class="campo" data-ajuda="tPrazo"><span class="rotulo">Prazo</span>
          <input id="tp-prazo" data-t="prazo" type="date" value="${esc(t.prazo)}" ${dis}></label>
        <label class="campo" data-ajuda="tCategoria"><span class="rotulo">Categoria</span>
          <select id="tp-categoria" data-t="categoria" ${dis}><option value="">(sem categoria)</option>${CATEGORIAS.map(c => `<option ${t.categoria === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="campo" data-ajuda="tPrioridade"><span class="rotulo">Prioridade</span>
          <select id="tp-prioridade" data-t="prioridade" ${dis}>${PRIORIDADES.map(([v, txt]) => `<option value="${v}" ${t.prioridade === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></label>
      </div>
      <label class="campo" data-ajuda="tProjeto"><span class="rotulo">Projeto</span>
        <select id="tp-projeto" ${dis}>
          <option value="${ROTINA}" ${projSel === ROTINA ? 'selected' : ''}>Rotina/Suporte</option>
          ${opcoesP.map(x => `<option value="${x.id}" ${projSel === x.id ? 'selected' : ''}>${esc(nomeProjetoCurto(x))}</option>`).join('')}
        </select></label>
      ${p ? `<p class="painel-link"><a href="#/projeto/${p.id}" data-acao="t-abrir-folha" data-id="${p.id}">${icone('seta')} Abrir a folha do projeto (esta tarefa está no bloco 5)</a></p>` : ''}
      <label class="campo" data-ajuda="tAguardando"><span class="rotulo">Aguardando quem ou o quê?</span>
        <input id="tp-aguardando" data-t="aguardando" type="text" value="${esc(t.aguardando)}" placeholder="Ex.: Fornecedor da borracha: amostra" ${dis}></label>
      <label class="campo" data-ajuda="tObs"><span class="rotulo">Observações</span>
        <textarea id="tp-obs" data-t="obs" rows="3" placeholder="Detalhes, link da pasta ou da foto" ${dis}>${esc(t.obs)}</textarea></label>
      <datalist id="lista-pessoas-painel">${pessoasConhecidas().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <details class="painel-historico" data-ajuda="tHistorico"><summary>Histórico da tarefa${t.criadaEm ? ` · criada em ${esc(fmtDataHora(t.criadaEm))}` : ''}</summary>
        ${t.historico.length ? `<ul>${t.historico.map(hh => `<li><span>${esc(fmtDataHora(hh.quando))}</span> ${esc(hh.quem)} · ${esc(hh.oQue)}</li>`).join('')}</ul>` : '<p>Sem registros.</p>'}
      </details>
    </div>`;
  const botoes = ed ? `<button class="botao-sec botao-excluir" data-acao="t-excluir">${icone('lixeira')} Excluir</button><span class="rodape-salvo">${icone('check')} Salva sozinho</span>` : '';
  abrirModal('Tarefa', corpo, botoes, focoId ? '#' + focoId : '.status-botao.ativo');
}

function fecharTarefa() {
  tarefaAberta = null;
  if (document.body.dataset.tela === 'tarefas') renderQuadroTarefas();
}

// Muda a tarefa de lugar: Rotina/Suporte <-> bloco 5 de um projeto
function trocarProjeto(id, destino) {
  const a = acharTarefa(id);
  if (!a) return;
  const novoP = destino === ROTINA ? null : proj(destino);
  if ((a.p ? a.p.id : ROTINA) === (novoP ? novoP.id : ROTINA)) return;
  a.lista.splice(a.i, 1);
  if (novoP) novoP.b5_plano.push(a.t); else estado.tarefas.push(a.t);
  tocar(a.t);
  registrarTarefa(a.t, `Mudou para ${nomeProjetoCurto(novoP)}`);
  if (a.p) registrar(a.p, `Tirou a tarefa "${a.t.oQueFazer.slice(0, 50)}" do projeto`);
  if (novoP) registrar(novoP, `Recebeu a tarefa "${a.t.oQueFazer.slice(0, 50)}" do Kanban`);
  salvar();
  abrirTarefa(id);
}

// ---------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------
document.addEventListener('submit', ev => {
  if (ev.target.id !== 'nova-tarefa') return;
  ev.preventDefault();
  criarTarefa(false);
});

document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'tf-busca') { filtrosTarefa.busca = el.value; renderQuadroTarefas(); return; }
  if (!el.dataset.t || !tarefaAberta || !podeEditar()) return;
  const a = acharTarefa(tarefaAberta);
  if (!a) return;
  a.t[el.dataset.t] = el.value;
  tocar(a.t);
  salvar();
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'tf-quem') { filtrosTarefa.quem = el.value; renderQuadroTarefas(); return; }
  if (el.id === 'tf-projeto') { filtrosTarefa.projeto = el.value; renderQuadroTarefas(); return; }
  if (el.id === 'tf-alertas') { filtrosTarefa.soAlertas = el.checked; renderQuadroTarefas(); return; }
  if (!tarefaAberta || !podeEditar()) return;
  if (el.id === 'tp-projeto') { trocarProjeto(tarefaAberta, el.value); return; }
  if (el.dataset.t) {
    const a = acharTarefa(tarefaAberta);
    if (!a) return;
    const nomes = { oQueFazer: 'o texto', quem: 'quem', prazo: 'o prazo', categoria: 'a categoria', prioridade: 'a prioridade', aguardando: 'de quem depende', obs: 'as observações' };
    registrarTarefa(a.t, `Alterou ${nomes[el.dataset.t] || el.dataset.t}${['quem', 'prazo', 'categoria', 'prioridade'].includes(el.dataset.t) && el.value ? ': ' + (el.dataset.t === 'prazo' ? fmtData(el.value) : el.value) : ''}`);
    salvar();
  }
});

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (b && b.disabled) return;
  if (!b) {
    const c = ev.target.closest('.cartao-tarefa');
    if (c) abrirTarefa(c.dataset.tid);
    return;
  }
  switch (b.dataset.acao) {
    case 't-ja-fiz': criarTarefa(true); break;
    case 't-feito-todas': feitoCompleto = !feitoCompleto; renderQuadroTarefas(); break;
    case 't-limpar-filtros':
      Object.assign(filtrosTarefa, { quem: '', projeto: '', busca: '', soAlertas: false });
      renderTarefas();
      break;
    case 't-status': {
      if (!tarefaAberta || !podeEditar()) break;
      const a = acharTarefa(tarefaAberta);
      const novo = b.dataset.status;
      if (a && mudarStatus(a, novo)) {
        abrirTarefa(tarefaAberta, novo === 'Aguardando terceiros' && vazio(a.t.aguardando) ? 'tp-aguardando' : null);
        aviso(`Status: ${novo}`);
      }
      break;
    }
    case 't-abrir-folha': ev.preventDefault(); tarefaAberta = null; fecharModal(); abrirProjeto(b.dataset.id); break;
    case 't-excluir':
      b.dataset.acao = 't-excluir-confirmar';
      b.classList.add('botao-perigo', 'botao');
      b.classList.remove('botao-sec');
      b.innerHTML = `${icone('lixeira')} Confirmar exclusão`;
      break;
    case 't-excluir-confirmar': {
      const a = acharTarefa(tarefaAberta);
      if (!a || !podeEditar()) break;
      a.lista.splice(a.i, 1);
      if (a.p) registrar(a.p, `Excluiu a tarefa "${a.t.oQueFazer.slice(0, 50)}"`);
      salvar();
      tarefaAberta = null;
      fecharModal();
      renderQuadroTarefas();
      aviso('Tarefa excluída.');
      break;
    }
  }
});

// Ao fechar o painel (botão, Esc ou clique fora), redesenha o quadro com as mudanças
new MutationObserver(() => {
  const m = document.getElementById('modal');
  if (m && m.hidden && tarefaAberta) fecharTarefa();
}).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['hidden'] });

document.addEventListener('keydown', ev => {
  const c = ev.target.closest && ev.target.closest('.cartao-tarefa');
  if (c && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); abrirTarefa(c.dataset.tid); }
});

// Arrastar e soltar (computador). No celular, o painel da tarefa tem os botões de status.
document.addEventListener('dragstart', ev => {
  const c = ev.target.closest && ev.target.closest('.cartao-tarefa');
  if (!c) return;
  if (!podeEditar()) { ev.preventDefault(); return; }
  tarefaArrastada = c.dataset.tid;
  ev.dataTransfer.effectAllowed = 'move';
  ev.dataTransfer.setData('text/plain', tarefaArrastada);
  c.classList.add('arrastando');
  esconderBalao();
});
document.addEventListener('dragend', () => {
  tarefaArrastada = null;
  $$('.cartao-tarefa.arrastando').forEach(c => c.classList.remove('arrastando'));
  $$('.coluna-tarefa.alvo').forEach(c => c.classList.remove('alvo'));
});
document.addEventListener('dragover', ev => {
  const col = ev.target.closest && ev.target.closest('.coluna-tarefa');
  if (!col || !tarefaArrastada) return;
  ev.preventDefault();
  $$('.coluna-tarefa.alvo').forEach(c => c !== col && c.classList.remove('alvo'));
  col.classList.add('alvo');
});
document.addEventListener('drop', ev => {
  const col = ev.target.closest && ev.target.closest('.coluna-tarefa');
  if (!col || !tarefaArrastada) return;
  ev.preventDefault();
  col.classList.remove('alvo');
  const id = tarefaArrastada;
  tarefaArrastada = null;
  moverTarefa(id, col.dataset.status);
});
