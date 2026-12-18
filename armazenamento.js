// armazenamento.js — Onde os dados ficam e quem está usando o aplicativo.
//
// Dois modos, escolhidos sozinhos ao abrir:
//  • Navegador (demonstração no GitHub Pages ou arquivo local): dados no localStorage deste computador.
//    O login é só "Quem é você?", para o histórico gravar o nome de quem fez cada coisa.
//  • Servidor (piloto, servidor/servidor.py ou o servidor da TI): login com nome e senha, dados num
//    banco SQLite compartilhado pela equipe. Cada projeto, tarefa e coleção é gravado em separado,
//    com versão, para uma pessoa não apagar a alteração da outra. A cada 15 s o app busca o que os
//    colegas mudaram.
'use strict';

const CHAVE_USUARIO = 'folhaSI.usuario';
const INTERVALO_BUSCA = 15000;     // ms entre buscas das alterações dos colegas
const ESPERA_REENVIO = 10000;      // ms antes de tentar de novo quando o servidor não responde
// Partes do estado gravadas inteiras (uma linha cada no banco)
const COLECOES = ['temas', 'ciclos', 'cicloAtual', 'planoImportado', 'entrada', 'algumDia', 'indicadores', 'revisoes', 'config',
  'amostragemPeriodos', 'amostras'];

const arm = {
  modo: 'navegador',  // 'navegador' | 'servidor'
  usuario: null,      // { nome, perfil }
  versoes: {},        // chave -> versão no servidor
  copias: {},         // chave -> JSON da última versão enviada ou recebida
  seq: 0,             // última alteração do servidor já recebida
  enviando: false, pendente: false, timerReenvio: null, timerBusca: null, redesenhar: false
};

const modoServidor = () => arm.modo === 'servidor';
// Nome de quem está usando, para o histórico (antes do login, o perfil da demonstração)
function quemSou() { return (arm.usuario && arm.usuario.nome) || perfil; }

// =====================================================================
// Nomes: até 17/12/2026 os dados de exemplo usavam nomes com um algarismo no meio
// (ex.: "Marc0s"). Ao abrir, troca uma única vez pelo nome certo em tudo o que estiver salvo.
// =====================================================================
const NOMES_ANTIGOS = {
  'Marc0s': 'Marcos',
  'Raf4el': 'Rafael',
  'Gust4vo': 'Gustavo',
  'M4rco': 'Marco',
  '4rthur': 'Arthur',
  'Âng3lo': 'Ângelo',
  'R0naldo': 'Ronaldo',
  'Di3go': 'Diego',
  'Ez3quiel': 'Ezequiel',
  'J3ssica': 'Jéssica',
  'Júni0r': 'Júnior',
  'Jo4o': 'João',
  'J0ssemar': 'Jossemar',
  'Márc1o': 'Márcio',
  'D0uglas': 'Douglas',
  'Al3xandre': 'Alexandre',
  'Andr3': 'André'
};
const RE_NOMES_ANTIGOS = new RegExp('(^|[^\\wÀ-ú])(' + Object.keys(NOMES_ANTIGOS).join('|') + ')(?![\\wÀ-ú])', 'g');
function trocarNomesAntigos(texto) {
  return texto.replace(RE_NOMES_ANTIGOS, (_, antes, nome) => antes + NOMES_ANTIGOS[nome]);
}
// Percorre o objeto e corrige os textos; devolve true se mudou algo
function corrigirNomes(obj) {
  let mudou = false;
  const andar = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string') { const n = trocarNomesAntigos(v); if (n !== v) { o[k] = n; mudou = true; } }
      else if (v && typeof v === 'object') andar(v);
    }
  };
  andar(obj);
  return mudou;
}
function corrigirNomesSalvos() {
  corrigirNomes(estado);
  for (const chave of ['folhaSI.filtroQuem', CHAVE_USUARIO]) {
    try {
      const v = localStorage.getItem(chave);
      if (v && trocarNomesAntigos(v) !== v) localStorage.setItem(chave, trocarNomesAntigos(v));
    } catch (e) { /* ignora */ }
  }
}

// =====================================================================
// Gestor do setor (papel, não pessoa: se mudar de função, troca aqui)
// =====================================================================
function gestorDoSetor() { return (estado && estado.config && estado.config.gestorSetor) || ''; }

