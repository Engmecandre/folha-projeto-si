// gtd.js — Princípios do "Getting Things Done" no Kanban:
// caixa de entrada (anotar agora, decidir depois), "Algum dia / talvez", próximas ações
// (tarefa que depende de outra fica em "Depois") e replanejamento sem bagunça
// (cancelar com motivo, substituir, dividir, promover a projeto).
// Carregado depois de temas.js e antes de app.js.
'use strict';

// ---------------------------------------------------------------------
// Situação da tarefa
// ---------------------------------------------------------------------
function estaCancelada(t) { return !vazio(t.canceladaEm); }
function tarefasAtivas() { return todasTarefas().filter(x => !estaCancelada(x.t)); }
function predecessora(t) {
  if (vazio(t.dependeDe)) return null;
  const a = acharTarefa(t.dependeDe);
  return a && !estaCancelada(a.t) ? a : null;
}
// Tarefa em "Depois": espera outra que ainda não está feita
function estaBloqueada(t) {
  if (t.status === 'Feito' || estaCancelada(t)) return false;
  const a = predecessora(t);
  return !!a && a.t.status !== 'Feito';
}
// Tarefas que esperam esta
function dependentes(id) { return tarefasAtivas().filter(x => x.t.dependeDe === id); }

// Quando uma tarefa é feita, as que esperavam por ela aparecem sozinhas em "A fazer"
function avisarLiberadas(t) {
  if (t.status !== 'Feito') return;
  const lib = dependentes(t.id).filter(x => x.t.status !== 'Feito');
  if (!lib.length) return;
  lib.forEach(x => { tocar(x.t); registrarTarefa(x.t, `Liberada: "${t.oQueFazer.slice(0, 50)}" foi concluída`); });
  setTimeout(() => aviso(`Liberada${lib.length > 1 ? 's' : ''} para fazer: ${lib.map(x => `"${x.t.oQueFazer.slice(0, 50)}" (${x.t.quem || 'sem responsável'})`).join(', ')}`), 900);
}

// Opções para "Depende de": tarefas abertas do mesmo projeto ou, sem projeto, do mesmo tema. Evita voltas (A espera B que espera A).
function opcoesDependencia(t, p) {
  const tm = temaDaTarefa(t, p);
  const criaVolta = (outra) => {
    let x = outra, passos = 0;
    while (x && passos++ < 50) { if (x.id === t.id) return true; const a = vazio(x.dependeDe) ? null : acharTarefa(x.dependeDe); x = a ? a.t : null; }
    return false;
  };
  return tarefasAtivas().filter(x => x.t.id !== t.id && (x.t.status !== 'Feito' || x.t.id === t.dependeDe))
    .filter(x => p ? x.p === p : (!x.p && tm && temaDaTarefa(x.t, x.p) === tm))
    .filter(x => !criaVolta(x.t));
}

// Projeto aberto sem nenhuma tarefa liberada = projeto parado (alerta no Mural)
function projetoSemProximaAcao(p) {
  if (p.etapaAtual === 5 && p.etapas[5].status === 'Concluída') return false;
  return !p.b5_plano.some(t => t.status !== 'Feito' && !estaCancelada(t) && !estaBloqueada(t));
}
function progressoPlano(p) {
  const validas = p.b5_plano.filter(t => !estaCancelada(t));
  const feitas = validas.filter(t => t.status === 'Feito').length;
  return { feitas, total: validas.length, pct: validas.length ? Math.round(100 * feitas / validas.length) : 0 };
}

// ---------------------------------------------------------------------
// Caixa de entrada e "Algum dia / talvez"
// ---------------------------------------------------------------------
function anotarNaEntrada() {
  if (!podeEditar()) return;
  const tit = $('#nt-titulo');
  const texto = tit.value.trim();
  if (!texto) { tit.focus(); aviso('Escreva o que surgiu. Você decide o resto depois.'); return; }
  estado.entrada.push({ id: novoIdTarefa(), texto, quem: $('#nt-quem').value.trim(), criadaEm: new Date().toISOString() });
  salvar();
  tit.value = '';
  if ($('#nt-parecidas')) $('#nt-parecidas').innerHTML = '';
  renderEntrada();
  tit.focus();
  aviso('Anotado na caixa de entrada. Decida depois: tarefa, "Já fiz", "Algum dia" ou excluir.');
}

