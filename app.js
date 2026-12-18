// app.js — Telas e funcionamento do aplicativo Folha de Projeto de Produto SI.
// Mural (Kanban), Folha do projeto, Visão Comercial, impressão A3,
// salvamento automático (localStorage ou servidor, ver armazenamento.js), balões de ajuda e perfis.
'use strict';

const CHAVE_DADOS = 'folhaSI.v1';
const CHAVE_PERFIL = 'folhaSI.perfil';
const PERFIS = ['Engenharia', 'Aprovador', 'Comercial'];

let estado = null;          // { projetos: [...], tarefas: [...] } (tarefas = Rotina/Suporte; as de projeto ficam no bloco 5)
let perfil = 'Engenharia';
let projetoAberto = null;   // id do projeto exibido na folha
const filtros = { tipo: '', responsavel: '', busca: '' };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const classeDe = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const proj = (id) => estado.projetos.find(p => p.id === id);
const podeEditar = () => perfil === 'Engenharia';
const podeAprovar = () => perfil === 'Engenharia' || perfil === 'Aprovador';
const visivel = (p) => !p.sigiloso || perfil === 'Engenharia';

// =====================================================================
// Armazenamento
// =====================================================================
function carregar() {
  try {
    const s = localStorage.getItem(CHAVE_DADOS);
    if (s) estado = JSON.parse(s);
  } catch (e) { estado = null; }
  if (!estado || !Array.isArray(estado.projetos)) {
    estado = criarEstadoExemplo();
    completarConfig(estado);
    gravar();
  } else {
    // Dados salvos por versões anteriores podem não ter campos novos: completa sem alterar o que já existe
    estado.projetos = estado.projetos.filter(p => p && typeof p === 'object').map(completarProjeto);
    completarTemas(estado);
    completarConfig(estado);
    if (!Array.isArray(estado.tarefas)) {
      // Primeira vez com o Kanban de tarefas: traz as tarefas de exemplo (e as liga aos projetos de exemplo, se existirem)
      estado.tarefas = criarTarefasExemplo(estado.projetos);
    } else {
      estado.tarefas = estado.tarefas.filter(t => t && typeof t === 'object').map(completarTarefa);
    }
    // Primeira vez com os temas de prioridade: traz o 1º ciclo e importa o Plano de Ação da Qualidade de 04/12
    if (!estado.planoImportado) {
      const ja = new Set(estado.tarefas.map(t => t.origem + '|' + t.oQueFazer));
      criarTarefasPlano().forEach(t => { if (!ja.has(t.origem + '|' + t.oQueFazer)) estado.tarefas.push(t); });
      estado.planoImportado = true;
    }
    gravar();
  }
  try {
    const pf = localStorage.getItem(CHAVE_PERFIL);
    if (PERFIS.includes(pf)) perfil = pf;
  } catch (e) { /* sem armazenamento: segue com Engenharia */ }
}

// Temas de prioridade e ciclos (dados antigos não têm)
function completarTemas(e) {
  if (!Array.isArray(e.temas)) e.temas = criarTemasExemplo();
  e.temas = e.temas.filter(x => x && typeof x === 'object' && x.id);
  if (!Array.isArray(e.ciclos)) e.ciclos = [];
  if (!e.cicloAtual || !e.cicloAtual.data) e.cicloAtual = Object.assign({}, CICLO_1);
  // Caixa de entrada e "Algum dia / talvez" (gtd.js)
  if (!Array.isArray(e.entrada)) e.entrada = [];
  if (!Array.isArray(e.algumDia)) e.algumDia = [];
  // Reclamações e NC digitadas por mês no Painel (painel.js)
  if (!e.indicadores || typeof e.indicadores !== 'object' || Array.isArray(e.indicadores)) e.indicadores = {};
  // Revisões semanais feitas (revisao.js)
  if (!Array.isArray(e.revisoes)) e.revisoes = [];
  return e;
}

// Completa um projeto salvo com os campos do modelo atual (projetoVazio), mantendo os valores existentes.
function completarProjeto(p) {
  const objeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const completar = (alvo, modelo) => {
    for (const k of Object.keys(modelo)) {
      const m = modelo[k], v = alvo[k];
      if (v === undefined || v === null) alvo[k] = m;
      else if (Array.isArray(m) && !Array.isArray(v)) alvo[k] = m;
      else if (objeto(m) && !objeto(v)) alvo[k] = m;
      else if (objeto(m)) completar(v, m);
    }
    return alvo;
  };
  const modelo = projetoVazio();
  modelo.inicio = '';                 // não inventa data de início para projeto antigo
  if (vazio(p.id)) p.id = modelo.id;
  completar(p, modelo);
  // Etapas e gates têm tamanho fixo: completa itens que faltem e os campos de cada um
  for (const k of ['etapas', 'gates']) {
    p[k] = modelo[k].map((m, i) => objeto(p[k][i]) ? completar(p[k][i], m) : m);
  }
  if (!Number.isInteger(p.etapaAtual) || p.etapaAtual < 0 || p.etapaAtual >= ETAPAS.length) p.etapaAtual = 0;
  // As ações do bloco 5 são as tarefas do projeto no Kanban
  p.b5_plano = p.b5_plano.filter(a => a && typeof a === 'object').map(completarTarefa);
  return p;
}

function gravar() {
  if (modoServidor()) { enviar(); return true; }
  try {
    localStorage.setItem(CHAVE_DADOS, JSON.stringify(estado));
    return true;
  } catch (e) { return false; }
}