function completarConfig(e) {
  if (!e.config || typeof e.config !== 'object' || Array.isArray(e.config)) e.config = {};
  if (typeof e.config.gestorSetor !== 'string') e.config.gestorSetor = '';
  if (!Array.isArray(e.amostragemPeriodos)) e.amostragemPeriodos = [];   // indicadores.js
  if (!Array.isArray(e.amostras)) e.amostras = [];
  return e;
}

// =====================================================================
// Conversa com o servidor
// =====================================================================
async function api(caminho, opcoes = {}) {
  const r = await fetch('api/' + caminho, Object.assign({
    credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }
  }, opcoes));
  let corpo = null;
  try { corpo = await r.json(); } catch (e) { corpo = null; }
  return { status: r.status, corpo };
}

// Descobre o modo. Devolve true se há servidor; preenche arm.usuario se a sessão já está aberta.
async function detectarModo() {
  if (location.protocol === 'file:') return false;
  try {
    const r = await api('eu');
    if (r.corpo && r.corpo.servidor === 'folha-projeto-si') {
      arm.modo = 'servidor';
      if (r.status === 200) arm.usuario = r.corpo.usuario;
      return true;
    }
  } catch (e) { /* sem servidor: modo navegador */ }
  return false;
}

// =====================================================================
// Login
// =====================================================================
function telaLoginHTML(erro = '') {
  return `
    <section class="tela-login">
      <h1>Entrar</h1>
      <p class="sub">Use o nome e a senha cadastrados pela TI.</p>
      <form id="form-login" class="form-login" autocomplete="on">
        <label class="campo"><span class="rotulo">Nome</span>
          <input id="login-nome" name="username" type="text" autocomplete="username" required></label>
        <label class="campo"><span class="rotulo">Senha</span>
          <input id="login-senha" name="password" type="password" autocomplete="current-password" required></label>
        <p id="login-erro" class="login-erro" role="alert">${esc(erro)}</p>
        <button class="botao botao-grande" type="submit">Entrar</button>
      </form>
    </section>`;
}

// Mostra a tela de login e espera a pessoa entrar
function pedirLogin(erro = '') {
  document.body.dataset.tela = 'login';
  $('#conteudo').innerHTML = telaLoginHTML(erro);
  $('#login-nome').focus();
  return new Promise(resolve => {
    $('#form-login').addEventListener('submit', async ev => {
      ev.preventDefault();
      const bt = $('#form-login button');
      bt.disabled = true;
      try {
        const r = await api('entrar', { method: 'POST', body: JSON.stringify({ nome: $('#login-nome').value.trim(), senha: $('#login-senha').value }) });
        if (r.status === 200) { arm.usuario = r.corpo.usuario; resolve(); return; }
        $('#login-erro').textContent = (r.corpo && r.corpo.erro) || 'Não foi possível entrar.';
      } catch (e) {
        $('#login-erro').textContent = 'O servidor não respondeu. Verifique a rede e tente de novo.';
      }
      bt.disabled = false;
      $('#login-senha').select();
    });
  });
}

// Modo navegador: pergunta o nome uma vez e guarda neste computador
function lerUsuarioLocal() {
  try { const u = JSON.parse(localStorage.getItem(CHAVE_USUARIO)); if (u && u.nome) return u; } catch (e) { /* nada */ }
  return null;
}
function pedirNomeLocal() {
  const nomes = typeof pessoasConhecidas === 'function' ? pessoasConhecidas() : [];
  abrirModal('Quem é você?',
    `<p>O nome entra no histórico de cada tarefa e projeto que você mexer.</p>
     <label class="campo"><span class="rotulo">Seu nome</span>
       <input id="nome-local" type="text" list="lista-nomes-local" value="${esc((arm.usuario && arm.usuario.nome) || '')}" autocomplete="name"></label>
     <datalist id="lista-nomes-local">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`,
    '<button class="botao" data-acao="confirmar-nome-local">Pronto</button>', '#nome-local');
}

// =====================================================================
// Carregar e gravar no servidor
// =====================================================================
function separarChave(chave) {
  const i = chave.indexOf(':');
  return [chave.slice(0, i), chave.slice(i + 1)];
}

// Estado do app -> { chave: objeto }
function entidadesDe(e) {
  const m = {};
  e.projetos.forEach(p => { m['projeto:' + p.id] = p; });
  e.tarefas.forEach(t => { m['tarefa:' + t.id] = t; });
  COLECOES.forEach(c => { if (e[c] !== undefined) m['colecao:' + c] = e[c]; });
  return m;
}