function renderEntrada() {
  const caixa = $('#caixa-entrada');
  if (!caixa) return;
  const ed = podeEditar();
  const dis = ed ? '' : 'disabled';
  const ent = estado.entrada || [], ideias = estado.algumDia || [];
  const item = (x, tipo) => `
    <li>
      <span class="entrada-texto">${esc(x.texto)}</span>
      <span class="entrada-info">${x.quem ? esc(x.quem) + ' · ' : ''}${esc(fmtDataHora(x.criadaEm))}</span>
      <span class="entrada-botoes">
        <button class="botao-sec botao-peq" data-acao="ent-tarefa" data-tipo="${tipo}" data-id="${x.id}" ${dis}>${icone('mais')} Virar tarefa</button>
        ${tipo === 'entrada' ? `
        <button class="botao-sec botao-peq" data-acao="ent-feito" data-id="${x.id}" ${dis}>${icone('check')} Já fiz</button>
        <button class="botao-sec botao-peq" data-acao="ent-algum-dia" data-id="${x.id}" ${dis}>Algum dia</button>` : ''}
        <button class="botao-icone" data-acao="ent-excluir" data-tipo="${tipo}" data-id="${x.id}" aria-label="Excluir" ${dis}>${icone('lixeira')}</button>
      </span>
    </li>`;
  caixa.innerHTML = `
    ${ent.length ? `
    <section class="entrada" data-ajuda="caixaEntrada">
      <h2>${icone('alerta')} Caixa de entrada <span class="coluna-qtd">${ent.length}</span></h2>
      <p class="sub">Anotado para decidir depois. Para cada item: vira tarefa, "Já fiz" (menos de 2 minutos), "Algum dia" ou excluir.</p>
      <ul class="lista-entrada">${ent.map(x => item(x, 'entrada')).join('')}</ul>
    </section>` : ''}
    ${ideias.length ? `
    <details class="algum-dia" data-ajuda="algumDia">
      <summary>Algum dia / talvez: ${ideias.length} ${ideias.length === 1 ? 'ideia guardada' : 'ideias guardadas'}</summary>
      <ul class="lista-entrada">${ideias.map(x => item(x, 'ideia')).join('')}</ul>
    </details>` : ''}`;
}

function tirarDaLista(tipo, id) {
  const lista = tipo === 'ideia' ? estado.algumDia : estado.entrada;
  const i = lista.findIndex(x => x.id === id);
  return i >= 0 ? lista.splice(i, 1)[0] : null;
}

// ---------------------------------------------------------------------
// Painel da tarefa: "Depende de" e replanejar
// ---------------------------------------------------------------------
function painelGtdHTML(t, p) {
  const ed = podeEditar();
  const dis = ed ? '' : 'disabled';
  if (estaCancelada(t)) {
    return `
      <div class="cancelada-aviso">${icone('alerta')} <span><strong>Cancelada em ${esc(fmtData(t.canceladaEm.slice(0, 10)))}.</strong> Motivo: ${esc(t.cancelada || 'não informado')}</span>
        ${ed ? `<button class="botao-sec botao-peq" data-acao="g-reativar">Reativar</button>` : ''}</div>`;
  }
  const ops = opcoesDependencia(t, p);
  const pred = predecessora(t);
  const deps = dependentes(t.id);
  return `
    <label class="campo" data-ajuda="tDepende"><span class="rotulo">Só começa depois de</span>
      <select id="tp-dependeDe" data-t="dependeDe" ${dis}>
        <option value="">Nada: pode começar já</option>
        ${ops.map(x => `<option value="${x.t.id}" ${t.dependeDe === x.t.id ? 'selected' : ''}>${esc(x.t.oQueFazer.slice(0, 80))}${x.t.status === 'Feito' ? ' (feita)' : ''}</option>`).join('')}
      </select></label>
    ${pred && estaBloqueada(t) ? `<p class="painel-depois">${icone('relogio')} Em "Depois": aparece no Kanban quando "${esc(pred.t.oQueFazer.slice(0, 60))}" for feita.</p>` : ''}
    ${!p && !temaDaTarefa(t, p) && !ops.length ? '<p class="painel-dica">Para escolher uma tarefa aqui, ligue esta tarefa a um projeto ou a um tema.</p>' : ''}
    ${deps.length ? `<p class="painel-depois">${icone('seta')} Depois desta vem: ${deps.map(x => `"${esc(x.t.oQueFazer.slice(0, 50))}"`).join(', ')}</p>` : ''}
    ${ed && t.status !== 'Feito' ? `
    <fieldset class="replanejar" data-ajuda="replanejar">
      <legend>Replanejar</legend>
      <div class="replanejar-botoes">
        <button type="button" class="botao-sec botao-peq" data-acao="g-abrir" data-modo="substituir">Substituir por outra</button>
        <button type="button" class="botao-sec botao-peq" data-acao="g-abrir" data-modo="dividir">Dividir em duas</button>
        ${!p ? `<button type="button" class="botao-sec botao-peq" data-acao="g-promover">Promover a projeto</button>` : ''}
        <button type="button" class="botao-sec botao-peq" data-acao="g-abrir" data-modo="cancelar">Cancelar</button>
      </div>
      <div id="replanejar-form"></div>
    </fieldset>` : ''}`;
}

