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
// Cor escolhida à mão no painel da tarefa. "Automática" = herda do tema (temas.js) ou azul se for pedido especial.
const PRIORIDADES = [
  ['', 'Automática (do tema)'],
  ['vermelha', 'Vermelho'],
  ['laranja', 'Laranja'],
  ['amarela', 'Amarelo'],
  ['azul', 'Azul (pedido especial)'],
  ['nenhuma', 'Sem cor']
];
const DIAS_PARADA = 15;        // sem nenhuma mudança há mais que isso = "parada"
const PRAZO_PADRAO = 7;        // prazo sugerido para tarefa nova (dias)
const ROTINA = 'rotina';
const CHAVE_ULTIMOS = 'folhaSI.tarefaUltimos';
const CHAVE_FILTRO_QUEM = 'folhaSI.filtroQuem';
// Pessoas da Engenharia de Produto (sugestões do campo Quem)
const PESSOAS_PADRAO = ['André', 'Marcos', 'Gustavo', 'Arthur'];

// Botões de filtro rápido: [chave, texto, ajuda]
const FILTROS_RAPIDOS = [
  ['urgentes', 'Urgentes', 'tfUrgentes'],
  ['atrasadas', 'Atrasadas', 'tfAtrasadas'],
  ['semana', 'Vencem esta semana', 'tfSemana'],
  ['prioritarias', 'Prioritárias', 'tfPrioritarias'],
  ['pedidos', 'Pedidos especiais', 'tfPedidos'],
  ['paradas', 'Paradas', 'tfParadas'],
  ['aguardando', 'Aguardando terceiros', 'tfAguardando'],
  ['semPrazo', 'Sem prazo', 'tfSemPrazo'],
  ['depois', 'Depois (esperam outra)', 'tfDepois']
];
// Origem da tarefa (de onde veio o pedido): [valor, texto]
const ORIGENS_TAREFA = [
  ['setor', 'Setor'],
  ['qualidade', 'Comitê Qualidade'],
  ['externo', 'Cliente/Terceiro']
];
// Quem pediu, quando a origem é Cliente/Terceiro
const SOLICITANTES = ['Comercial', 'Compras', 'Direção', 'Pós-Vendas', 'Produção', 'Cliente', 'Fornecedor', 'Outro setor'];
const ORIGENS_PROJETO_EXTERNAS = ['Direção', 'Comercial', 'Pós-Vendas', 'Pedido de cliente'];

const filtrosTarefa = { quem: lerFiltroQuem(), origem: '', projeto: '', tema: '', busca: '', rapidos: {} };
function lerFiltroQuem() { try { return localStorage.getItem(CHAVE_FILTRO_QUEM) || ''; } catch (e) { return ''; } }
function gravarFiltroQuem(v) { try { localStorage.setItem(CHAVE_FILTRO_QUEM, v); } catch (e) { /* ignora */ } }
// Ao entrar: cada pessoa já vê só as suas tarefas; o gestor do setor vê todas.
// Dá para trocar para "Todos" no filtro Quem a qualquer momento.
function aplicarFiltroDeEntrada() {
  const eu = typeof arm !== 'undefined' && arm.usuario ? arm.usuario.nome : '';
  const gestor = typeof gestorDoSetor === 'function' ? gestorDoSetor() : '';
  const ehGestor = eu && gestor && classeDe(eu) === classeDe(gestor);
  filtrosTarefa.quem = !eu || ehGestor ? '' : eu;
  gravarFiltroQuem(filtrosTarefa.quem);
}
// Setor / Comitê Qualidade / Cliente-Terceiro. Tarefas antigas sem a escolha são deduzidas:
// pedido especial ou vinda do Comercial = Cliente/Terceiro; ação do Plano de Qualidade = Comitê;
// tarefa de projeto pedido pela Direção, Comercial ou Pós-Vendas = Cliente/Terceiro; o resto = Setor.
function origemTipoDe(t, p) {
  if (ORIGENS_TAREFA.some(([v]) => v === t.origemTipo)) return t.origemTipo;
  if (t.pedidoEspecial || /^comercial/i.test(t.origem || '')) return 'externo';
  if (/^plano-/.test(t.origem || '')) return 'qualidade';
  if (p && ORIGENS_PROJETO_EXTERNAS.includes(p.origem)) return 'externo';
  return 'setor';
}
function textoOrigem(t, p) {
  const tipo = origemTipoDe(t, p);
  const nome = (ORIGENS_TAREFA.find(([v]) => v === tipo) || [, ''])[1];
  let quem = t.origemSetor;
  if (!quem && tipo === 'externo') quem = t.pedidoEspecial || /^comercial/i.test(t.origem || '') ? 'Comercial' : (p ? p.origem : '');
  return quem && tipo === 'externo' ? `${nome}: ${quem}` : nome;
}
function limparFiltrosTarefa() {
  Object.assign(filtrosTarefa, { quem: '', origem: '', projeto: '', tema: '', busca: '', rapidos: {} });
  gravarFiltroQuem('');
}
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
    categoria: '', prioridade: '', tema: '', origem: '', aguardando: '', obs: '',
    origemTipo: '', origemSetor: '',   // Setor / Comitê Qualidade / Cliente-Terceiro (e quem pediu)
    progresso: '', itemPlano: '',      // % (0 a 100) e item do Plano de Ação da Qualidade (reuniao.js)
    dependeDe: '', cancelada: '', canceladaEm: '',
    numeroSerie: '',   // número de série do veículo (prontuário), quando a tarefa for de um carro
    urgente: false, natureza: '', triagem: {},   // colaborar.js
    semana: '',        // "2026-W51" quando escolhida como uma das 3 da semana (meudia.js)
    pedidoEspecial: null,   // dados vindos do sistema de pedidos e a resposta ao Comercial (pedidos.js)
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
  if (typeof t.triagem !== 'object' || Array.isArray(t.triagem)) t.triagem = {};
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