let timerSalvar = null;
function salvar() {
  const st = $('#status-salvo');
  st.textContent = 'Salvando...';
  st.className = 'status-salvo salvando';
  clearTimeout(timerSalvar);
  timerSalvar = setTimeout(() => {
    timerSalvar = null;
    if (modoServidor()) { enviar(); return; }   // o envio atualiza o aviso "Salvo no servidor"
    const ok = gravar();
    const d = new Date();
    st.innerHTML = ok
      ? `${icone('check')} Salvo às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      : `${icone('alerta')} Não foi possível salvar neste navegador`;
    st.className = 'status-salvo ' + (ok ? 'salvo' : 'erro');
  }, 350);
}

function registrar(p, oQue) {
  const agora = new Date();
  const ult = p.historico[0];
  // Junta alterações repetidas do mesmo campo em poucos minutos
  if (ult && ult.oQue === oQue && ult.quem === quemSou() && (agora - new Date(ult.quando)) < 10 * 60 * 1000) {
    ult.quando = agora.toISOString();
  } else {
    p.historico.unshift({ quem: quemSou(), quando: agora.toISOString(), oQue });
    if (p.historico.length > 300) p.historico.length = 300;
  }
}

// Lê e escreve valores por caminho ("b4_riscos.2.g")
function obter(obj, caminho) { return caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), obj); }
function definir(obj, caminho, valor) {
  const partes = caminho.split('.');
  const ult = partes.pop();
  const alvo = partes.reduce((o, k) => o[k], obj);
  alvo[ult] = valor;
}
function valorDe(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.num) return el.value === '' ? null : Number(el.value);
  return el.value;
}

// =====================================================================
// Navegação
// =====================================================================
function rotear() {
  esconderBalao();
  fecharModal();
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  const tela = partes[0];
  if (tela === 'projeto') {
    const p = proj(partes[1]);
    if (p && visivel(p)) { renderFolha(p, null, true); marcarAba(''); return; }
    location.replace('#/mural');
    return;
  }
  if (tela === 'comercial') { renderComercial(); marcarAba('comercial'); return; }
  if (perfil === 'Comercial' && tela !== 'mural') { location.replace('#/comercial'); return; }
  if (tela === '' || tela === 'meudia') { renderMeuDia(); marcarAba('meudia'); return; }
  if (tela === 'temas') { renderTemas(); marcarAba('temas'); return; }
  if (tela === 'painel') { renderPainel(); marcarAba('painel'); return; }
  if (tela === 'reuniao') { renderReuniao(); marcarAba('reuniao'); return; }
  if (tela === 'revisao') { renderRevisao(); marcarAba('tarefas'); return; }
  if (tela === 'tarefa') {
    // #/tarefa/<id> abre o Kanban com o painel da tarefa (usado pelos links "parecidas já concluídas")
    renderTarefas();
    marcarAba('tarefas');
    if (partes[1]) abrirTarefa(partes[1]);
    return;
  }
  if (tela === 'tarefas') {
    // #/tarefas/<id do projeto> abre o Kanban já filtrado pelo projeto
    if (partes[1]) filtrosTarefa.projeto = partes[1] === ROTINA || (proj(partes[1]) && visivel(proj(partes[1]))) ? partes[1] : '';
    renderTarefas();
    marcarAba('tarefas');
    return;
  }
  renderMural();
  marcarAba('mural');
}

function marcarAba(nome) {
  $$('.abas a').forEach(a => a.classList.toggle('ativa', a.dataset.aba === nome));
  if (typeof atualizarContador === 'function') atualizarContador();
}

// =====================================================================
// Mural (Kanban)
// =====================================================================
function renderMural() {
  projetoAberto = null;
  document.body.dataset.tela = 'mural';
  const visiveis = estado.projetos.filter(visivel);
  const responsaveis = [...new Set(visiveis.map(p => p.responsavel).filter(Boolean))].sort();
  $('#conteudo').innerHTML = `
    <section class="mural">
      <div class="barra-titulo">
        <div>
          <h1>Mural de projetos</h1>
          <p class="sub">Todos os projetos da Engenharia de Produto, por etapa. Clique num cartão para abrir a folha${podeEditar() ? '; arraste para a coluna seguinte quando o gate estiver aprovado' : ''}.</p>
        </div>
        <div class="botoes-mural">
          <button class="botao-sec" data-acao="imprimir-branco" data-ajuda="folhaBranco">${icone('impressora')} Imprimir folha em branco</button>
          ${podeEditar() ? `<button class="botao" data-acao="novo" data-ajuda="novo">${icone('mais')} Novo projeto</button>` : ''}
        </div>
      </div>
      <div class="filtros">
        <label class="filtro" data-ajuda="filtroTipo"><span>Tipo</span>
          <select id="filtro-tipo">
            <option value="">Todos os tipos</option>
            ${TIPOS.map(t => `<option ${filtros.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </label>
        <label class="filtro" data-ajuda="filtroResp"><span>Responsável</span>
          <select id="filtro-resp">
            <option value="">Todos</option>
            ${responsaveis.map(r => `<option ${filtros.responsavel === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
          </select>
        </label>
        <label class="filtro filtro-busca" data-ajuda="busca"><span>Buscar</span>
          <span class="busca-caixa">${icone('busca')}<input id="busca" type="search" placeholder="Nome, número ou modelo" value="${esc(filtros.busca)}"></span>
        </label>
      </div>
      <div class="quadro" id="quadro"></div>
    </section>`;
  renderQuadro();
}

function passaFiltro(p) {
  if (filtros.tipo && p.tipo !== filtros.tipo) return false;
  if (filtros.responsavel && p.responsavel !== filtros.responsavel) return false;
  if (filtros.busca) {
    const t = classeDe(filtros.busca).replace(/-/g, ' ').trim();
    const alvo = classeDe([p.nome, p.numero, p.modelos, p.responsavel].join(' ')).replace(/-/g, ' ');
    if (t && !alvo.includes(t)) return false;
  }
  return true;
}

function renderQuadro() {
  const lista = estado.projetos.filter(visivel).filter(passaFiltro).sort((a, b) => a.numero.localeCompare(b.numero));
  let h = '';
  for (let e = 0; e < ETAPAS.length; e++) {
    if (e >= 2) {
      const g = e - 2;
      h += `<div class="marcador-gate" data-ajuda="gate${g + 1}"><span class="bola-gate">${GATES[g].sigla}</span><span class="linha-gate"></span></div>`;
    }
    const cartoes = lista.filter(p => p.etapaAtual === e);
    h += `
      <div class="coluna" data-etapa="${e}">
        <div class="coluna-cab" ${e === 0 ? 'data-ajuda="colunaIdeia"' : ''}>
          <span class="coluna-num">${e}</span>
          <span class="coluna-nome">${ETAPAS[e]}</span>
          ${e === 0 ? `<span class="coluna-cadeado" title="Projetos sigilosos só aparecem para a Engenharia">${icone('cadeado')}</span>` : ''}
          <span class="coluna-qtd" aria-label="${cartoes.length} projetos">${cartoes.length}</span>
        </div>
        <div class="coluna-cartoes">
          ${cartoes.map(cartaoHTML).join('') || '<p class="coluna-vazia">Nenhum projeto</p>'}
        </div>
      </div>`;
  }
  $('#quadro').innerHTML = h;
}

function cartaoHTML(p) {
  const prog = progressoEtapa(p);
  const al = alertas(p);
  let pe = '';
  if (p.tipo === 'Pedido especial' && p.etapaAtual <= 1) {
    const pr = prazoResposta(p);
    const cls = !pr ? '' : pr.respondido ? 'ok' : pr.vencido ? 'vencido' : pr.faltam <= 1 ? 'urgente' : 'atencao';
    pe = `<div class="cartao-pe pe-${cls}" data-ajuda="pe_contador">${icone('relogio')} Resposta ao Comercial: ${esc(textoPrazoResposta(pr))}</div>`;
  }
  return `
    <article class="cartao tipo-${classeDe(p.tipo)}" data-id="${p.id}" draggable="${podeEditar()}" tabindex="0"
             aria-label="Abrir projeto ${esc(p.numero)} ${esc(p.nome)}" data-ajuda="cartao">
      <div class="cartao-topo">
        <span class="cartao-num">${esc(p.numero)}</span>
        ${p.sigiloso ? `<span class="selo selo-sigilo">${icone('cadeado')} Sigiloso</span>` : ''}
        ${p.exemplo ? '<span class="selo selo-exemplo">Exemplo</span>' : ''}
      </div>
      <h3 class="cartao-nome">${esc(p.nome || 'Projeto sem nome')}</h3>
      ${p.tipo ? `<span class="etiqueta tipo-${classeDe(p.tipo)}">${esc(p.tipo)}</span>` : '<span class="etiqueta">Tipo não definido</span>'}
      <div class="cartao-info">
        <span>${icone('usuario')} ${esc(p.responsavel || 'Sem responsável')}</span>
        <span>${icone('calendario')} ${p.prazo ? fmtData(p.prazo) : 'Sem prazo'}</span>
      </div>
      <div class="progresso" title="Preenchimento da etapa atual">
        <div class="progresso-barra"><span style="width:${prog}%"></span></div>
        <span class="progresso-txt">Etapa ${p.etapaAtual}: ${prog}% preenchida</span>
      </div>
      ${pe}
      ${al.length ? `<ul class="alertas">${al.map(a => `<li class="alerta alerta-${a.chave}" data-ajuda="${a.chave}">${icone('alerta')} ${esc(a.texto)}</li>`).join('')}</ul>` : ''}
    </article>`;
}

function abrirProjeto(id) { location.hash = '#/projeto/' + id; }

// Arrastar e soltar
let arrastandoId = null;
document.addEventListener('dragstart', ev => {
  const c = ev.target.closest && ev.target.closest('.cartao');
  if (!c) return;
  if (!podeEditar()) { ev.preventDefault(); return; }
  arrastandoId = c.dataset.id;
  ev.dataTransfer.effectAllowed = 'move';
  ev.dataTransfer.setData('text/plain', arrastandoId);
  c.classList.add('arrastando');
  esconderBalao();
});
document.addEventListener('dragend', () => {
  arrastandoId = null;
  $$('.cartao.arrastando').forEach(c => c.classList.remove('arrastando'));
  $$('.coluna.alvo').forEach(c => c.classList.remove('alvo'));
});
document.addEventListener('dragover', ev => {
  const col = ev.target.closest && ev.target.closest('.coluna');
  if (!col || !arrastandoId) return;
  ev.preventDefault();
  $$('.coluna.alvo').forEach(c => c !== col && c.classList.remove('alvo'));
  col.classList.add('alvo');
});
document.addEventListener('drop', ev => {
  const col = ev.target.closest && ev.target.closest('.coluna');
  if (!col || !arrastandoId) return;
  ev.preventDefault();
  const p = proj(arrastandoId);
  col.classList.remove('alvo');
  if (p) tentarMover(p, Number(col.dataset.etapa));
});

function tentarMover(p, destino) {
  const e = p.etapaAtual;
  if (destino === e) return;
  if (destino < e) {
    avisar('Não é possível voltar etapa pelo mural',
      `<p>O projeto <strong>${esc(p.nome)}</strong> já passou da etapa ${destino} · ${ETAPAS[destino]}.</p>
       <p>Se for preciso refazer algo, abra a folha e registre uma ação nova no bloco 5.</p>`, p);
    return;
  }
  if (destino > e + 1) {
    avisar('Uma etapa de cada vez',
      `<p>O projeto está na etapa ${e} · ${ETAPAS[e]}. Ele só pode ir para a etapa ${e + 1} · ${ETAPAS[e + 1]}.</p>
       <p>O método não deixa pular etapa.</p>`, p);
    return;
  }
  const g = gateApos(e);
  if (g !== null && !gateOk(p, g)) {
    const blq = bloqueiosGate(p, g);
    avisar(`O ${GATES[g].sigla} ainda não foi aprovado`,
      `<p>Para passar de <strong>${e} · ${ETAPAS[e]}</strong> para <strong>${e + 1} · ${ETAPAS[e + 1]}</strong>,
       o <strong>${GATES[g].sigla} · ${GATES[g].nome}</strong> precisa ser aprovado por ${esc(aprovadoresGate(p, g))}.</p>
       <p class="gate-pergunta">"${GATES[g].pergunta}"</p>
       ${blq.length
        ? `<div class="caixa-bloqueio"><h3>${icone('alerta')} O que ainda falta</h3><ul>${blq.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>`
        : `<div class="caixa-ok">${icone('check')} Tudo o que o método pede está pronto. Falta só a aprovação de ${esc(aprovadoresGate(p, g))}.</div>`}`, p);
    return;
  }
  avancarEtapa(p);
}

function avancarEtapa(p) {
  const e = p.etapaAtual;
  if (e >= 5) return;
  const g = gateApos(e);
  if (g !== null && !gateOk(p, g)) { tentarMover(p, e + 1); return; }
  p.etapas[e].status = 'Concluída';
  if (!p.etapas[e].data) p.etapas[e].data = hojeISO();
  p.etapaAtual = e + 1;
  if (p.etapas[e + 1].status === 'Não iniciada') p.etapas[e + 1].status = 'Em andamento';
  p.etapas[e + 1].data = hojeISO();
  registrar(p, `Avançou para a etapa ${e + 1} · ${ETAPAS[e + 1]}`);
  salvar();
  fecharModal();
  aviso(`${p.numero} avançou para a etapa ${e + 1} · ${ETAPAS[e + 1]}.`);
  atualizarTela();
}

function proximoNumero() {
  const ano = new Date().getFullYear();
  const seq = estado.projetos
    .map(p => p.numero.match(new RegExp(`^PP-${ano}-(\\d+)$`)))
    .filter(Boolean).map(m => Number(m[1]));
  return `PP-${ano}-${String((seq.length ? Math.max(...seq) : 0) + 1).padStart(3, '0')}`;
}

function novoProjeto() {
  const p = projetoVazio();
  p.numero = proximoNumero();
  registrar(p, 'Criou o projeto');
  estado.projetos.push(p);
  salvar();
  abrirProjeto(p.id);
  setTimeout(() => { const el = $('#f-nome'); if (el) el.focus(); }, 60);
}

// =====================================================================
// Folha do projeto
// =====================================================================
function attrs(id, caminho, rotulo, extra = '') {
  return `id="${id}" data-c="${caminho}" data-rotulo="${esc(rotulo)}" aria-label="${esc(rotulo)}" ${podeEditar() ? '' : 'disabled'} ${extra}`;
}

// Gera um campo com rótulo (ou sem, quando dentro de tabela)
function campo(o) {
  const v = o.valor ?? '';
  const base = attrs(o.id, o.c, o.rotulo, o.num ? 'data-num="1"' : '');
  let ctrl;
  if (o.tipo === 'auto') {
    ctrl = `<textarea ${base} rows="1" class="auto" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  } else if (o.tipo === 'textarea') {
    ctrl = `<textarea ${base} rows="${o.linhas || 3}" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  } else if (o.tipo === 'select') {
    ctrl = `<select ${base} class="${o.classeValor || ''}">${o.opcoes.map(op => {
      const [val, txt] = Array.isArray(op) ? op : [op, op];
      return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(txt)}</option>`;
    }).join('')}</select>`;
  } else if (o.tipo === 'checkbox') {
    ctrl = `<input type="checkbox" ${base} ${v ? 'checked' : ''}>`;
  } else {
    ctrl = `<input type="${o.tipo || 'text'}" ${base} value="${esc(v)}" ${o.lista ? `list="${o.lista}"` : ''} placeholder="${esc(o.ph || '')}" autocomplete="off">`;
  }
  if (o.solto) return `<span class="campo-solto" data-ajuda="${o.ajuda}">${ctrl}</span>`;
  if (o.tipo === 'checkbox') return `<label class="campo campo-check ${o.classe || ''}" data-ajuda="${o.ajuda}">${ctrl}<span>${esc(o.rotulo)}</span></label>`;
  return `<label class="campo ${o.classe || ''}" data-ajuda="${o.ajuda}"><span class="rotulo">${esc(o.rotulo)}</span>${ctrl}</label>`;
}

function botaoRemover(lista, i, rotulo) {
  if (!podeEditar()) return '';
  return `<button class="botao-icone" data-acao="remover" data-lista="${lista}" data-i="${i}" title="Remover ${esc(rotulo)}" aria-label="Remover ${esc(rotulo)}">${icone('lixeira')}</button>`;
}
function botaoAdicionar(id, lista, texto) {
  if (!podeEditar()) return '';
  return `<button class="botao-add" id="${id}" data-acao="add" data-lista="${lista}">${icone('mais')} ${texto}</button>`;
}

function blocoHTML(p, n, titulo, chave, corpo) {
  const atual = BLOCOS_DA_ETAPA[p.etapaAtual].includes(n);
  return `
    <section class="bloco ${atual ? 'atual' : 'esmaecido'}" id="bloco-${n}">
      <header class="bloco-cab" data-ajuda="${chave}">
        <span class="bloco-num">${n}</span>
        <h2>${titulo}</h2>
        <span class="bloco-info">${icone('info')}</span>
        ${atual ? '<span class="selo selo-atual">Etapa atual</span>' : ''}
      </header>
      <div class="bloco-corpo">${corpo}</div>
      ${anexosHTML(p, n)}
    </section>`;
}

function renderFolha(p, focoId = null, paraTopo = false) {
  projetoAberto = p.id;
  document.body.dataset.tela = 'folha';
  const y = window.scrollY;
  const ed = podeEditar();
  const cabAtual = BLOCOS_DA_ETAPA[p.etapaAtual].includes('cab');

  $('#conteudo').innerHTML = `
    <section class="folha ${ed ? '' : 'somente-leitura'}">
      <div class="folha-topo">
        <a href="#/${perfil === 'Comercial' ? 'comercial' : 'mural'}" class="botao-sec">${icone('voltar')} ${perfil === 'Comercial' ? 'Visão Comercial' : 'Mural'}</a>
        <div class="folha-titulo">
          <span class="folha-num" data-ajuda="numero">${esc(p.numero)}</span>
          <h1 id="titulo-projeto">${esc(p.nome || 'Projeto sem nome')}</h1>
          ${p.exemplo ? '<span class="selo selo-exemplo">Projeto de exemplo</span>' : ''}
        </div>
        <button class="botao-sec" data-acao="imprimir">${icone('impressora')} Imprimir A3</button>
      </div>
      ${ed ? '' : `<p class="aviso-leitura">${icone('olho')} Perfil <strong>${perfil}</strong>: ${perfil === 'Aprovador' ? 'você pode aprovar gates e comentar (clique num gate na barra).' : 'somente leitura.'}</p>`}

      <div class="fixo-topo">
        <div id="barra-etapas">${barraEtapasHTML(p)}</div>
        <div id="prox-passo">${proximoPassoHTML(p)}</div>
      </div>

      ${p.tipo === 'Pedido especial' ? pedidoEspecialHTML(p) : ''}

      <section class="bloco bloco-cabecalho ${cabAtual ? 'atual' : 'esmaecido'}" id="bloco-cab">
        <header class="bloco-cab"><h2>Cabeçalho</h2>${cabAtual ? '<span class="selo selo-atual">Etapa atual</span>' : ''}</header>
        <div class="grade-cab">
          <div class="campo campo-fixo" data-ajuda="numero"><span class="rotulo">Nº</span><span class="valor-fixo">${esc(p.numero)}</span></div>
          ${campo({ id: 'f-nome', c: 'nome', rotulo: 'Projeto', ajuda: 'nome', valor: p.nome, classe: 'larg-2', ph: 'Ex.: Suporte de TV giratório sob a beliche' })}
          ${campo({ id: 'f-tipo', c: 'tipo', rotulo: 'Tipo', ajuda: 'tipo', valor: p.tipo, tipo: 'select', opcoes: [['', 'Escolha...'], ...TIPOS] })}
          ${campo({ id: 'f-origem', c: 'origem', rotulo: 'Origem', ajuda: 'origem', valor: p.origem, tipo: 'select', opcoes: [['', 'Escolha...'], ...ORIGENS] })}
          ${campo({ id: 'f-inicio', c: 'inicio', rotulo: 'Início', ajuda: 'inicio', valor: p.inicio, tipo: 'date' })}
          ${campo({ id: 'f-prazo', c: 'prazo', rotulo: 'Prazo (data)', ajuda: 'prazo', valor: p.prazo, tipo: 'date' })}
          ${campo({ id: 'f-metaTexto', c: 'metaTexto', rotulo: 'Meta', ajuda: 'prazo', valor: p.metaTexto, ph: 'Ex.: Expo Motorhome 2026' })}
          ${campo({ id: 'f-responsavel', c: 'responsavel', rotulo: 'Responsável', ajuda: 'responsavel', valor: p.responsavel })}
          ${campo({ id: 'f-modelos', c: 'modelos', rotulo: 'Modelo(s)', ajuda: 'modelos', valor: p.modelos, ph: 'Ex.: SI 8.5 e SI 8.9' })}
          ${campo({ id: 'f-tema', c: 'tema', rotulo: 'Tema de qualidade', ajuda: 'temaProjeto', valor: p.tema, tipo: 'select', opcoes: [['', 'Sem tema'], ...temasOrdenados((estado.temas || []).filter(x => x.ativo !== false || x.id === p.tema)).map(x => [x.id, x.nome + (notaTema(x) !== null ? ' · nota ' + notaTema(x) : '')])] })}
          ${campo({ id: 'f-sigiloso', c: 'sigiloso', rotulo: 'Sigiloso (só a Engenharia vê)', ajuda: 'sigiloso', valor: p.sigiloso, tipo: 'checkbox' })}
        </div>
        <fieldset class="equipe" data-ajuda="equipe">
          <legend>Equipe</legend>
          <div class="grade-equipe">
            ${EQUIPE.map(([k, t]) => campo({ id: `f-equipe-${k}`, c: `equipe.${k}`, rotulo: t, ajuda: 'equipe', valor: p.equipe[k] })).join('')}
          </div>
        </fieldset>
      </section>

      <div class="folha-colunas">
        <div class="folha-col">
          ${blocoHTML(p, 1, 'Por quê?', 'b1', campo({ id: 'f-b1', c: 'b1_porque', rotulo: 'Por quê? (3 a 5 linhas)', ajuda: 'b1', valor: p.b1_porque, tipo: 'textarea', linhas: 5, ph: 'Quem pediu, qual o problema, para quem, com números se tiver.' }))}
          ${blocoHTML(p, 2, 'Requisitos e metas', 'b2', bloco2HTML(p))}
          ${blocoHTML(p, 3, 'Opções estudadas', 'b3', bloco3HTML(p))}
          ${blocoHTML(p, 4, 'Análise prévia de riscos (FMEA simplificado)', 'b4', bloco4HTML(p))}
        </div>
        <div class="folha-col">
          ${blocoHTML(p, 5, 'Plano de ação', 'b5', bloco5HTML(p))}
          ${blocoHTML(p, 6, 'Protótipo e testes', 'b6', bloco6HTML(p))}
          ${blocoHTML(p, 7, 'Industrialização e liberação', 'b7', bloco7HTML(p))}
          ${blocoHTML(p, 8, 'Acompanhamento e lições', 'b8', bloco8HTML(p))}
        </div>
      </div>

      <section class="historico" data-ajuda="historico">
        <h2>${icone('historico')} Histórico</h2>
        <div id="historico-lista">${historicoHTML(p)}</div>
      </section>

      <section class="status-assistente" aria-labelledby="status-assistente-titulo">
        <h2 id="status-assistente-titulo">Status para o assistente</h2>
        <pre id="status-assistente">${esc(statusAssistente(p))}</pre>
      </section>
    </section>
    <datalist id="lista-riscos">${RISCOS_SUGERIDOS.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;

  if (paraTopo) window.scrollTo(0, 0); else window.scrollTo(0, y);
  if (focoId) { const el = document.getElementById(focoId); if (el) el.focus({ preventScroll: true }); }
}

// ---------- Barra de etapas e gates ----------
function barraEtapasHTML(p) {
  const prox = proximoPasso(p);
  let h = '<div class="etapas" data-ajuda="barra">';
  for (let e = 0; e < ETAPAS.length; e++) {
    if (e >= 2) {
      const g = e - 2;
      const st = p.gates[g].status;
      const destaque = (prox.acao === 'gate' && prox.g === g) ? 'gate-destaque' : '';
      h += `<button class="gate st-${classeDe(st)} ${destaque}" id="gate-${g}" data-acao="abrir-gate" data-g="${g}" data-ajuda="gate${g + 1}"
              aria-label="${GATES[g].sigla} ${GATES[g].nome}: ${st}">
              <span class="gate-sigla">${GATES[g].sigla}</span><span class="gate-st">${st === 'Não se aplica' ? 'N/A' : st}</span></button>`;
    }
    const st = p.etapas[e].status;
    const atual = e === p.etapaAtual;
    h += `<button class="etapa st-${classeDe(st)} ${atual ? 'etapa-atual' : ''}" data-acao="abrir-etapa" data-e="${e}"
            aria-label="Etapa ${e} ${ETAPAS[e]}: ${st}${atual ? ' (etapa atual)' : ''}">
            <span class="etapa-n">${e}</span>
            <span class="etapa-txt"><span class="etapa-nome">${ETAPAS[e]}</span>
            <span class="etapa-st">${atual ? 'Atual · ' + progressoEtapa(p) + '%' : st}</span></span>
          </button>`;
  }
  return h + '</div>';
}

// ---------- Painel "Próximo passo" ----------
function proximoPassoHTML(p) {
  const pp = proximoPasso(p);
  let botao = '';
  if (pp.acao === 'campo' && podeEditar()) botao = `<button class="botao" data-acao="ir-campo" data-alvo="${pp.alvo}">Ir para o campo ${icone('seta')}</button>`;
  if (pp.acao === 'concluir' && podeEditar()) botao = `<button class="botao" data-acao="concluir-etapa">${icone('check')} Marcar como concluída</button>`;
  if (pp.acao === 'gate') botao = `<button class="botao" data-acao="abrir-gate" data-g="${pp.g}">Abrir o ${GATES[pp.g].sigla} ${icone('seta')}</button>`;
  if (pp.acao === 'avancar' && podeEditar()) botao = `<button class="botao" data-acao="avancar">Avançar para a etapa ${p.etapaAtual + 1} ${icone('seta')}</button>`;
  return `
    <div class="proximo ${pp.acao === 'fim' ? 'proximo-fim' : ''}" data-ajuda="proximo">
      <span class="proximo-ic">${icone(pp.acao === 'fim' ? 'bandeira' : 'proximo')}</span>
      <div class="proximo-txt"><strong>Próximo passo</strong><span>${esc(pp.texto)}</span></div>
      ${botao}
    </div>`;
}

// ---------- Pedido especial ----------
function pedidoEspecialHTML(p) {
  const pr = prazoResposta(p);
  const cls = !pr ? '' : pr.respondido ? 'ok' : pr.vencido ? 'vencido' : pr.faltam <= 1 ? 'urgente' : 'atencao';
  const pe = p.pedidoEspecial;
  return `
    <section class="pedido-especial">
      <div class="pe-cab">
        <h2>Pedido especial: 3 perguntas obrigatórias</h2>
        <div class="pe-contador pe-${cls}" data-ajuda="pe_contador">${icone('relogio')}
          <span><strong>Resposta ao Comercial em até 3 dias úteis</strong><br>${esc(textoPrazoResposta(pr))}</span>
        </div>
      </div>
      <div class="pe-grade">
        ${campo({ id: 'pe-daParaFazer', c: 'pedidoEspecial.daParaFazer', rotulo: 'Dá para fazer?', ajuda: 'pe_dar', valor: pe.daParaFazer, tipo: 'textarea', linhas: 2 })}
        ${campo({ id: 'pe-qualRisco', c: 'pedidoEspecial.qualRisco', rotulo: 'Qual o risco?', ajuda: 'pe_risco', valor: pe.qualRisco, tipo: 'textarea', linhas: 2 })}
        ${campo({ id: 'pe-quantasHoras', c: 'pedidoEspecial.quantasHoras', rotulo: 'Quantas horas?', ajuda: 'pe_horas', valor: pe.quantasHoras, tipo: 'textarea', linhas: 2 })}
      </div>
    </section>`;
}

// ---------- Bloco 2 ----------
function bloco2HTML(p) {
  const linhas = p.b2_requisitos.map((q, i) => `
    <tr>
      <td>${campo({ solto: true, id: `b2-${i}-requisito`, c: `b2_requisitos.${i}.requisito`, rotulo: `Bloco 2 · Requisito ${i + 1}`, ajuda: 'b2_requisito', valor: q.requisito , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b2-${i}-meta`, c: `b2_requisitos.${i}.meta`, rotulo: `Bloco 2 · Meta do requisito ${i + 1}`, ajuda: 'b2_meta', valor: q.meta , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b2-${i}-atingiu`, c: `b2_requisitos.${i}.atingiu`, rotulo: `Bloco 2 · Atingiu? (requisito ${i + 1})`, ajuda: 'b2_atingiu', valor: q.atingiu, tipo: 'select', opcoes: [['', '—'], 'Sim', 'Não', 'Não se aplica'], classeValor: 'v-' + classeDe(q.atingiu) })}</td>
      <td>${campo({ solto: true, id: `b2-${i}-obs`, c: `b2_requisitos.${i}.obs`, rotulo: `Bloco 2 · Observação ${i + 1}`, ajuda: 'b2_obs', valor: q.obs , tipo: 'auto' })}</td>
      <td class="col-acao">${botaoRemover('b2_requisitos', i, `requisito ${i + 1}`)}</td>
    </tr>`).join('');
  return `
    <div class="tabela-rolagem"><table class="tabela t-b2">
      <thead><tr><th data-ajuda="b2_requisito">Requisito</th><th data-ajuda="b2_meta">Meta medível</th><th data-ajuda="b2_atingiu">Atingiu?</th><th data-ajuda="b2_obs">Obs.</th><th class="col-acao"></th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="5" class="vazio-tabela">Nenhum requisito ainda.</td></tr>'}</tbody>
    </table></div>
    ${botaoAdicionar('add-b2', 'b2_requisitos', 'Requisito')}`;
}

// ---------- Bloco 3 ----------
function bloco3HTML(p) {
  const linhas = p.b3_opcoes.map((o, i) => `
    <tr class="${o.escolhida ? 'linha-escolhida' : ''}">
      <td>${campo({ solto: true, id: `b3-${i}-opcao`, c: `b3_opcoes.${i}.opcao`, rotulo: `Bloco 3 · Opção ${i + 1}`, ajuda: 'b3_opcao', valor: o.opcao , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b3-${i}-pros`, c: `b3_opcoes.${i}.pros`, rotulo: `Bloco 3 · Prós da opção ${i + 1}`, ajuda: 'b3_pros', valor: o.pros , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b3-${i}-contras`, c: `b3_opcoes.${i}.contras`, rotulo: `Bloco 3 · Contras da opção ${i + 1}`, ajuda: 'b3_contras', valor: o.contras , tipo: 'auto' })}</td>
      <td class="col-centro">${campo({ solto: true, id: `b3-${i}-escolhida`, c: `b3_opcoes.${i}.escolhida`, rotulo: `Bloco 3 · Opção ${i + 1} escolhida`, ajuda: 'b3_escolhida', valor: o.escolhida, tipo: 'checkbox' })}</td>
      <td class="col-acao">${botaoRemover('b3_opcoes', i, `opção ${i + 1}`)}</td>
    </tr>`).join('');
  return `
    <div class="tabela-rolagem"><table class="tabela t-b3">
      <thead><tr><th data-ajuda="b3_opcao">Opção</th><th data-ajuda="b3_pros">Prós</th><th data-ajuda="b3_contras">Contras</th><th data-ajuda="b3_escolhida" class="col-centro">Escolhida</th><th class="col-acao"></th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="5" class="vazio-tabela">Nenhuma opção ainda.</td></tr>'}</tbody>
    </table></div>
    ${botaoAdicionar('add-b3', 'b3_opcoes', 'Opção')}`;
}

// ---------- Bloco 4 (FMEA) ----------
function seloR(R, id = '', ajuda = 'b4_r', prefixo = 'R') {
  const n = nivelR(R);
  return `<span class="selo-r ${n.classe}" ${id ? `id="${id}"` : ''} data-ajuda="${ajuda}">${prefixo} ${R || '—'} · ${n.texto}</span>`;
}
const OPC_G = [['', '—'], [1, '1 · incômodo'], [2, '2 · reclamação ou retrabalho'], [3, '3 · segurança ou dano grave']];
const OPC_C = [['', '—'], [1, '1 · rara'], [2, '2 · pode acontecer'], [3, '3 · vai acontecer']];
const OPC_R = [['', '—'], [1, '1 · Baixo'], [2, '2 · Baixo'], [3, '3 · Médio'], [4, '4 · Médio'], [6, '6 · Alto'], [9, '9 · Alto']];

function bloco4HTML(p) {
  const legenda = `
    <div class="legenda-r">
      <span>R = Gravidade × Chance</span>
      ${seloR(1, '', 'b4_r', 'R')} ${seloR(3, '', 'b4_r', 'R')} ${seloR(6, '', 'b4_r', 'R')} ${seloR(9, '', 'b4_r', 'R')}
    </div>`;
  const riscos = p.b4_riscos.map((r, i) => {
    const R = calcR(r);
    const ok = riscoTestadoOk(p, i);
    return `
    <div class="risco ${R >= 6 ? 'risco-alto' : ''}" id="risco-${i}">
      <div class="risco-cab">
        <span class="risco-num">Risco ${i + 1}</span>
        ${campo({ solto: true, id: `b4-${i}-tipo`, c: `b4_riscos.${i}.tipo`, rotulo: `Risco ${i + 1} · Produto ou Processo`, ajuda: 'b4_tipo', valor: r.tipo, tipo: 'select', opcoes: ['Produto', 'Processo'] })}
        ${campo({ solto: true, id: `b4-${i}-risco`, c: `b4_riscos.${i}.risco`, rotulo: `Risco ${i + 1} · Risco`, ajuda: 'b4_risco', valor: r.risco, lista: 'lista-riscos', ph: 'Escolha da lista ou digite' })}
        ${botaoRemover('b4_riscos', i, `risco ${i + 1}`)}
      </div>
      ${campo({ id: `b4-${i}-oQuePodeAcontecer`, c: `b4_riscos.${i}.oQuePodeAcontecer`, rotulo: 'O que pode acontecer', ajuda: 'b4_oque', valor: r.oQuePodeAcontecer, tipo: 'auto' })}
      <div class="risco-gcr">
        ${campo({ id: `b4-${i}-g`, c: `b4_riscos.${i}.g`, rotulo: 'Gravidade (G)', ajuda: 'b4_g', valor: r.g, tipo: 'select', num: true, opcoes: OPC_G })}
        <span class="vezes" aria-hidden="true">×</span>
        ${campo({ id: `b4-${i}-c`, c: `b4_riscos.${i}.c`, rotulo: 'Chance (C)', ajuda: 'b4_c', valor: r.c, tipo: 'select', num: true, opcoes: OPC_C })}
        <span class="vezes" aria-hidden="true">=</span>
        <div class="campo"><span class="rotulo">R</span>${seloR(R, `b4-${i}-R`)}</div>
      </div>
      <div class="risco-acao">
        ${campo({ id: `b4-${i}-comoEvitar`, c: `b4_riscos.${i}.comoEvitar`, rotulo: 'Como evitar', ajuda: 'b4_evitar', valor: r.comoEvitar, tipo: 'auto' })}
        ${campo({ id: `b4-${i}-comoTestar`, c: `b4_riscos.${i}.comoTestar`, rotulo: 'Como testar', ajuda: 'b4_testar', valor: r.comoTestar, tipo: 'auto' })}
        ${campo({ id: `b4-${i}-rDepois`, c: `b4_riscos.${i}.rDepois`, rotulo: 'R depois', ajuda: 'b4_rdepois', valor: r.rDepois, tipo: 'select', num: true, opcoes: OPC_R, classe: 'campo-rdepois', classeValor: 'sel-' + nivelR(r.rDepois).classe })}
      </div>
      ${R >= 6 && !ok ? `<p class="risco-aviso">${icone('alerta')} Risco alto: precisa de um teste aprovado no bloco 6 e "R depois" menor que 6 antes do G3.</p>` : ''}
    </div>`;
  }).join('');
  return legenda + (riscos || '<p class="vazio-tabela">Nenhum risco ainda. O FMEA é feito entre o G2 e o G3.</p>') + botaoAdicionar('add-b4', 'b4_riscos', 'Risco');
}

// ---------- Bloco 5 ----------
function bloco5HTML(p) {
  const pp = progressoPlano(p);
  const linhas = p.b5_plano.map((a, i) => `
    <tr class="${estaCancelada(a) ? 'linha-cancelada' : estaBloqueada(a) ? 'linha-depois' : ''}">
      <td>${campo({ solto: true, id: `b5-${i}-oQueFazer`, c: `b5_plano.${i}.oQueFazer`, rotulo: `Bloco 5 · Ação ${i + 1}`, ajuda: 'b5_oque', valor: a.oQueFazer, ph: 'Comece com verbo' , tipo: 'auto' })}
        ${estaCancelada(a) ? `<span class="b5-nota">Cancelada: ${esc(a.cancelada || 'sem motivo')}</span>` : estaBloqueada(a) ? `<span class="b5-nota">${icone('relogio')} Depois de: ${esc(predecessora(a).t.oQueFazer.slice(0, 60))}</span>` : ''}
        ${!vazio(a.id) ? `<button class="botao-link b5-abrir" data-acao="b5-abrir-tarefa" data-tid="${a.id}" data-ajuda="b5_replanejar">Depende de, replanejar...</button>` : ''}</td>
      <td>${campo({ solto: true, id: `b5-${i}-quem`, c: `b5_plano.${i}.quem`, rotulo: `Bloco 5 · Quem faz a ação ${i + 1}`, ajuda: 'b5_quem', valor: a.quem })}</td>
      <td>${campo({ solto: true, id: `b5-${i}-prazo`, c: `b5_plano.${i}.prazo`, rotulo: `Bloco 5 · Prazo da ação ${i + 1}`, ajuda: 'b5_prazo', valor: a.prazo, tipo: 'date' })}</td>
      <td>${campo({ solto: true, id: `b5-${i}-status`, c: `b5_plano.${i}.status`, rotulo: `Bloco 5 · Status da ação ${i + 1}`, ajuda: 'b5_status', valor: a.status, tipo: 'select', opcoes: STATUS_TAREFA, classeValor: 'v-' + classeDe(a.status) })}</td>
      <td class="col-acao">${botaoRemover('b5_plano', i, `ação ${i + 1}`)}</td>
    </tr>`).join('');
  return `
    <div class="tabela-rolagem"><table class="tabela t-b5">
      <thead><tr><th data-ajuda="b5_oque">O que fazer</th><th data-ajuda="b5_quem">Quem</th><th data-ajuda="b5_prazo">Prazo</th><th data-ajuda="b5_status">Status</th><th class="col-acao"></th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="5" class="vazio-tabela">Nenhuma ação ainda.</td></tr>'}</tbody>
    </table></div>
    <div class="b5-rodape">
      ${pp.total ? `<span class="b5-progresso" data-ajuda="b5_progresso"><strong>${pp.feitas} de ${pp.total}</strong> ações feitas (${pp.pct}%)</span>` : ''}
      ${projetoSemProximaAcao(p) ? `<span class="b5-sem-acao">${icone('alerta')} Sem próxima ação: crie a próxima tarefa</span>` : ''}
      ${botaoAdicionar('add-b5', 'b5_plano', 'Ação')}
      <a class="botao-link" href="#/tarefas/${p.id}" data-ajuda="b5_kanban">${icone('seta')} Ver estas ações no Kanban de tarefas</a>
    </div>`;
}

// ---------- Bloco 6 ----------
function bloco6HTML(p) {
  const pr = p.b6_prototipo;
  const opRiscos = [['', '—'], ...p.b4_riscos.map((r, i) => [i + 1, `${i + 1} · ${r.risco || 'sem nome'}`])];
  const linhas = pr.testes.map((t, j) => `
    <tr class="${t.passou === 'Não' ? 'linha-falhou' : ''}">
      <td>${campo({ solto: true, id: `b6-${j}-riscoN`, c: `b6_prototipo.testes.${j}.riscoN`, rotulo: `Bloco 6 · Risco do teste ${j + 1}`, ajuda: 'b6_riscoN', valor: t.riscoN, tipo: 'select', num: true, opcoes: opRiscos })}</td>
      <td>${campo({ solto: true, id: `b6-${j}-teste`, c: `b6_prototipo.testes.${j}.teste`, rotulo: `Bloco 6 · Teste ${j + 1}`, ajuda: 'b6_teste', valor: t.teste , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b6-${j}-resultado`, c: `b6_prototipo.testes.${j}.resultado`, rotulo: `Bloco 6 · Resultado do teste ${j + 1}`, ajuda: 'b6_resultado', valor: t.resultado , tipo: 'auto' })}</td>
      <td>${campo({ solto: true, id: `b6-${j}-passou`, c: `b6_prototipo.testes.${j}.passou`, rotulo: `Bloco 6 · Teste ${j + 1} passou?`, ajuda: 'b6_passou', valor: t.passou, tipo: 'select', opcoes: [['', '—'], 'Sim', 'Não', 'Em teste'], classeValor: 'v-' + classeDe(t.passou) })}</td>
      <td class="col-acao">${botaoRemover('b6_prototipo.testes', j, `teste ${j + 1}`)}</td>
    </tr>
    ${t.passou === 'Não' ? `<tr class="linha-falhou-aviso"><td colspan="5">${icone('alerta')} Não passou: registre uma ação nova no bloco 5 e repita o teste.
      ${podeEditar() ? `<button class="botao-link" data-acao="acao-do-teste" data-j="${j}">${icone('mais')} Criar ação no bloco 5</button>` : ''}</td></tr>` : ''}`).join('');
  return `
    <div class="linha-checks">
      ${campo({ id: 'f-b6-identificado', c: 'b6_prototipo.identificadoNaLinha', rotulo: 'Protótipo identificado na linha', ajuda: 'b6_identificado', valor: pr.identificadoNaLinha, tipo: 'checkbox' })}
      ${campo({ id: 'f-b6-tempo', c: 'b6_prototipo.tempoExtraPlanejado', rotulo: 'Tempo extra planejado', ajuda: 'b6_tempo', valor: pr.tempoExtraPlanejado, tipo: 'checkbox' })}
    </div>
    <div class="tabela-rolagem"><table class="tabela t-b6">
      <thead><tr><th data-ajuda="b6_riscoN">Risco nº</th><th data-ajuda="b6_teste">Teste</th><th data-ajuda="b6_resultado">Resultado</th><th data-ajuda="b6_passou">Passou?</th><th class="col-acao"></th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="5" class="vazio-tabela">Nenhum teste ainda. Um teste para cada risco alto do bloco 4.</td></tr>'}</tbody>
    </table></div>
    ${botaoAdicionar('add-b6', 'b6_prototipo.testes', 'Teste')}`;
}

// ---------- Bloco 7 ----------
function bloco7HTML(p) {
  return `<ol class="lista-b7">${ITENS_B7.map(([k, t]) => `
    <li data-ajuda="b7_item">
      <span class="b7-txt">${esc(t)}</span>
      ${campo({ solto: true, id: `b7-${k}`, c: `b7_liberacao.${k}`, rotulo: `Bloco 7 · ${t}`, ajuda: 'b7_item', valor: p.b7_liberacao[k], tipo: 'select', opcoes: ['Pendente', 'OK', 'Não se aplica'], classeValor: 'v-' + classeDe(p.b7_liberacao[k]) })}
    </li>`).join('')}</ol>`;
}

// ---------- Bloco 8 ----------
function bloco8HTML(p) {
  const a = p.b8_acompanhamento;
  const c = (k, rotulo, ajuda, extra = {}) => campo({ id: `b8-${k}`, c: `b8_acompanhamento.${k}`, rotulo, ajuda, valor: a[k], ...extra });
  return `
    ${c('primeirosCarros', 'Primeiros carros (nº de série)', 'b8_primeiros')}
    <div class="grade-2">
      ${c('reclamacoes30', 'Reclamações em 30 dias', 'b8_rec30')}
      ${c('reclamacoes180', 'Reclamações em 180 dias', 'b8_rec180')}
    </div>
    ${c('licoes', 'Lições aprendidas', 'b8_licoes', { tipo: 'textarea', linhas: 3 })}
    <div class="linha-checks">
      ${c('riscosAtualizados', 'Riscos atualizados', 'b8_riscos', { tipo: 'checkbox' })}
      ${c('guiaAtualizado', 'Guia atualizado', 'b8_guia', { tipo: 'checkbox' })}
      ${c('encerradoEm', 'Encerrado em', 'b8_encerrado', { tipo: 'date', classe: 'campo-data' })}
    </div>`;
}

// ---------- Anexos ----------
function tipoAnexo(url) {
  const u = String(url).toLowerCase().split(/[?#]/)[0];
  if (/\.(png|jpe?g|gif|webp|bmp|svg|heic)$/.test(u)) return 'imagem';
  if (/\.pdf$/.test(u)) return 'pdf';
  if (/\/folders?\//.test(u) || u.endsWith('/') || /sharepoint\.com\/.*\/forms\/allitems/.test(u)) return 'pasta';
  return 'link';
}
const NOME_TIPO = { imagem: 'Imagem', pdf: 'PDF', pasta: 'Pasta', link: 'Outro' };

function anexosHTML(p, n) {
  const lista = p.anexos.map((a, i) => ({ a, i })).filter(x => Number(x.a.bloco) === n);
  if (!lista.length && !podeEditar()) return '';
  return `
    <div class="anexos" data-ajuda="anexos">
      ${lista.length ? `<ul class="anexos-lista">${lista.map(({ a, i }) => {
        const t = tipoAnexo(a.url);
        return `<li class="anexo anexo-${t}">
          <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${icone(t)} <span>${esc(a.nome)}</span></a>
          <small>${NOME_TIPO[t]} · ${esc(a.adicionadoPor)} · ${fmtData(a.data)}</small>
          ${podeEditar() ? `<button class="botao-icone" data-acao="remover-anexo" data-i="${i}" title="Remover anexo" aria-label="Remover anexo ${esc(a.nome)}">${icone('x')}</button>` : ''}
        </li>`;
      }).join('')}</ul>` : ''}
      ${podeEditar() ? `<button class="botao-link" data-acao="anexar" data-bloco="${n}">${icone('clipe')} Anexar link</button>` : ''}
    </div>`;
}

// ---------- Histórico ----------
let historicoCompleto = false;
function historicoHTML(p) {
  if (!p.historico.length) return '<p class="vazio-tabela">Nada registrado ainda.</p>';
  const itens = historicoCompleto ? p.historico : p.historico.slice(0, 8);
  return `<ul class="historico-lista">${itens.map(h => `
      <li><span class="h-quando">${fmtDataHora(h.quando)}</span><span class="h-quem">${esc(h.quem)}</span><span class="h-oque">${esc(h.oQue)}</span></li>`).join('')}</ul>
    ${p.historico.length > 8 ? `<button class="botao-link" data-acao="historico-todos">${historicoCompleto ? 'Mostrar menos' : `Mostrar tudo (${p.historico.length})`}</button>` : ''}`;
}

// Atualiza partes que dependem dos dados sem redesenhar a folha (mantém o foco)
function atualizarDerivados(p) {
  $('#barra-etapas').innerHTML = barraEtapasHTML(p);
  $('#prox-passo').innerHTML = proximoPassoHTML(p);
  $('#historico-lista').innerHTML = historicoHTML(p);
  $('#status-assistente').textContent = statusAssistente(p);
}

// Resumo em texto simples para um assistente (ex.: Claude no Chrome) ler a situação direto da tela.
// Usa as mesmas regras da tela (requisitosEtapa, bloqueiosGate): o que falta para pedir o próximo gate.
function statusAssistente(p) {
  const e = p.etapaAtual;
  const linhas = [
    `Projeto: ${p.numero || '(sem número)'}${vazio(p.nome) ? '' : ' · ' + p.nome}`,
    `Tipo: ${vazio(p.tipo) ? '(não informado)' : p.tipo}`,
    `Etapa atual: ${e} · ${ETAPAS[e]} (${p.etapas[e].status})`
  ];
  const g = GATES.findIndex((_, i) => !gateOk(p, i));
  if (g < 0) {
    linhas.push('Próximo gate: nenhum (todos os gates aprovados ou não se aplicam)');
    const falta = e === 5 ? requisitosEtapa(p, 5).filter(x => !x.ok).map(x => x.texto) : [];
    linhas.push(falta.length ? 'Falta para o encerramento:' : 'Falta: nada');
    falta.forEach(t => linhas.push('- ' + t));
    return linhas.join('\n');
  }
  linhas.push(`Próximo gate: ${GATES[g].sigla} · ${GATES[g].nome} (aprovam: ${aprovadoresGate(p, g)})`);
  const campos = [], conclusao = [];
  // Etapas entre a atual e a etapa que antecede o gate: campos exigidos e status "Concluída"
  for (let k = Math.min(e, etapaAntesDoGate(g)); k <= etapaAntesDoGate(g); k++) {
    requisitosEtapa(p, k).filter(x => !x.ok).forEach(x => campos.push(`Etapa ${k}: ${x.texto}`));
    const st = p.etapas[k].status;
    if (st !== 'Concluída' && st !== 'Não se aplica') conclusao.push(`Etapa ${k} · ${ETAPAS[k]}: marcar como concluída (está "${st}").`);
  }
  // Os bloqueios do gate repetem, com outras palavras, os campos da etapa: só entram quando a etapa não aponta nada
  const bloqueios = campos.length ? [] : bloqueiosGate(p, g);
  const unicos = [...new Set([...campos, ...bloqueios, ...conclusao])];
  linhas.push(unicos.length ? `Falta para o ${GATES[g].sigla} (${unicos.length}):` : `Falta para o ${GATES[g].sigla}: nada; pronto para pedir aprovação`);
  unicos.forEach(t => linhas.push('- ' + t));
  return linhas.join('\n');
}

function atualizarTela() {
  if (projetoAberto && proj(projetoAberto)) renderFolha(proj(projetoAberto));
  else if (document.body.dataset.tela === 'comercial') renderComercial();
  else if (document.body.dataset.tela === 'tarefas') renderTarefas();
  else renderMural();
}

// =====================================================================
// Painéis (gate, etapa, anexo, avisos)
// =====================================================================
function abrirModal(titulo, corpo, botoes = '', focoSeletor = null) {
  const m = $('#modal');
  m.classList.remove('modal-largo');
  $('.modal', m).innerHTML = `
    <header class="modal-cab"><h2 id="modal-titulo">${titulo}</h2>
      <button class="botao-icone" data-acao="fechar-modal" aria-label="Fechar">${icone('x')}</button></header>
    <div class="modal-corpo">${corpo}</div>
    <footer class="modal-rodape">${botoes}<button class="botao-sec" data-acao="fechar-modal">Fechar</button></footer>`;
  m.hidden = false;
  document.body.classList.add('com-modal');
  const foco = (focoSeletor && $(focoSeletor, m)) || $('.modal-corpo input:not([disabled]), .modal-corpo textarea:not([disabled])', m) || $('.modal-rodape .botao', m) || $('[data-acao="fechar-modal"]', m);
  setTimeout(() => foco && foco.focus(), 30);
}
function fecharModal() {
  const m = $('#modal');
  if (!m || m.hidden) return;
  m.hidden = true;
  document.body.classList.remove('com-modal');
}
function avisar(titulo, corpo, p) {
  const ir = p && !projetoAberto ? `<button class="botao" data-acao="abrir-folha" data-id="${p.id}">Abrir a folha</button>` : '';
  abrirModal(titulo, corpo, ir);
}

let timerAviso = null;
function aviso(texto) {
  const t = $('#toast');
  t.innerHTML = `${icone('check')} ${esc(texto)}`;
  t.classList.add('visivel');
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => t.classList.remove('visivel'), 3800);
}

function abrirGate(p, g) {
  const G = GATES[g];
  const st = p.gates[g];
  const blq = bloqueiosGate(p, g);
  const aprovador = aprovadoresGate(p, g);
  const aprovado = st.status === 'Aprovado';
  const pa = podeAprovar();
  let situacao = `<span class="selo-st st-${classeDe(st.status)}">${st.status}</span>`;
  if (aprovado) situacao += ` por ${esc(st.aprovadoPor)} em ${fmtData(st.data)}`;

  let caixa = '';
  if (!aprovado && st.status !== 'Não se aplica') {
    caixa = blq.length
      ? `<div class="caixa-bloqueio"><h3>${icone('alerta')} Ainda não dá para aprovar. O que falta:</h3><ul>${blq.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>`
      : `<div class="caixa-ok">${icone('check')} Tudo o que o método pede está pronto. Aprove depois do "de acordo" de ${esc(aprovador)}.</div>`;
  }
  const corpo = `
    <p class="gate-pergunta">"${G.pergunta}"</p>
    <dl class="gate-info">
      <dt>Entre as etapas</dt><dd>${g + 1} · ${ETAPAS[g + 1]} → ${g + 2} · ${ETAPAS[g + 2]}</dd>
      <dt>Quem aprova</dt><dd>${esc(aprovador)}</dd>
      <dt>Situação</dt><dd>${situacao}</dd>
    </dl>
    ${caixa}
    <label class="campo"><span class="rotulo">Aprovado por</span>
      <input id="gate-aprovadoPor" value="${esc(st.aprovadoPor || aprovador)}" ${pa && !aprovado ? '' : 'disabled'}></label>
    <label class="campo"><span class="rotulo">Comentário</span>
      <textarea id="gate-comentario" rows="3" ${pa ? '' : 'disabled'} placeholder="Ex.: aprovado na reunião de Direção de 20/05.">${esc(st.comentario)}</textarea></label>
    ${!aprovado && blq.length && pa ? `<p class="explica-bloqueio" id="explica-aprovar">O botão Aprovar fica liberado quando a lista acima estiver resolvida.</p>` : ''}`;

  let botoes = '';
  if (pa) {
    if (!aprovado) {
      botoes += `<button class="botao" data-acao="aprovar-gate" data-g="${g}" ${blq.length ? 'disabled aria-describedby="explica-aprovar"' : ''}>${icone('check')} Aprovar ${G.sigla}</button>`;
    } else {
      botoes += `<button class="botao-sec" data-acao="gate-pendente" data-g="${g}">Desfazer aprovação</button>`;
    }
    botoes += `<button class="botao-sec" data-acao="salvar-comentario" data-g="${g}">Salvar comentário</button>`;
  }
  if (podeEditar() && st.status === 'Pendente') botoes += `<button class="botao-sec" data-acao="gate-na" data-g="${g}">Não se aplica</button>`;
  if (podeEditar() && gateOk(p, g) && p.etapaAtual === g + 1) {
    botoes += `<button class="botao" data-acao="avancar">Avançar para a etapa ${g + 2} ${icone('seta')}</button>`;
  }
  abrirModal(`${G.sigla} · ${G.nome}`, corpo, botoes);
}

function abrirEtapa(p, e) {
  const st = p.etapas[e];
  const reqs = requisitosEtapa(p, e);
  const blocos = BLOCOS_DA_ETAPA[e].map(b => b === 'cab' ? 'Cabeçalho' : `Bloco ${b}`).join(', ');
  const corpo = `
    <dl class="gate-info">
      <dt>Blocos desta etapa</dt><dd>${blocos}</dd>
      <dt>Situação</dt><dd><span class="selo-st st-${classeDe(st.status)}">${st.status}</span>${st.data ? ' desde ' + fmtData(st.data) : ''}${e === p.etapaAtual ? ' · <strong>etapa atual</strong>' : ''}</dd>
    </dl>
    <h3 class="sub-modal">O que esta etapa pede</h3>
    <ul class="checklist">${reqs.map(r => `<li class="${r.ok ? 'ok' : 'falta'}">${icone(r.ok ? 'check' : 'x')} ${esc(r.ok ? r.texto.replace(/^Bloco \d+: /, '') : r.texto)}</li>`).join('') || '<li class="ok">Nada específico.</li>'}</ul>
    ${podeEditar() ? `<label class="campo"><span class="rotulo">Mudar status da etapa</span>
      <select id="etapa-status">${STATUS_ETAPA.map(s => `<option ${s === st.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>` : ''}`;
  const botoes = podeEditar() ? `<button class="botao" data-acao="salvar-etapa" data-e="${e}">Salvar status</button>` : '';
  abrirModal(`Etapa ${e} · ${ETAPAS[e]}`, corpo, botoes);
}

function abrirAnexar(bloco) {
  abrirModal(`Anexar link no bloco ${bloco}`, `
    <p>Cole o link de uma pasta ou arquivo compartilhado (Google Drive, OneDrive). O ícone é escolhido pela extensão do link.</p>
    <label class="campo"><span class="rotulo">Nome</span><input id="anexo-nome" placeholder="Ex.: Fotos do protótipo"></label>
    <label class="campo"><span class="rotulo">Link (URL)</span><input id="anexo-url" type="url" placeholder="https://drive.google.com/..."></label>
    <p class="erro-form" id="anexo-erro" hidden></p>`,
    `<button class="botao" data-acao="salvar-anexo" data-bloco="${bloco}">${icone('clipe')} Anexar</button>`);
}

// =====================================================================
// Visão Comercial
// =====================================================================
function miniEtapasHTML(p) {
  let h = '<div class="mini-etapas" aria-hidden="true">';
  for (let e = 0; e < ETAPAS.length; e++) {
    if (e >= 2) h += `<span class="mini-gate st-${classeDe(p.gates[e - 2].status)}">${GATES[e - 2].sigla}</span>`;
    h += `<span class="mini-etapa st-${classeDe(p.etapas[e].status)} ${e === p.etapaAtual ? 'etapa-atual' : ''}">${e} ${ETAPAS[e]}</span>`;
  }
  return h + '</div>';
}

function renderComercial() {
  projetoAberto = null;
  document.body.dataset.tela = 'comercial';
  const lista = estado.projetos.filter(visivel).sort((a, b) => a.numero.localeCompare(b.numero));
  $('#conteudo').innerHTML = `
    <section class="comercial">
      <div class="barra-titulo"><div>
        <h1>Visão Comercial</h1>
        <p class="sub">Em linguagem simples: o que pode ser dito ao cliente, levado à feira e vendido.</p>
      </div></div>
      ${pedidosComercialHTML()}
      <h2 class="com-sub">Projetos</h2>
      <div class="com-lista">
        ${lista.map(p => `
          <article class="com-item">
            <div class="com-cab">
              <span class="cartao-num">${esc(p.numero)}</span>
              <h2><a href="#/projeto/${p.id}">${esc(p.nome || 'Projeto sem nome')}</a></h2>
              ${p.tipo ? `<span class="etiqueta tipo-${classeDe(p.tipo)}">${esc(p.tipo)}</span>` : ''}
              ${p.exemplo ? '<span class="selo selo-exemplo">Exemplo</span>' : ''}
            </div>
            <p class="com-etapa">Etapa atual: <strong>${p.etapaAtual} · ${ETAPAS[p.etapaAtual]}</strong>${p.metaTexto ? ` · Meta: ${esc(p.metaTexto)}` : ''}</p>
            ${miniEtapasHTML(p)}
            <div class="com-respostas">
              ${respostasComercial(p).map(r => `
                <div class="resp resp-${r.nivel}">
                  <span class="resp-p">${r.pergunta}</span>
                  <span class="resp-r">${icone(r.nivel === 'sim' ? 'check' : r.nivel === 'nao' ? 'x' : 'alerta')} ${esc(r.texto)}</span>
                </div>`).join('')}
            </div>
          </article>`).join('') || '<p class="vazio-tabela">Nenhum projeto.</p>'}
      </div>
    </section>`;
  window.scrollTo(0, 0);
}

// =====================================================================
// Impressão A3 (a folha é montada só em imprimir.html)
// =====================================================================
// Abre a página de impressão independente (imprimir.html) numa nova aba.
// Grava antes, para a nova aba ler do localStorage as alterações ainda no temporizador do salvamento.
function abrirImpressao(id) {
  gravar();   // o temporizador do salvamento, se pendente, ainda atualiza o aviso "Salvo às..."
  esconderBalao();
  const aba = window.open('imprimir.html?id=' + encodeURIComponent(id), '_blank');
  if (!aba) aviso('O navegador bloqueou a nova aba. Permita pop-ups para este arquivo e tente de novo.');
}


// =====================================================================
// Balões de ajuda
// =====================================================================
let balaoAlvo = null;
let timerBalao = null;

function mostrarBalao(alvo) {
  const a = AJUDA[alvo.dataset.ajuda];
  if (!a) return;
  const b = $('#balao');
  b.innerHTML = `
    <strong class="balao-tit">${esc(a.titulo)}</strong>
    <p><b>Para que serve:</b> ${esc(a.serve)}</p>
    ${a.exemplo ? `<p><b>Exemplo:</b> ${esc(a.exemplo)}</p>` : ''}
    ${a.cuidado ? `<p class="balao-cuidado"><b>Cuidado:</b> ${esc(a.cuidado)}</p>` : ''}`;
  b.hidden = false;
  const r = alvo.getBoundingClientRect();
  const bw = b.offsetWidth, bh = b.offsetHeight;
  let top = r.bottom + 8;
  if (top + bh > window.innerHeight - 8) top = Math.max(8, r.top - bh - 8);
  let left = Math.min(Math.max(8, r.left), window.innerWidth - bw - 8);
  b.style.top = top + 'px';
  b.style.left = left + 'px';
  balaoAlvo = alvo;
}
function esconderBalao() {
  clearTimeout(timerBalao);
  const b = $('#balao');
  if (b) b.hidden = true;
  balaoAlvo = null;
}

document.addEventListener('mouseover', ev => {
  if (arrastandoId) return;
  const alvo = ev.target.closest && ev.target.closest('[data-ajuda]');
  if (alvo === balaoAlvo) return;
  clearTimeout(timerBalao);
  if (!alvo) { esconderBalao(); return; }
  timerBalao = setTimeout(() => mostrarBalao(alvo), 280);
});
document.addEventListener('focusin', ev => {
  const alvo = ev.target.closest && ev.target.closest('[data-ajuda]');
  clearTimeout(timerBalao);
  if (alvo) mostrarBalao(alvo); else esconderBalao();
});
document.addEventListener('focusout', () => esconderBalao());
window.addEventListener('scroll', () => { if (balaoAlvo && !balaoAlvo.contains(document.activeElement)) esconderBalao(); }, { passive: true });

// =====================================================================
// Eventos: digitação, mudanças e cliques
// =====================================================================
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'busca') { filtros.busca = el.value; renderQuadro(); return; }
  if (!el.dataset.c || !projetoAberto || !podeEditar()) return;
  const p = proj(projetoAberto);
  definir(p, el.dataset.c, valorDe(el));
  tocarAcaoB5(p, el.dataset.c);
  if (el.dataset.c === 'nome') $('#titulo-projeto').textContent = el.value || 'Projeto sem nome';
  salvar();
  if (el.tagName !== 'SELECT' && el.type !== 'checkbox') atualizarDerivados(p);
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'perfil') {
    perfil = el.value;
    try { localStorage.setItem(CHAVE_PERFIL, perfil); } catch (e) { /* ignora */ }
    aviso(`Perfil ${perfil}: ${perfil === 'Engenharia' ? 'edita tudo' : perfil === 'Aprovador' ? 'aprova gates e comenta' : 'somente leitura'}.`);
    if (perfil === 'Comercial' && !projetoAberto) location.hash = '#/comercial';
    else if (projetoAberto && !visivel(proj(projetoAberto))) location.hash = '#/mural';
    else atualizarTela();
    return;
  }
  if (el.id === 'filtro-tipo') { filtros.tipo = el.value; renderQuadro(); return; }
  if (el.id === 'filtro-resp') { filtros.responsavel = el.value; renderQuadro(); return; }
  if (!el.dataset.c || !projetoAberto || !podeEditar()) return;
  const p = proj(projetoAberto);
  const valor = valorDe(el);
  definir(p, el.dataset.c, valor);
  tocarAcaoB5(p, el.dataset.c, valor);
  let txt = valor === true ? 'marcou' : valor === false ? 'desmarcou' : 'alterou';
  registrar(p, `${txt[0].toUpperCase() + txt.slice(1)} "${el.dataset.rotulo}"${typeof valor !== 'boolean' && !vazio(valor) && String(valor).length < 40 ? ': ' + valor : ''}`);
  salvar();
  if (el.tagName === 'SELECT' || el.type === 'checkbox') renderFolha(p, el.id);
  else atualizarDerivados(p);
});

// Ação do bloco 5 editada na folha: atualiza a tarefa correspondente no Kanban (data da mudança e "feita em")
function tocarAcaoB5(p, caminho, valor) {
  const m = /^b5_plano\.(\d+)\.(\w+)$/.exec(caminho);
  const t = m && p.b5_plano[Number(m[1])];
  if (!t) return;
  tocar(t);
  if (m[2] === 'status' && valor !== undefined) {
    t.feitaEm = valor === 'Feito' ? new Date().toISOString() : '';
    registrarTarefa(t, `Mudou para "${valor}" na folha do projeto`);
    avisarLiberadas(t);
  }
}

function irParaCampo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => {
    el.focus({ preventScroll: true });
    const caixa = el.closest('.campo, .campo-solto, td, li') || el;
    caixa.classList.remove('pulsar');
    void caixa.offsetWidth;
    caixa.classList.add('pulsar');
    setTimeout(() => caixa.classList.remove('pulsar'), 2200);
  }, 380);
}

const LINHA_NOVA = {
  b2_requisitos: () => ({ requisito: '', meta: '', atingiu: '', obs: '' }),
  b3_opcoes: () => ({ opcao: '', pros: '', contras: '', escolhida: false }),
  b4_riscos: () => ({ tipo: 'Produto', risco: '', oQuePodeAcontecer: '', g: null, c: null, comoEvitar: '', comoTestar: '', rDepois: null }),
  b5_plano: () => tarefaVazia(),
  'b6_prototipo.testes': () => ({ riscoN: null, teste: '', resultado: '', passou: '' })
};
const PRIMEIRO_CAMPO = {
  b2_requisitos: i => `b2-${i}-requisito`, b3_opcoes: i => `b3-${i}-opcao`, b4_riscos: i => `b4-${i}-risco`,
  b5_plano: i => `b5-${i}-oQueFazer`, 'b6_prototipo.testes': i => `b6-${i}-riscoN`
};
const NOME_LISTA = {
  b2_requisitos: 'requisito no bloco 2', b3_opcoes: 'opção no bloco 3', b4_riscos: 'risco no bloco 4',
  b5_plano: 'ação no bloco 5', 'b6_prototipo.testes': 'teste no bloco 6'
};

document.addEventListener('click', ev => {
  if (ev.target.id === 'modal') { fecharModal(); return; }
  const b = ev.target.closest('[data-acao]');
  if (!b) {
    const c = ev.target.closest('.cartao');
    if (c) abrirProjeto(c.dataset.id);
    return;
  }
  if (b.disabled) return;
  const acao = b.dataset.acao;
  const p = projetoAberto ? proj(projetoAberto) : null;
  const g = Number(b.dataset.g);

  switch (acao) {
    case 'novo': novoProjeto(); break;
    case 'fechar-modal': fecharModal(); break;
    case 'abrir-folha': fecharModal(); abrirProjeto(b.dataset.id); break;
    case 'imprimir': if (p) abrirImpressao(p.numero || p.id); break;
    case 'imprimir-branco': abrirImpressao('branco'); break;
    case 'historico-todos': historicoCompleto = !historicoCompleto; if (p) $('#historico-lista').innerHTML = historicoHTML(p); break;
    case 'ir-campo': irParaCampo(b.dataset.alvo); break;
    case 'abrir-gate': if (p) abrirGate(p, g); break;
    case 'abrir-etapa': if (p) abrirEtapa(p, Number(b.dataset.e)); break;

    case 'add': {
      if (!p || !podeEditar()) break;
      const lista = obter(p, b.dataset.lista);
      lista.push(LINHA_NOVA[b.dataset.lista]());
      registrar(p, `Adicionou ${NOME_LISTA[b.dataset.lista]}`);
      salvar();
      renderFolha(p, PRIMEIRO_CAMPO[b.dataset.lista](lista.length - 1));
      break;
    }
    case 'remover': {
      if (!p || !podeEditar()) break;
      const i = Number(b.dataset.i);
      obter(p, b.dataset.lista).splice(i, 1);
      if (b.dataset.lista === 'b4_riscos') {
        // mantém a ligação dos testes com os riscos que sobraram
        p.b6_prototipo.testes.forEach(t => {
          if (Number(t.riscoN) === i + 1) t.riscoN = null;
          else if (Number(t.riscoN) > i + 1) t.riscoN = Number(t.riscoN) - 1;
        });
      }
      registrar(p, `Removeu ${NOME_LISTA[b.dataset.lista]} (linha ${i + 1})`);
      salvar();
      renderFolha(p);
      break;
    }
    case 'acao-do-teste': {
      if (!p || !podeEditar()) break;
      const t = p.b6_prototipo.testes[Number(b.dataset.j)];
      p.b5_plano.push(Object.assign(tarefaVazia(), { oQueFazer: `Corrigir e repetir o teste: ${t.teste}`, quem: p.responsavel, categoria: 'P&D e testes' }));
      registrar(p, 'Adicionou ação no bloco 5 para o teste que não passou');
      salvar();
      renderFolha(p, `b5-${p.b5_plano.length - 1}-prazo`);
      irParaCampo(`b5-${p.b5_plano.length - 1}-prazo`);
      break;
    }
    case 'concluir-etapa': {
      if (!p || !podeEditar()) break;
      const e = p.etapaAtual;
      p.etapas[e].status = 'Concluída';
      p.etapas[e].data = hojeISO();
      registrar(p, `Concluiu a etapa ${e} · ${ETAPAS[e]}`);
      salvar();
      renderFolha(p);
      aviso(`Etapa ${e} · ${ETAPAS[e]} concluída.`);
      break;
    }
    case 'avancar': if (p) avancarEtapa(p); break;

    case 'aprovar-gate': {
      if (!p || !podeAprovar() || bloqueiosGate(p, g).length) break;
      const st = p.gates[g];
      st.status = 'Aprovado';
      st.aprovadoPor = $('#gate-aprovadoPor').value.trim() || aprovadoresGate(p, g);
      st.comentario = $('#gate-comentario').value.trim();
      st.data = hojeISO();
      registrar(p, `Aprovou o ${GATES[g].sigla} (${st.aprovadoPor})`);
      salvar();
      renderFolha(p);
      abrirGate(p, g);
      aviso(`${GATES[g].sigla} aprovado.`);
      break;
    }
    case 'gate-pendente': {
      if (!p || !podeAprovar()) break;
      Object.assign(p.gates[g], { status: 'Pendente', data: '' });
      registrar(p, `Desfez a aprovação do ${GATES[g].sigla}`);
      salvar(); renderFolha(p); abrirGate(p, g);
      break;
    }
    case 'gate-na': {
      if (!p || !podeEditar()) break;
      Object.assign(p.gates[g], { status: 'Não se aplica', data: hojeISO() });
      registrar(p, `Marcou o ${GATES[g].sigla} como Não se aplica`);
      salvar(); renderFolha(p); abrirGate(p, g);
      break;
    }
    case 'salvar-comentario': {
      if (!p || !podeAprovar()) break;
      p.gates[g].comentario = $('#gate-comentario').value.trim();
      registrar(p, `Comentou o ${GATES[g].sigla}`);
      salvar(); renderFolha(p); fecharModal();
      aviso('Comentário salvo.');
      break;
    }
    case 'salvar-etapa': {
      if (!p || !podeEditar()) break;
      const e = Number(b.dataset.e);
      const novo = $('#etapa-status').value;
      if (novo !== p.etapas[e].status) {
        p.etapas[e].status = novo;
        p.etapas[e].data = hojeISO();
        registrar(p, `Mudou a etapa ${e} · ${ETAPAS[e]} para "${novo}"`);
        salvar(); renderFolha(p);
      }
      fecharModal();
      break;
    }

    case 'anexar': abrirAnexar(b.dataset.bloco); break;
    case 'salvar-anexo': {
      if (!p || !podeEditar()) break;
      const nome = $('#anexo-nome').value.trim();
      let url = $('#anexo-url').value.trim();
      const erro = $('#anexo-erro');
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (!nome || !url) { erro.textContent = 'Preencha o nome e o link.'; erro.hidden = false; break; }
      p.anexos.push({ bloco: Number(b.dataset.bloco), nome, url, adicionadoPor: quemSou(), data: hojeISO() });
      registrar(p, `Anexou "${nome}" no bloco ${b.dataset.bloco}`);
      salvar(); fecharModal(); renderFolha(p);
      aviso('Link anexado.');
      break;
    }
    case 'remover-anexo': {
      if (!p || !podeEditar()) break;
      const [a] = p.anexos.splice(Number(b.dataset.i), 1);
      registrar(p, `Removeu o anexo "${a.nome}"`);
      salvar(); renderFolha(p);
      break;
    }

    case 'salvar-copia': salvarCopia(); break;
    case 'abrir-copia': $('#arquivo-copia').value = ''; $('#arquivo-copia').click(); break;
    case 'confirmar-abrir-copia':
      if (copiaLida) {
        estado = copiaLida; copiaLida = null;
        filtrosTarefa.projeto = '';
        gravar(); fecharModal();
        aviso('Cópia aberta. Os projetos e as tarefas foram substituídos.');
        if (location.hash === '#/mural' || location.hash === '') rotear(); else location.hash = '#/mural';
      }
      break;
    case 'restaurar':
      abrirModal('Restaurar dados de exemplo',
        '<p>Isto apaga tudo o que foi feito neste navegador e volta aos 5 projetos e às tarefas de exemplo.</p><p>Use antes de ensaiar ou de apresentar.</p>',
        '<button class="botao botao-perigo" data-acao="confirmar-restaurar">Restaurar agora</button>');
      break;
    case 'confirmar-restaurar':
      if (modoServidor()) break;   // nunca manda dados de exemplo para o banco da equipe
      estado = criarEstadoExemplo();
      completarConfig(estado);
      filtrosTarefa.projeto = '';
      gravar(); fecharModal();
      aviso('Dados de exemplo restaurados.');
      if (location.hash === '#/mural' || location.hash === '') rotear(); else location.hash = '#/mural';
      break;
  }
});

document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { esconderBalao(); fecharModal(); return; }
  // Ctrl+P (Cmd+P no Mac) na folha faz o mesmo que o botão "Imprimir A3"
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 'p') {
    const p = projetoAberto ? proj(projetoAberto) : null;
    if (p) { ev.preventDefault(); abrirImpressao(p.numero || p.id); return; }
  }
  const c = ev.target.closest && ev.target.closest('.cartao');
  if (c && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); abrirProjeto(c.dataset.id); }
  // Enter no formulário de anexo envia
  if (ev.key === 'Enter' && (ev.target.id === 'anexo-nome' || ev.target.id === 'anexo-url')) {
    ev.preventDefault();
    $('[data-acao="salvar-anexo"]').click();
  }
});

// =====================================================================
// Cópia de segurança (arquivo .json no computador)
// =====================================================================
let copiaLida = null;   // dados lidos do arquivo, à espera da confirmação
const qtdProjetos = (n) => `${n} ${n === 1 ? 'projeto' : 'projetos'}`;
const qtdTarefas = (n) => `${n} ${n === 1 ? 'tarefa' : 'tarefas'}`;
const contarTarefas = (e) => e.tarefas.length + e.projetos.reduce((s, p) => s + p.b5_plano.length, 0);

function salvarCopia() {
  gravar();
  const hoje = new Date();
  const dia = [hoje.getFullYear(), String(hoje.getMonth() + 1).padStart(2, '0'), String(hoje.getDate()).padStart(2, '0')].join('-');
  const copia = { app: 'folha-projeto-si', versao: 3, salvoEm: hoje.toISOString(), projetos: estado.projetos, tarefas: estado.tarefas,
    temas: estado.temas, ciclos: estado.ciclos, cicloAtual: estado.cicloAtual, planoImportado: !!estado.planoImportado,
    entrada: estado.entrada, algumDia: estado.algumDia, indicadores: estado.indicadores, revisoes: estado.revisoes, config: estado.config,
    amostragemPeriodos: estado.amostragemPeriodos, amostras: estado.amostras };
  const blob = new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `folha-projeto-si-copia-${dia}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  aviso(`Cópia salva com ${qtdProjetos(estado.projetos.length)} e ${qtdTarefas(contarTarefas(estado))}. Guarde o arquivo numa pasta segura.`);
}

$('#arquivo-copia').addEventListener('change', ev => {
  const arq = ev.target.files && ev.target.files[0];
  if (!arq) return;
  const leitor = new FileReader();
  leitor.onload = () => {
    let dados = null;
    try { dados = JSON.parse(leitor.result); } catch (e) { dados = null; }
    const projetos = dados && Array.isArray(dados.projetos) ? dados.projetos.filter(p => p && typeof p === 'object') : null;
    if (!projetos || !projetos.length) {
      abrirModal('Arquivo não reconhecido', '<p>Este arquivo não é uma cópia da Folha de Projeto. Escolha um arquivo salvo pelo botão "Salvar cópia".</p>');
      return;
    }
    // Cópias antigas (versão 1) não têm tarefas de rotina: as ações dos projetos vêm no bloco 5
    const tarefas = Array.isArray(dados.tarefas) ? dados.tarefas.filter(t => t && typeof t === 'object').map(completarTarefa) : [];
    // Cópias antigas (até a versão 2) não têm temas: ficam com os temas do 1º ciclo, sem importar o plano de novo
    copiaLida = completarTemas({ projetos: projetos.map(completarProjeto), tarefas,
      temas: dados.temas, ciclos: dados.ciclos, cicloAtual: dados.cicloAtual, planoImportado: true,
      entrada: dados.entrada, algumDia: dados.algumDia, indicadores: dados.indicadores, revisoes: dados.revisoes });
    completarConfig(copiaLida);
    corrigirNomes(copiaLida);
    if (Array.isArray(dados.amostragemPeriodos)) copiaLida.amostragemPeriodos = dados.amostragemPeriodos;
    if (Array.isArray(dados.amostras)) copiaLida.amostras = dados.amostras;
    if (dados.config && typeof dados.config.gestorSetor === 'string') copiaLida.config.gestorSetor = dados.config.gestorSetor;
    const quando = dados.salvoEm ? ` salva em ${esc(fmtDataHora(dados.salvoEm))}` : '';
    abrirModal('Abrir cópia',
      `<p>A cópia${quando} tem <strong>${qtdProjetos(projetos.length)}</strong> e <strong>${qtdTarefas(contarTarefas(copiaLida))}</strong>.</p>
       <p>Abrir substitui o que está neste navegador (${qtdProjetos(estado.projetos.length)} e ${qtdTarefas(contarTarefas(estado))}). Se quiser guardar os atuais, clique antes em "Salvar cópia".</p>`,
      '<button class="botao botao-perigo" data-acao="confirmar-abrir-copia">Abrir e substituir</button>');
  };
  leitor.readAsText(arq);
});

// =====================================================================
// Início
// =====================================================================
async function iniciar() {
  await prepararArmazenamento();   // armazenamento.js: modo navegador ou servidor, login e dados
  const sel = $('#perfil');
  sel.innerHTML = PERFIS.map(x => `<option ${x === perfil ? 'selected' : ''}>${x}</option>`).join('');
  if (!modoServidor()) {
    $('#status-salvo').innerHTML = `${icone('check')} Salvo neste navegador`;
    $('#status-salvo').className = 'status-salvo salvo';
  }
  renderUsuarioTopo();
  aplicarFiltroDeEntrada();   // tarefas.js: cada um entra vendo as suas; gestor vê todas
  completarPlanoAutomatico();   // reuniao.js: ações do Plano de Ação que faltarem (só modo navegador)
  window.addEventListener('hashchange', rotear);
  rotear();
  if (!modoServidor() && !arm.usuario) pedirNomeLocal();
  iniciarAvisos();   // avisos.js
  iniciarAmostragem();   // indicadores.js
}
iniciar();