const MODOS_REPLANEJAR = {
  cancelar: { rotulo: 'Por que cancelar? (fica no histórico)', ph: 'Ex.: o teste mostrou que não precisa', botao: 'Confirmar cancelamento' },
  substituir: { rotulo: 'Nova tarefa no lugar desta', ph: 'Ex.: Testar a borracha de silicone', botao: 'Substituir' },
  dividir: { rotulo: 'Segunda parte (vem depois desta)', ph: 'Ex.: Montar o protótipo no carro', botao: 'Criar a segunda parte' }
};
function abrirReplanejar(modo) {
  const m = MODOS_REPLANEJAR[modo];
  $('#replanejar-form').innerHTML = `
    <label class="campo"><span class="rotulo">${m.rotulo}</span><input id="g-texto" type="text" placeholder="${esc(m.ph)}" maxlength="200"></label>
    <div class="replanejar-botoes"><button type="button" class="botao ${modo === 'cancelar' ? 'botao-perigo' : ''} botao-peq" data-acao="g-confirmar" data-modo="${modo}">${m.botao}</button></div>`;
  $('#g-texto').focus();
}

function cancelarTarefa(a, motivo) {
  a.t.cancelada = motivo;
  a.t.canceladaEm = new Date().toISOString();
  tocar(a.t);
  registrarTarefa(a.t, `Cancelou: ${motivo}`);
  if (a.p) registrar(a.p, `Cancelou a ação "${a.t.oQueFazer.slice(0, 50)}": ${motivo}`);
}

function copiaDe(t, texto) {
  const n = tarefaVazia();
  Object.assign(n, { oQueFazer: texto, quem: t.quem, prazo: t.prazo, categoria: t.categoria, tema: t.tema, prioridade: t.prioridade, origem: t.origem });
  return n;
}

function confirmarReplanejar(modo) {
  const a = acharTarefa(tarefaAberta);
  if (!a || !podeEditar()) return;
  const texto = ($('#g-texto').value || '').trim();
  if (!texto) { $('#g-texto').focus(); aviso(modo === 'cancelar' ? 'Escreva o motivo em poucas palavras.' : 'Escreva a nova tarefa.'); return; }
  if (modo === 'cancelar') {
    cancelarTarefa(a, texto);
    salvar(); fecharModal(); renderQuadroTarefasSeAberto();
    aviso('Tarefa cancelada. Ela continua no histórico do projeto.');
    return;
  }
  const n = copiaDe(a.t, texto);
  if (modo === 'substituir') {
    n.dependeDe = a.t.dependeDe;
    cancelarTarefa(a, `Substituída por "${texto}"`);
    registrarTarefa(n, `Criada no lugar de "${a.t.oQueFazer.slice(0, 50)}"`);
    // Quem esperava a antiga passa a esperar a nova
    dependentes(a.t.id).forEach(x => { x.t.dependeDe = n.id; registrarTarefa(x.t, `Agora espera "${texto.slice(0, 50)}"`); });
  } else {
    n.dependeDe = a.t.id;
    n.status = 'A fazer';
    registrarTarefa(n, `Criada ao dividir "${a.t.oQueFazer.slice(0, 50)}"`);
  }
  a.lista.splice(a.i + 1, 0, n);
  if (a.p) registrar(a.p, `${modo === 'substituir' ? 'Substituiu' : 'Dividiu'} a ação "${a.t.oQueFazer.slice(0, 40)}" → "${texto.slice(0, 40)}"`);
  salvar();
  renderQuadroTarefasSeAberto();
  abrirTarefa(n.id);
  aviso(modo === 'substituir' ? 'Tarefa substituída. A antiga ficou no histórico como cancelada.' : 'Segunda parte criada. Ela aparece no Kanban quando esta for feita.');
}