// "Rafael / Diego" = duas pessoas: a tarefa aparece no filtro de cada uma
function nomesDe(quem) { return String(quem || '').split(/\s*[\/,;]\s*|\s+e\s+/).map(x => x.trim()).filter(x => x && x !== 'Todos'); }
function pessoasConhecidas() {
  const s = new Set(PESSOAS_PADRAO);
  if (typeof arm !== 'undefined' && arm.usuario && arm.usuario.nome) s.add(arm.usuario.nome);
  const add = (q) => nomesDe(q).forEach(n => s.add(n));
  estado.projetos.forEach(p => { add(p.responsavel); p.b5_plano.forEach(t => add(t.quem)); });
  estado.tarefas.forEach(t => add(t.quem));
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
  t.historico.unshift({ quem: quemSou(), quando: new Date().toISOString(), oQue });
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
  if (filtrosTarefa.quem && !pessoas.includes(filtrosTarefa.quem)) filtrosTarefa.quem = '';
  if (filtrosTarefa.tema && !temaPorId(filtrosTarefa.tema)) filtrosTarefa.tema = '';
  const projUlt = u.projeto === ROTINA || abertos.some(p => p.id === u.projeto) ? u.projeto : ROTINA;
  const opcoesProjeto = (sel, comTodos) => `
    ${comTodos ? `<option value="" ${sel === '' ? 'selected' : ''}>Todos</option>` : ''}
    <option value="${ROTINA}" ${sel === ROTINA ? 'selected' : ''}>${comTodos ? 'Sem projeto (Rotina/Suporte e Plano de Qualidade)' : 'Rotina/Suporte'}</option>
    ${(comTodos ? estado.projetos.filter(visivel).sort((a, b) => a.numero.localeCompare(b.numero)) : abertos)
      .map(p => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(nomeProjetoCurto(p))}</option>`).join('')}`;
  const temas = temasOrdenados(temasAtivos());
  const rotuloTema = (tm) => `${tm.nome}${notaTema(tm) !== null ? ' · ' + notaTema(tm) : ''}`;

  $('#conteudo').innerHTML = `
    <section class="tarefas">
      <div class="barra-titulo">
        <div>
          <h1>Kanban de tarefas</h1>
          <p class="sub">O dia a dia da Engenharia, com as prioritárias no topo. ${ed ? 'Arraste a tarefa para mudar o status. No celular, toque na tarefa.' : 'Toque numa tarefa para ver os detalhes.'}
            Projetos grandes ficam no <a href="#/mural">Mural de projetos</a>; as notas dos temas, em <a href="#/temas">Prioridades</a>.</p>
        </div>
        ${ed ? `<button class="botao-sec" data-acao="fe-abrir" data-ajuda="feriasColetivas">${icone('calendario')} Férias coletivas</button>` : ''}
        <a class="botao-sec" href="#/revisao" data-acao="rev-abrir" data-quem="${esc(filtrosTarefa.quem)}" data-ajuda="revisaoSemanal">${icone('check')} Revisão semanal</a>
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
        <label class="campo nt-opcional" data-ajuda="tTema"><span class="rotulo">Tema (prioridade)</span>
          <select id="nt-tema"><option value="${AUTO}">Automático pelo texto</option><option value="">Sem tema</option>${temas.map(tm => `<option value="${tm.id}">${esc(rotuloTema(tm))}</option>`).join('')}</select></label>
        <div class="nt-botoes">
          <button type="submit" class="botao" data-ajuda="tCriar">${icone('mais')} Criar tarefa</button>
          <button type="button" class="botao-sec" data-acao="t-ja-fiz" data-ajuda="tJaFiz">${icone('check')} Já fiz</button>
          <button type="button" class="botao-sec" data-acao="t-anotar" data-ajuda="tAnotar">Anotar para depois</button>
        </div>
      </form>
      <div id="nt-parecidas"></div>
      <div id="caixa-entrada"></div>
      <datalist id="lista-pessoas">${pessoas.map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}

      <div class="filtros">
        <label class="filtro" data-ajuda="tFiltroQuem"><span>Quem</span>
          <select id="tf-quem"><option value="">Todos</option>${pessoas.map(n => `<option ${filtrosTarefa.quem === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="filtro" data-ajuda="tFiltroOrigem"><span>Origem</span>
          <select id="tf-origem"><option value="">Todas</option>${ORIGENS_TAREFA.map(([v, txt]) => `<option value="${v}" ${filtrosTarefa.origem === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></label>
        <label class="filtro" data-ajuda="tFiltroTema"><span>Tema</span>
          <select id="tf-tema"><option value="">Todos</option>${temasOrdenados(estado.temas || []).map(tm => `<option value="${tm.id}" ${filtrosTarefa.tema === tm.id ? 'selected' : ''}>${esc(rotuloTema(tm))}</option>`).join('')}</select></label>
        <label class="filtro" data-ajuda="tFiltroProjeto"><span>Projeto</span>
          <select id="tf-projeto">${opcoesProjeto(filtrosTarefa.projeto, true)}</select></label>
        <label class="filtro filtro-busca" data-ajuda="tBusca"><span>Buscar</span>
          <span class="busca-caixa">${icone('busca')}<input id="tf-busca" type="search" placeholder="Palavra da tarefa" value="${esc(filtrosTarefa.busca)}"></span></label>
      </div>
      <div class="filtros-rapidos" role="group" aria-label="Filtros rápidos">
        ${FILTROS_RAPIDOS.map(([k, txt, aj]) => `<button type="button" class="chip-filtro ${filtrosTarefa.rapidos[k] ? 'ativo' : ''}" data-acao="t-filtro-rapido" data-filtro="${k}" aria-pressed="${!!filtrosTarefa.rapidos[k]}" data-ajuda="${aj}">${filtrosTarefa.rapidos[k] ? icone('check') : ''}${esc(txt)}</button>`).join('')}
      </div>
      <div id="faixa-revisao"></div>
      <div id="resumo-tarefas" class="resumo-tarefas" role="status"></div>
      <div class="quadro quadro-tarefas" id="quadro-tarefas"></div>
    </section>`;
  renderQuadroTarefas();
  renderEntrada();
}

// Fim da semana = próximo domingo
function fimDaSemana() { const d = dataDeISO(hojeISO()); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return isoDe(d); }
function estaAtrasada(t) { return t.status !== 'Feito' && !vazio(t.prazo) && t.prazo < hojeISO(); }
function estaParada(t) { return alertasTarefa(t).some(a => a.chave === 'tAlertaParada'); }

function passaFiltroTarefa({ t, p }) {
  const f = filtrosTarefa, r = f.rapidos;
  if (estaCancelada(t)) return false;
  // Próximas ações: a tarefa que espera outra fica em "Depois" e só aparece com o botão "Depois"
  if (!!r.depois !== estaBloqueada(t)) return false;
  if (f.quem && !nomesDe(t.quem).includes(f.quem)) return false;
  if (f.origem && origemTipoDe(t, p) !== f.origem) return false;
  if (f.projeto === ROTINA && p) return false;
  if (f.projeto && f.projeto !== ROTINA && (!p || p.id !== f.projeto)) return false;
  if (f.tema) { const tm = temaDaTarefa(t, p); if (!tm || tm.id !== f.tema) return false; }
  if (r.urgentes && !ehUrgente(t)) return false;
  if (r.atrasadas && !estaAtrasada(t)) return false;
  if (r.semana && (t.status === 'Feito' || vazio(t.prazo) || t.prazo < hojeISO() || t.prazo > fimDaSemana())) return false;
  if (r.prioritarias && !['vermelha', 'laranja'].includes(prioridadeDe(t, p).cor)) return false;
  if (r.pedidos && !ehPedidoEspecial(t, p)) return false;
  if (r.paradas && !estaParada(t)) return false;
  if (r.aguardando && t.status !== 'Aguardando terceiros') return false;
  if (r.semPrazo && (t.status === 'Feito' || !vazio(t.prazo))) return false;
  if (f.busca) {
    const termo = classeDe(f.busca).replace(/-/g, ' ').trim();
    const tm = temaDaTarefa(t, p);
    const alvo = classeDe([t.oQueFazer, t.quem, t.categoria, textoOrigem(t, p), t.aguardando, t.obs, tm ? tm.nome : '', p ? p.numero + ' ' + p.nome : 'rotina suporte'].join(' ')).replace(/-/g, ' ');
    if (termo && !alvo.includes(termo)) return false;
  }
  return true;
}

// Ordem nas colunas: 1º urgentes · 2º cor (vermelho, laranja, azul, amarelo, sem cor)
// · 3º impacto (Segurança > Qualidade > Entrega > Custo) · 4º atrasadas · 5º prazo mais perto · 6º nota maior
function ordenarTarefas(a, b) {
  const ua = ehUrgente(a.t) ? 0 : 1, ub = ehUrgente(b.t) ? 0 : 1;
  if (ua !== ub) return ua - ub;
  const pa = prioridadeDe(a.t, a.p), pb = prioridadeDe(b.t, b.p);
  if (pa.cor !== pb.cor) return ORDEM_COR[pa.cor] - ORDEM_COR[pb.cor];
  const na = ORDEM_NATUREZA[a.t.natureza || ''] ?? 4, nb = ORDEM_NATUREZA[b.t.natureza || ''] ?? 4;
  if (na !== nb) return na - nb;
  const va = estaAtrasada(a.t) ? 0 : 1, vb = estaAtrasada(b.t) ? 0 : 1;
  if (va !== vb) return va - vb;
  const xa = a.t.prazo || '9999', xb = b.t.prazo || '9999';
  if (xa !== xb) return xa < xb ? -1 : 1;
  if (pa.nota !== pb.nota) return pb.nota - pa.nota;
  return (a.t.criadaEm || '') < (b.t.criadaEm || '') ? -1 : 1;
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function mesDe(t) { return (t.feitaEm || t.atualizadaEm || t.prazo || hojeISO()).slice(0, 7); }
function nomeMes(m) { return `${MESES_CURTOS[Number(m.slice(5, 7)) - 1]}/${m.slice(0, 4)}`; }

function colunaTarefaHTML(st, col, nome, classeExtra = '', total = col.length) {
  return `
      <div class="coluna coluna-tarefa st-${classeDe(st)} ${classeExtra}" data-status="${st}">
        <div class="coluna-cab" data-ajuda="tCol-${classeDe(st)}">
          <span class="coluna-nome">${nome}</span>
          <span class="coluna-qtd" aria-label="${total} tarefas">${total}</span>
        </div>
        <div class="coluna-cartoes">
          ${col.map(cartaoTarefaHTML).join('') || '<p class="coluna-vazia">Nenhuma tarefa</p>'}
        </div>
      </div>`;
}

function renderQuadroTarefas() {
  if (!$('#quadro-tarefas')) return;
  const todas = tarefasAtivas();
  const lista = todas.filter(passaFiltroTarefa);
  let h = '';
  for (const st of STATUS_TAREFA.slice(0, 3)) {
    const col = lista.filter(x => x.t.status === st).sort(ordenarTarefas);
    h += colunaTarefaHTML(st, col, st);
  }
  // Feito: uma coluna por mês de conclusão. O mês atual fica à vista; os anteriores, rolando para a direita.
  const feitas = lista.filter(x => x.t.status === 'Feito');
  const mesAtual = hojeISO().slice(0, 7);
  const meses = [...new Set([mesAtual, ...feitas.map(x => mesDe(x.t))])].sort().reverse();
  meses.forEach((m, i) => {
    const col = feitas.filter(x => mesDe(x.t) === m).sort((a, b) => (b.t.feitaEm || '').localeCompare(a.t.feitaEm || ''));
    h += colunaTarefaHTML('Feito', col, `Feito · ${nomeMes(m)}`, i === 0 ? 'mes-atual' : 'mes-anterior');
  });
  $('#quadro-tarefas').innerHTML = h;
  // Faixa das urgentes, logo acima do quadro
  let faixa = $('#faixa-urgente');
  if (!faixa) { faixa = document.createElement('div'); faixa.id = 'faixa-urgente'; $('#quadro-tarefas').before(faixa); }
  faixa.innerHTML = faixaUrgenteHTML();
  if ($('#faixa-revisao')) $('#faixa-revisao').innerHTML = faixaRevisaoHTML();

  const abertas = todas.filter(x => x.t.status !== 'Feito' && !estaBloqueada(x.t));
  const nDepois = todas.filter(x => estaBloqueada(x.t)).length;
  const vencidas = abertas.filter(x => estaAtrasada(x.t)).length;
  const paradas = abertas.filter(x => estaParada(x.t)).length;
  const filtrado = filtrosTarefa.quem || filtrosTarefa.origem || filtrosTarefa.projeto || filtrosTarefa.tema || filtrosTarefa.busca || Object.values(filtrosTarefa.rapidos).some(Boolean);
  const anteriores = meses.slice(1);
  $('#resumo-tarefas').innerHTML = `
    <span><strong>${abertas.length}</strong> ${abertas.length === 1 ? 'aberta' : 'abertas'}</span>
    <span class="${vencidas ? 'resumo-alerta' : ''}">${icone('alerta')} <strong>${vencidas}</strong> com prazo vencido</span>
    <span class="${paradas ? 'resumo-atencao' : ''}">${icone('relogio')} <strong>${paradas}</strong> parada${paradas === 1 ? '' : 's'} há mais de ${DIAS_PARADA} dias</span>
    ${nDepois && !filtrosTarefa.rapidos.depois ? `<span>${icone('seta')} <strong>${nDepois}</strong> em "Depois" (esperam outra tarefa)</span>` : ''}
    ${filtrado ? `<span class="resumo-filtro">Mostrando ${lista.length} de ${todas.length} · <button class="botao-link" data-acao="t-limpar-filtros">Limpar filtros</button></span>` : ''}
    ${anteriores.length ? `<button class="botao-link botao-meses" data-acao="t-meses-anteriores" data-ajuda="tMesesAnteriores">Concluídas em ${anteriores.slice(0, 3).map(nomeMes).join(', ')}${anteriores.length > 3 ? '...' : ''} ${icone('seta')}</button>` : ''}`;
}

function cartaoTarefaHTML({ t, p }) {
  const al = alertasTarefa(t);
  const pr = prioridadeDe(t, p);
  const tm = pr.tema;
  const nota = tm ? notaTema(tm) : null;
  return `
    <article class="cartao-tarefa ${pr.cor ? 'pri-' + pr.cor : ''} ${t.status === 'Feito' ? 'feita' : ''}" data-tid="${t.id}"
             draggable="${podeEditar()}" tabindex="0" aria-label="Tarefa: ${esc(t.oQueFazer || 'sem título')}. ${esc(t.status)}. ${esc(NOME_COR[pr.cor])}. Abrir detalhes">
      <div class="cartao-topo">
        ${selosColaborarHTML(t)}
        ${pr.cor ? `<span class="selo selo-pri pri-${pr.cor}" title="${esc(textoPrioridade(pr))}">${esc(NOME_COR[pr.cor])}${pr.origem === 'manual' ? ' ✋' : ''}</span>` : ''}
        ${tm ? `<span class="selo selo-tema" title="Tema de qualidade${nota !== null ? ' · nota ' + nota : ''}">${esc(tm.nome)}${nota !== null ? ' · ' + nota : ''}</span>` : ''}
        ${p ? `<span class="selo selo-projeto" title="${esc(nomeProjetoCurto(p))}">${esc(p.numero)}</span>` : (tm ? '' : '<span class="selo selo-rotina">Rotina/Suporte</span>')}
      </div>
      <h3 class="cartao-nome">${esc(t.oQueFazer || 'Tarefa sem título')}</h3>
      <div class="cartao-info">
        <span>${icone('usuario')} ${esc(t.quem || 'Sem responsável')}</span>
        <span>${icone('calendario')} ${t.status === 'Feito' && t.feitaEm ? 'Feita em ' + fmtData(t.feitaEm.slice(0, 10)) : t.prazo ? fmtData(t.prazo) : 'Sem prazo'}</span>
      </div>
      ${t.categoria && t.categoria !== 'Qualidade e reclamação' ? `<span class="etiqueta etiqueta-cat">${esc(t.categoria)}</span>` : ''}
      ${estaBloqueada(t) ? `<div class="cartao-depois">${icone('relogio')} Depois de: ${esc(predecessora(t).t.oQueFazer.slice(0, 60))}</div>` : ''}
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
  const destino = $('#nt-projeto').value;
  const p0 = destino === ROTINA ? null : proj(destino);
  // Tema: escolhido, ou descoberto pelas palavras do texto (se o projeto já não tiver tema)
  // Texto que começa com "Pedido especial" já ganha a categoria (cor azul) e não é ligado a tema pelo texto
  if (vazio(t.categoria) && /^\s*pedido especial/i.test(titulo)) t.categoria = 'Pedido especial';
  let temaAuto = null;
  const escolha = $('#nt-tema').value;
  if (escolha === AUTO) {
    if (!(p0 && temaPorId(p0.tema)) && t.categoria !== 'Pedido especial') { temaAuto = sugerirTema(titulo); t.tema = temaAuto ? temaAuto.id : ''; }
  } else t.tema = escolha;
  if (jaFeita) { t.status = 'Feito'; t.feitaEm = t.criadaEm; if (vazio(t.prazo) || t.prazo > hojeISO()) t.prazo = hojeISO(); }
  registrarTarefa(t, jaFeita ? 'Registrou a tarefa já feita' : 'Criou a tarefa');
  const p = p0;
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
  $('#nt-tema').value = AUTO;
  if ($('#nt-parecidas')) $('#nt-parecidas').innerHTML = '';
  renderQuadroTarefas();
  atualizarListaPessoas();
  tit.focus();
  const c = document.querySelector(`[data-tid="${t.id}"]`);
  if (c) { c.classList.add('pulsar'); setTimeout(() => c.classList.remove('pulsar'), 2200); }
  const pr = prioridadeDe(t, p);
  aviso((jaFeita ? `Registrada como feita: ${titulo}` : `Tarefa criada: ${titulo}`) +
    (temaAuto ? `. Ligada ao tema ${temaAuto.nome} (${NOME_COR[pr.cor].toLowerCase()}); para mudar, toque na tarefa.` : pr.cor ? ` (${NOME_COR[pr.cor].toLowerCase()})` : ''));
}
// Enquanto digita uma tarefa nova, mostra as parecidas já concluídas (pedidos especiais se repetem muito)
let timerParecidas = null;
function mostrarParecidasNova() {
  clearTimeout(timerParecidas);
  timerParecidas = setTimeout(() => {
    const caixa = $('#nt-parecidas'), tit = $('#nt-titulo');
    if (!caixa || !tit) return;
    const texto = tit.value.trim();
    caixa.innerHTML = texto.length < 8 ? '' : parecidasHTML(parecidasConcluidas(texto, { max: 3, categoria: $('#nt-categoria').value }), 'Já fizemos algo parecido?');
  }, 400);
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
  avisarLiberadas(t);
  if (novo === 'Em andamento') avisoLimiteAndamento(t);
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

function origemCamposHTML(t, p, dis) {
  const tipo = origemTipoDe(t, p);
  const pedido = t.origemSetor || (tipo === 'externo' ? (t.pedidoEspecial || /^comercial/i.test(t.origem || '') ? 'Comercial' : '') : '');
  const lista = SOLICITANTES.includes(pedido) || !pedido ? SOLICITANTES : [pedido, ...SOLICITANTES];
  return `
        <label class="campo" data-ajuda="tOrigem"><span class="rotulo">Origem</span>
          <select id="tp-origemTipo" data-t="origemTipo" ${dis}>${ORIGENS_TAREFA.map(([v, txt]) => `<option value="${v}" ${tipo === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></label>
        ${tipo === 'externo' ? `<label class="campo" data-ajuda="tOrigemSetor"><span class="rotulo">Quem pediu</span>
          <select id="tp-origemSetor" data-t="origemSetor" ${dis}><option value="">Escolha...</option>${lista.map(x => `<option ${pedido === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}`;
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
  const pr = prioridadeDe(t, p);
  const parecidas = parecidasConcluidas(t.oQueFazer, { excluir: t.id, categoria: t.categoria });
  const corpo = `
    <div class="painel-com-lado">
    <div class="painel-tarefa">
      <span class="rotulo rotulo-status" data-ajuda="tStatus">Status ${icone('info')}</span>
      <div class="status-botoes" role="group" aria-label="Status da tarefa">
        ${STATUS_TAREFA.map(s => `<button type="button" class="status-botao st-${classeDe(s)} ${t.status === s ? 'ativo' : ''}" data-acao="t-status" data-status="${s}" aria-pressed="${t.status === s}" ${dis}>${t.status === s ? icone('check') : ''} ${s}</button>`).join('')}
      </div>
      ${anotarHTML(t)}
      ${pedidoHTML(t)}
      <label class="campo" data-ajuda="tTitulo"><span class="rotulo">O que fazer</span>
        <textarea id="tp-oQueFazer" data-t="oQueFazer" rows="2" ${dis}>${esc(t.oQueFazer)}</textarea></label>
      <div class="grade-2">
        <label class="campo" data-ajuda="tQuem"><span class="rotulo">Quem</span>
          <input id="tp-quem" data-t="quem" type="text" list="lista-pessoas-painel" value="${esc(t.quem)}" ${dis}></label>
        <label class="campo" data-ajuda="tPrazo"><span class="rotulo">Prazo</span>
          <input id="tp-prazo" data-t="prazo" type="date" value="${esc(t.prazo)}" ${dis}></label>
        <label class="campo" data-ajuda="tCategoria"><span class="rotulo">Categoria</span>
          <select id="tp-categoria" data-t="categoria" ${dis}><option value="">(sem categoria)</option>${CATEGORIAS.map(c => `<option ${t.categoria === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="campo" data-ajuda="tTema"><span class="rotulo">Tema de qualidade</span>
          <select id="tp-tema" data-t="tema" ${dis}><option value="">${p && temaPorId(p.tema) ? 'Do projeto: ' + esc(temaPorId(p.tema).nome) : 'Sem tema'}</option>
            ${temasOrdenados((estado.temas || []).filter(x => x.ativo !== false || x.id === t.tema)).map(x => `<option value="${x.id}" ${t.tema === x.id ? 'selected' : ''}>${esc(x.nome)}${notaTema(x) !== null ? ' · ' + notaTema(x) : ''}</option>`).join('')}</select></label>
        <label class="campo" data-ajuda="tPrioridade"><span class="rotulo">Cor (prioridade)</span>
          <select id="tp-prioridade" data-t="prioridade" ${dis}>${PRIORIDADES.map(([v, txt]) => `<option value="${v}" ${t.prioridade === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></label>
        ${origemCamposHTML(t, p, dis)}
      </div>
      ${pessoaBotoesHTML(t)}
      <p class="painel-prioridade" id="tp-prioridade-txt">${seloCor(pr.cor)} ${esc(textoPrioridade(pr))}</p>
      ${urgenciaHTML(t)}
      <label class="campo" data-ajuda="tProjeto"><span class="rotulo">Projeto</span>
        <select id="tp-projeto" ${dis}>
          <option value="${ROTINA}" ${projSel === ROTINA ? 'selected' : ''}>Rotina/Suporte</option>
          ${opcoesP.map(x => `<option value="${x.id}" ${projSel === x.id ? 'selected' : ''}>${esc(nomeProjetoCurto(x))}</option>`).join('')}
        </select></label>
      ${p ? `<p class="painel-link"><a href="#/projeto/${p.id}" data-acao="t-abrir-folha" data-id="${p.id}">${icone('seta')} Abrir a folha do projeto (esta tarefa está no bloco 5)</a></p>` : ''}
      ${painelGtdHTML(t, p)}
      ${triagemHTML(t, p)}
      <label class="campo" data-ajuda="tAguardando"><span class="rotulo">Aguardando quem ou o quê?</span>
        <input id="tp-aguardando" data-t="aguardando" type="text" value="${esc(t.aguardando)}" placeholder="Ex.: Fornecedor da borracha: amostra" ${dis}></label>
      <label class="campo" data-ajuda="tObs"><span class="rotulo">Observações</span>
        <textarea id="tp-obs" data-t="obs" rows="3" placeholder="Detalhes, link da pasta ou da foto" ${dis}>${esc(t.obs)}</textarea></label>
      <datalist id="lista-pessoas-painel">${pessoasConhecidas().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <details class="painel-historico" data-ajuda="tHistorico"><summary>Histórico da tarefa${t.criadaEm ? ` · criada em ${esc(fmtDataHora(t.criadaEm))}` : ''}</summary>
        ${t.historico.length ? `<ul>${t.historico.map(hh => `<li class="${hh.nota ? 'hist-nota' : ''}"><span>${esc(fmtDataHora(hh.quando))}</span> ${esc(hh.quem)} · ${hh.nota ? '<strong>Anotou:</strong> ' : ''}${esc(hh.oQue)}</li>`).join('')}</ul>` : '<p>Sem registros.</p>'}
      </details>
    </div>
    ${parecidasHTML(parecidas, ehPedidoEspecial(t, p) ? 'Pedidos parecidos já concluídos' : 'Parecidas já concluídas')}
    </div>`;
  const botoes = ed ? `<button class="botao-sec botao-excluir" data-acao="t-excluir">${icone('lixeira')} Excluir</button><span class="rodape-salvo">${icone('check')} Salva sozinho</span>` : '';
  abrirModal('Tarefa', corpo, botoes, focoId ? '#' + focoId : '.status-botao.ativo');
  $('#modal').classList.toggle('modal-largo', parecidas.length > 0);
}

function fecharTarefa() {
  tarefaAberta = null;
  if (document.body.dataset.tela === 'tarefas') { renderQuadroTarefas(); renderEntrada(); }
  else if (document.body.dataset.tela === 'meudia') renderMeuDia();
  else if (document.body.dataset.tela === 'reuniao') renderReuniao();
  else if (projetoAberto && proj(projetoAberto)) renderFolha(proj(projetoAberto));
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
  if (el.id === 'nt-titulo') { mostrarParecidasNova(); return; }
  if (!el.dataset.t || !tarefaAberta || !podeEditar()) return;
  const a = acharTarefa(tarefaAberta);
  if (!a) return;
  a.t[el.dataset.t] = el.value;
  tocar(a.t);
  salvar();
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'tf-quem') { filtrosTarefa.quem = el.value; gravarFiltroQuem(el.value); renderQuadroTarefas(); return; }
  if (el.id === 'tf-origem') { filtrosTarefa.origem = el.value; renderQuadroTarefas(); return; }
  if (el.id === 'tf-tema') { filtrosTarefa.tema = el.value; renderQuadroTarefas(); return; }
  if (el.id === 'tf-projeto') { filtrosTarefa.projeto = el.value; renderQuadroTarefas(); return; }
  if (!tarefaAberta || !podeEditar()) return;
  if (el.id === 'tp-projeto') { trocarProjeto(tarefaAberta, el.value); return; }
  if (el.dataset.t) {
    const a = acharTarefa(tarefaAberta);
    if (!a) return;
    const nomes = { oQueFazer: 'o texto', quem: 'quem', prazo: 'o prazo', categoria: 'a categoria', prioridade: 'a cor', tema: 'o tema', dependeDe: 'a tarefa anterior', aguardando: 'de quem depende', obs: 'as observações', natureza: 'o impacto principal', origemTipo: 'a origem', origemSetor: 'quem pediu' };
    if (['tema', 'prioridade', 'categoria'].includes(el.dataset.t) && $('#tp-prioridade-txt')) {
      const pr = prioridadeDe(a.t, a.p);
      $('#tp-prioridade-txt').innerHTML = `${seloCor(pr.cor)} ${esc(textoPrioridade(pr))}`;
    }
    if (el.dataset.t === 'dependeDe') {
      registrarTarefa(a.t, el.value ? `Passou a esperar "${(acharTarefa(el.value) || { t: { oQueFazer: '' } }).t.oQueFazer.slice(0, 50)}"` : 'Não espera mais outra tarefa');
      salvar(); abrirTarefa(a.t.id, 'tp-dependeDe');
      return;
    }
    registrarTarefa(a.t, `Alterou ${nomes[el.dataset.t] || el.dataset.t}${['quem', 'prazo', 'categoria', 'prioridade', 'tema', 'natureza', 'origemSetor'].includes(el.dataset.t) && el.value ? ': ' + (el.dataset.t === 'prazo' ? fmtData(el.value) : el.dataset.t === 'tema' ? (temaPorId(el.value) || {}).nome : el.value) : el.dataset.t === 'origemTipo' ? ': ' + textoOrigem(a.t, a.p) : ''}`);
    salvar();
    if (el.dataset.t === 'origemTipo') abrirTarefa(a.t.id, el.value === 'externo' ? 'tp-origemSetor' : 'tp-origemTipo');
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
    case 't-filtro-rapido': {
      const k = b.dataset.filtro;
      filtrosTarefa.rapidos[k] = !filtrosTarefa.rapidos[k];
      const ativo = filtrosTarefa.rapidos[k];
      b.classList.toggle('ativo', ativo);
      b.setAttribute('aria-pressed', ativo);
      b.innerHTML = (ativo ? icone('check') : '') + esc(FILTROS_RAPIDOS.find(x => x[0] === k)[1]);
      renderQuadroTarefas();
      break;
    }
    case 't-meses-anteriores': {
      const q = $('#quadro-tarefas'), alvo = q && q.querySelector('.mes-anterior');
      if (alvo) q.scrollTo({ left: alvo.offsetLeft - q.offsetLeft - 12, behavior: 'smooth' });
      break;
    }
    case 't-limpar-filtros':
      limparFiltrosTarefa();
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