// Põe no estado um registro vindo do servidor (dados null = excluído)
function aplicarRegistro(chave, dados) {
  const [tipo, id] = separarChave(chave);
  if (tipo === 'projeto' || tipo === 'tarefa') {
    const lista = tipo === 'projeto' ? estado.projetos : estado.tarefas;
    const i = lista.findIndex(x => x.id === id);
    if (dados === null) { if (i >= 0) lista.splice(i, 1); return; }
    const obj = tipo === 'projeto' ? completarProjeto(dados) : completarTarefa(dados);
    if (i >= 0) lista[i] = obj; else lista.push(obj);
  } else if (tipo === 'colecao' && COLECOES.includes(id)) {
    if (dados === null) delete estado[id]; else estado[id] = dados;
    completarTemas(estado);
    completarConfig(estado);
  }
}

async function carregarDoServidor() {
  const r = await api('dados');
  if (r.status === 401) { await pedirLogin('Sua sessão terminou. Entre de novo.'); return carregarDoServidor(); }
  if (r.status !== 200) throw new Error('servidor ' + r.status);
  // Banco vazio começa sem dados de exemplo: os temas do 1º ciclo e nada mais
  estado = { projetos: [], tarefas: [], planoImportado: true };
  arm.versoes = {}; arm.copias = {};
  r.corpo.registros.forEach(x => {
    aplicarRegistro(x.chave, x.dados);
    arm.versoes[x.chave] = x.versao;
    arm.copias[x.chave] = JSON.stringify(x.dados);
  });
  arm.seq = r.corpo.seq;
  completarTemas(estado);
  completarConfig(estado);
  corrigirNomes(estado);   // nomes com algarismo vindos de cópias antigas
  gravarCacheLocal();
  // Campos novos completados ao carregar seguem para o servidor no próximo envio
  enviar();
  clearInterval(arm.timerBusca);
  arm.timerBusca = setInterval(buscarMudancas, INTERVALO_BUSCA);
}

// A impressão A3 (imprimir.html) lê do localStorage: mantém uma cópia local
function gravarCacheLocal() {
  try { localStorage.setItem(CHAVE_DADOS, JSON.stringify(estado)); } catch (e) { /* sem espaço: a impressão usa a última cópia */ }
}

function calcularMudancas() {
  const atual = entidadesDe(estado);
  const mud = [];
  for (const [chave, obj] of Object.entries(atual)) {
    const json = JSON.stringify(obj);
    if (arm.copias[chave] !== json) mud.push({ chave, versaoBase: arm.versoes[chave] || 0, json, dados: obj });
  }
  for (const chave of Object.keys(arm.copias)) {
    if (!(chave in atual) && arm.copias[chave] !== 'null') mud.push({ chave, versaoBase: arm.versoes[chave] || 0, json: 'null', dados: null });
  }
  return mud;
}
const temAlteracaoPendente = () => modoServidor() && (arm.enviando || calcularMudancas().length > 0);

function statusSalvo(tipo, texto) {
  const st = $('#status-salvo');
  if (!st) return;
  const d = new Date();
  const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (tipo === 'ok') st.innerHTML = `${icone('check')} Salvo no servidor às ${hora}`;
  else if (tipo === 'enviando') st.textContent = 'Salvando no servidor...';
  else st.innerHTML = `${icone('alerta')} ${esc(texto || 'Sem conexão: tentando de novo')}`;
  st.className = 'status-salvo ' + (tipo === 'ok' ? 'salvo' : tipo === 'enviando' ? 'salvando' : 'erro');
}

// Junta duas listas de itens com id: o que o colega gravou fica; o que só eu criei entra também
function juntarListas(doServidor, meu) {
  if (!Array.isArray(doServidor) || !Array.isArray(meu)) return null;
  if (![...doServidor, ...meu].every(x => x && typeof x === 'object' && x.id)) return null;
  const ids = new Set(doServidor.map(x => x.id));
  return doServidor.concat(meu.filter(x => !ids.has(x.id)));
}