function promoverAProjeto() {
  const a = acharTarefa(tarefaAberta);
  if (!a || a.p || !podeEditar()) return;
  const p = projetoVazio();
  p.numero = proximoNumero();
  p.nome = a.t.oQueFazer.slice(0, 120);
  p.responsavel = nomesDe(a.t.quem)[0] || '';
  p.tema = a.t.tema || '';
  if (a.t.categoria === 'Pedido especial') p.tipo = 'Pedido especial';
  if (a.t.numeroSerie) p.numeroSerie = a.t.numeroSerie;
  if (a.t.pedidoEspecial && a.t.pedidoEspecial.texto && vazio(p.b1_porque)) p.b1_porque = `Pedido especial do cliente: ${a.t.pedidoEspecial.texto}`;
  registrar(p, 'Criou o projeto a partir de uma tarefa do Kanban');
  a.lista.splice(a.i, 1);
  p.b5_plano.push(a.t);
  registrarTarefa(a.t, `Virou a primeira ação do projeto ${p.numero}`);
  estado.projetos.push(p);
  salvar();
  tarefaAberta = null;
  fecharModal();
  abrirProjeto(p.id);
  aviso(`Projeto ${p.numero} criado. A tarefa virou a primeira ação do bloco 5. Complete o "Por quê?".`);
}

function renderQuadroTarefasSeAberto() { if (document.body.dataset.tela === 'tarefas') { renderQuadroTarefas(); renderEntrada(); } }

// ---------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  switch (b.dataset.acao) {
    case 't-anotar': anotarNaEntrada(); break;
    case 'ent-tarefa': {
      if (!podeEditar()) break;
      const x = tirarDaLista(b.dataset.tipo, b.dataset.id);
      if (!x) break;
      salvar(); renderEntrada();
      const tit = $('#nt-titulo');
      if (!tit) {
        // Fora do Kanban (ex.: revisão semanal): cria a tarefa direto e abre o painel para completar
        const t = tarefaVazia();
        Object.assign(t, { oQueFazer: x.texto, quem: x.quem, prazo: somarDias(hojeISO(), PRAZO_PADRAO) });
        const tm = /^\s*pedido especial/i.test(x.texto) ? null : sugerirTema(x.texto);
        if (tm) t.tema = tm.id;
        if (/^\s*pedido especial/i.test(x.texto)) t.categoria = 'Pedido especial';
        registrarTarefa(t, 'Criou a tarefa a partir da caixa de entrada');
        estado.tarefas.push(t);
        salvar();
        abrirTarefa(t.id);
        aviso('Tarefa criada com prazo para daqui a 7 dias. Confira quem, prazo e tema.');
        break;
      }
      tit.value = x.texto;
      if (x.quem) $('#nt-quem').value = x.quem;
      tit.focus();
      mostrarParecidasNova();
      aviso('O texto foi para "Nova tarefa". Confira quem e o prazo e clique em Criar tarefa.');
      break;
    }
    case 'ent-feito': {
      if (!podeEditar()) break;
      const x = tirarDaLista('entrada', b.dataset.id);
      if (!x) break;
      const t = tarefaVazia();
      Object.assign(t, { oQueFazer: x.texto, quem: x.quem, status: 'Feito', feitaEm: new Date().toISOString(), prazo: hojeISO() });
      const tm = sugerirTema(x.texto);
      if (tm && !/^\s*pedido especial/i.test(x.texto)) t.tema = tm.id;
      registrarTarefa(t, 'Registrou como feita, a partir da caixa de entrada');
      estado.tarefas.push(t);
      salvar(); renderQuadroTarefasSeAberto();
      aviso(`Registrada como feita: ${x.texto}`);
      break;
    }
    case 'ent-algum-dia': {
      if (!podeEditar()) break;
      const x = tirarDaLista('entrada', b.dataset.id);
      if (!x) break;
      estado.algumDia.push(x);
      salvar(); renderEntrada();
      aviso('Guardado em "Algum dia / talvez". Na revisão semanal, veja se alguma ideia já pode virar tarefa.');
      break;
    }
    case 'ent-excluir':
      if (!podeEditar()) break;
      tirarDaLista(b.dataset.tipo, b.dataset.id);
      salvar(); renderEntrada();
      break;
    case 'g-abrir': if (podeEditar()) abrirReplanejar(b.dataset.modo); break;
    case 'g-confirmar': confirmarReplanejar(b.dataset.modo); break;
    case 'g-promover': promoverAProjeto(); break;
    case 'b5-abrir-tarefa': ev.preventDefault(); abrirTarefa(b.dataset.tid); break;
    case 'g-reativar': {
      const a = acharTarefa(tarefaAberta);
      if (!a || !podeEditar()) break;
      a.t.cancelada = ''; a.t.canceladaEm = '';
      tocar(a.t); registrarTarefa(a.t, 'Reativou a tarefa');
      if (a.p) registrar(a.p, `Reativou a ação "${a.t.oQueFazer.slice(0, 50)}"`);
      salvar(); abrirTarefa(a.t.id);
      break;
    }
  }
});

document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.id === 'g-texto') {
    ev.preventDefault();
    const b = document.querySelector('[data-acao="g-confirmar"]');
    if (b) b.click();
  }
});