async function enviar() {
  if (!modoServidor()) return;
  if (arm.enviando) { arm.pendente = true; return; }
  clearTimeout(arm.timerReenvio);
  const mud = calcularMudancas();
  gravarCacheLocal();
  if (!mud.length) { statusSalvo('ok'); return; }
  arm.enviando = true;
  statusSalvo('enviando');
  const conflitos = [];
  let semSessao = false;
  try {
    const r = await api('salvar', { method: 'POST', body: JSON.stringify({ mudancas: mud.map(m => ({ chave: m.chave, versaoBase: m.versaoBase, dados: m.dados })) }) });
    if (r.status === 401) { semSessao = true; return; }
    if (r.status === 403) { statusSalvo('erro', 'Seu perfil não pode alterar dados'); return; }
    if (r.status !== 200) throw new Error('servidor ' + r.status);
    const porChave = Object.fromEntries(mud.map(m => [m.chave, m]));
    r.corpo.resultados.forEach(res => {
      const m = porChave[res.chave];
      if (!m) return;
      if (res.ok) { arm.versoes[res.chave] = res.versao; arm.copias[res.chave] = m.json; return; }
      if (!res.conflito) return;
      // Outra pessoa gravou antes: fica a versão dela (listas com id são juntadas)
      arm.versoes[res.chave] = res.versao;
      arm.copias[res.chave] = JSON.stringify(res.dados);
      const [tipo] = separarChave(res.chave);
      const junto = tipo === 'colecao' ? juntarListas(res.dados, m.dados) : null;
      aplicarRegistro(res.chave, junto || res.dados);
      if (!junto) conflitos.push(res.por);
    });
    statusSalvo('ok');
  } catch (e) {
    statusSalvo('erro');
    arm.timerReenvio = setTimeout(enviar, ESPERA_REENVIO);
  } finally {
    arm.enviando = false;
    if (semSessao) {
      // A sessão venceu: entra de novo e reenvia (as alterações continuam na memória)
      pedirLogin('Sua sessão terminou. Entre de novo; suas alterações serão enviadas.').then(() => { rotear(); enviar(); });
    }
  }
  if (semSessao) return;
  if (conflitos.length) {
    const quem = [...new Set(conflitos.filter(Boolean))].join(', ') || 'outra pessoa';
    aviso(`${quem} alterou o mesmo item ao mesmo tempo. Ficou a versão de ${quem}; confira e refaça sua alteração se precisar.`);
    redesenharSePuder(true);
  }
  if (arm.pendente || calcularMudancas().length) { arm.pendente = false; enviar(); }
}

// Busca o que os colegas mudaram
async function buscarMudancas() {
  if (!modoServidor() || arm.enviando || document.hidden) return;
  if (typeof timerSalvar !== 'undefined' && timerSalvar && calcularMudancas().length) return;  // espera o próprio envio
  let r;
  try { r = await api('mudancas?desde=' + arm.seq); } catch (e) { return; }
  if (r.status === 401) { clearInterval(arm.timerBusca); await pedirLogin('Sua sessão terminou. Entre de novo.'); await carregarDoServidor(); rotear(); return; }
  if (r.status !== 200 || !r.corpo) return;
  let mudou = false;
  r.corpo.mudancas.forEach(x => {
    if ((arm.versoes[x.chave] || 0) >= x.versao) return;   // já tenho (foi meu envio)
    aplicarRegistro(x.chave, x.dados);
    arm.versoes[x.chave] = x.versao;
    arm.copias[x.chave] = JSON.stringify(x.dados);
    mudou = true;
  });
  arm.seq = r.corpo.seq;
  if (mudou) { gravarCacheLocal(); redesenharSePuder(true); }
  else if (arm.redesenhar) redesenharSePuder(false);
}

// Redesenha a tela com os dados novos, sem atrapalhar quem está digitando ou com uma janela aberta
function redesenharSePuder(novo) {
  if (novo) arm.redesenhar = true;
  const foco = document.activeElement;
  const digitando = foco && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName);
  if (!arm.redesenhar || digitando || !$('#modal').hidden || document.body.dataset.tela === 'login') return;
  arm.redesenhar = false;
  const y = window.scrollY;
  rotear();
  window.scrollTo(0, y);
}

// =====================================================================
// Cabeçalho: quem está usando, Gestor do setor, sair
// =====================================================================
function renderUsuarioTopo() {
  const caixa = $('#usuario-topo');
  if (!caixa) return;
  const nome = arm.usuario ? arm.usuario.nome : '';
  caixa.innerHTML = nome
    ? `<button class="usuario-chip" data-acao="menu-usuario" title="Sua conta e a equipe">${icone('usuario')} ${esc(nome)}</button>`
    : '';
  $('.perfil').hidden = modoServidor();
  const restaurar = $('[data-acao="restaurar"]');
  if (restaurar) restaurar.hidden = modoServidor();
  const rod = $('.rodape > span');
  if (rod && modoServidor()) rod.textContent = 'Folha de Projeto de Produto · FR-ENG-001 · Rev. 0 · Piloto';
}

async function abrirMenuUsuario() {
  let nomes = typeof pessoasConhecidas === 'function' ? pessoasConhecidas() : [];
  if (modoServidor()) {
    try { const r = await api('usuarios'); if (r.status === 200) nomes = r.corpo.usuarios.map(u => u.nome); } catch (e) { /* usa os nomes das tarefas */ }
  }
  const g = gestorDoSetor();
  if (g && !nomes.includes(g)) nomes = [g, ...nomes];
  const ed = podeEditar();
  abrirModal('Você e a equipe',
    `<p>Você entrou como <strong>${esc(quemSou())}</strong>${modoServidor() ? ` · perfil ${esc(perfil)}` : ' (neste computador)'}.</p>
     <label class="campo" data-ajuda="gestorSetor"><span class="rotulo">Gestor do setor</span>
       <select id="gestor-setor" ${ed ? '' : 'disabled'}>
         <option value="">(ninguém definido)</option>
         ${nomes.map(n => `<option ${n === g ? 'selected' : ''}>${esc(n)}</option>`).join('')}
       </select></label>
     <p class="sub">É quem recebe os pedidos especiais para analisar e quem é avisado quando uma tarefa fica parada. Se a pessoa mudar de função, troque aqui.</p>
     <h3 class="menu-sub">Avisos</h3>
     ${typeof situacaoAvisosHTML === 'function' ? situacaoAvisosHTML() : ''}`,
    `${ed ? '<button class="botao" data-acao="salvar-gestor">Salvar</button>' : ''}
     <button class="botao-sec" data-acao="${modoServidor() ? 'sair' : 'trocar-nome'}">${modoServidor() ? 'Sair' : 'Trocar de nome'}</button>`);
}

document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b) return;
  switch (b.dataset.acao) {
    case 'menu-usuario': abrirMenuUsuario(); break;
    case 'salvar-gestor': {
      const novo = $('#gestor-setor').value;
      if (novo !== gestorDoSetor()) {
        estado.config.gestorSetor = novo;
        salvar();
      }
      fecharModal();
      aviso(novo ? `${novo} é o Gestor do setor.` : 'Gestor do setor em branco.');
      break;
    }
    case 'trocar-nome': pedirNomeLocal(); break;
    case 'confirmar-nome-local': {
      const nome = $('#nome-local').value.trim();
      if (!nome) { $('#nome-local').focus(); return; }
      arm.usuario = { nome, perfil };
      try { localStorage.setItem(CHAVE_USUARIO, JSON.stringify(arm.usuario)); } catch (e) { /* ignora */ }
      fecharModal();
      renderUsuarioTopo();
      aplicarFiltroDeEntrada();
      if (document.body.dataset.tela === 'tarefas') renderTarefas();
      aviso(`Olá, ${nome}. Seu nome vai no histórico do que você fizer.`);
      break;
    }
    case 'sair':
      if (temAlteracaoPendente()) { aviso('Espere terminar de salvar e tente de novo.'); return; }
      try { await api('sair', { method: 'POST', body: '{}' }); } catch (e) { /* sai mesmo assim */ }
      try { localStorage.removeItem(CHAVE_DADOS); } catch (e) { /* ignora */ }
      location.reload();
      break;
  }
});

window.addEventListener('beforeunload', ev => {
  if (temAlteracaoPendente()) { ev.preventDefault(); ev.returnValue = ''; }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarMudancas(); });

// =====================================================================
// Início: decide o modo, faz o login e carrega os dados
// =====================================================================
async function prepararArmazenamento() {
  const servidor = await detectarModo();
  if (!servidor) {
    corrigirNomesSalvos();
    arm.usuario = lerUsuarioLocal();
    carregar();
    completarConfig(estado);
    if (corrigirNomes(estado)) gravar();
    return;
  }
  if (!arm.usuario) await pedirLogin();
  perfil = arm.usuario.perfil;
  try {
    await carregarDoServidor();
  } catch (e) {
    $('#conteudo').innerHTML = `<section class="tela-login"><h1>Servidor indisponível</h1>
      <p>Não consegui ler os dados. Verifique a rede e recarregue a página.</p></section>`;
    throw e;
  }
}
