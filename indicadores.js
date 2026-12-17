// indicadores.js — Etapa 6: indicadores de fluxo (calculados sozinhos) e semana de amostragem do suporte.
//
// Fluxo: tempo de resposta do pedido especial, tempo até concluir, tarefas envelhecendo, espera por
// terceiros e canceladas. Ninguém digita nada: sai das datas que o sistema já guarda.
//
// Amostragem do trabalho (técnica da engenharia de produção): só nas semanas de amostragem, algumas
// vezes por dia, em horários sorteados, o app pergunta "Agora você está em quê?". Um toque responde.
// As respostas NÃO guardam o nome de quem respondeu: o resultado é só do setor (% do tempo em suporte).
'use strict';

const CATEGORIAS_AMOSTRA = [
  ['suporte', 'Suporte a outro setor'],
  ['planejado', 'Tarefa ou projeto planejado'],
  ['reuniao', 'Reunião'],
  ['outro', 'Outra coisa']
];
const SETORES_SUPORTE = ['Produção', 'Comercial', 'Pós-venda', 'Qualidade', 'Compras', 'Outro'];
const AMOSTRA_MIN_MIN = 50, AMOSTRA_MAX_MIN = 110;   // intervalo sorteado entre perguntas (minutos)
const AMOSTRA_ESPERA_MIN = 10;                       // a pergunta some se ninguém responder
const DIAS_AMOSTRAGEM = 14;                          // 2 semanas
const CHAVE_PROX_AMOSTRA = 'folhaSI.proximaAmostra';

const mediana = (v) => { if (!v.length) return null; const s = v.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const fmtNum = (n) => (n === null ? '—' : (Math.round(n * 10) / 10).toLocaleString('pt-BR'));

// ---------------------------------------------------------------------
// Fluxo
// ---------------------------------------------------------------------
function calcularFluxo(m) {
  const hoje = hojeISO();
  const todas = todasTarefas();
  const ativas = todas.filter(x => !estaCancelada(x.t));
  // Pedido especial: do registro até a resposta ao Comercial (dias úteis)
  const respondidos = todas.filter(x => x.t.pedidoEspecial && x.t.pedidoEspecial.decididoEm && x.t.pedidoEspecial.decididoEm.slice(0, 7) === m);
  const tempos = respondidos.map(x => diasUteisEntre((x.t.pedidoEspecial.registradoEm || x.t.criadaEm || x.t.pedidoEspecial.decididoEm).slice(0, 10), x.t.pedidoEspecial.decididoEm.slice(0, 10)));
  const emAnalise = todas.filter(x => x.t.pedidoEspecial && !x.t.pedidoEspecial.decisao && !estaCancelada(x.t)).length;
  // Tempo até concluir (dias corridos), tarefas feitas no mês
  const feitas = ativas.filter(x => x.t.status === 'Feito' && mesDe(x.t) === m && x.t.criadaEm && x.t.feitaEm);
  const ciclo = feitas.map(x => Math.max(0, diasEntre(x.t.criadaEm.slice(0, 10), x.t.feitaEm.slice(0, 10))));
  // Abertas agora
  const abertas = ativas.filter(x => x.t.status !== 'Feito');
  const idade = (t) => diasEntre((t.criadaEm || hoje).slice(0, 10), hoje);
  const envelhecendo = abertas.filter(x => idade(x.t) > 30).length;
  const aguardando = abertas.filter(x => x.t.status === 'Aguardando terceiros');
  const espera = aguardando.map(x => diasEntre((x.t.atualizadaEm || x.t.criadaEm || hoje).slice(0, 10), hoje));
  const canceladas = todas.filter(x => estaCancelada(x.t) && x.t.canceladaEm.slice(0, 7) === m).length;
  return {
    pedidosRespondidos: respondidos.length, respostaMediana: mediana(tempos),
    respostaNoPrazo: tempos.length ? Math.round(100 * tempos.filter(n => n <= DIAS_UTEIS_RESPOSTA).length / tempos.length) : null,
    pedidosEmAnalise: emAnalise, cicloMediana: mediana(ciclo), feitasComData: ciclo.length,
    abertas: abertas.length, envelhecendo, aguardando: aguardando.length, esperaMediana: mediana(espera), canceladas
  };
}

function blocoFluxoHTML(m) {
  const f = calcularFluxo(m);
  return bloco('Fluxo do trabalho', `
    <p class="painel-frase">Calculado sozinho a partir das datas de cada tarefa. Mede o fluxo, não as pessoas.</p>
    <div class="painel-numeros painel-numeros-mini">
      ${numeroGrande(fmtNum(f.respostaMediana), 'dias úteis para responder um pedido especial', `${f.pedidosRespondidos} respondido${f.pedidosRespondidos === 1 ? '' : 's'} em ${nomeMes(m)}${f.respostaNoPrazo !== null ? ` · ${f.respostaNoPrazo}% em até ${DIAS_UTEIS_RESPOSTA} dias` : ''} · ${f.pedidosEmAnalise} em análise`)}
      ${numeroGrande(fmtNum(f.cicloMediana), 'dias, da criação até concluir', `mediana de ${f.feitasComData} tarefa${f.feitasComData === 1 ? '' : 's'} feita${f.feitasComData === 1 ? '' : 's'} em ${nomeMes(m)}`)}
      ${numeroGrande(f.envelhecendo, 'abertas há mais de 30 dias', `de ${f.abertas} abertas`, f.envelhecendo > 0)}
      ${numeroGrande(f.aguardando, 'esperando terceiros', f.aguardando ? `sem movimento há ${fmtNum(f.esperaMediana)} dias (mediana)` : '')}
      ${numeroGrande(f.canceladas, `canceladas em ${nomeMes(m)}`, 'com motivo no histórico: limpar a lista também é progresso')}
    </div>`, 'painelFluxo', 'largo');
}

// ---------------------------------------------------------------------
// Amostragem
// ---------------------------------------------------------------------
function periodosAmostragem() { return Array.isArray(estado.amostragemPeriodos) ? estado.amostragemPeriodos : []; }
function periodoAtivo(iso = hojeISO()) { return periodosAmostragem().find(p => !p.encerradoEm && p.inicio <= iso && iso <= p.fim) || null; }
function amostras() { return Array.isArray(estado.amostras) ? estado.amostras : []; }

function resultadoAmostragem(per) {
  const lista = amostras().filter(a => (!per || (a.quando.slice(0, 10) >= per.inicio && a.quando.slice(0, 10) <= (per.encerradoEm || per.fim).slice(0, 10))));
  const n = lista.length;
  const porCat = Object.fromEntries(CATEGORIAS_AMOSTRA.map(([k]) => [k, 0]));
  const porSetor = Object.fromEntries(SETORES_SUPORTE.map(s => [s, 0]));
  lista.forEach(a => { if (porCat[a.categoria] !== undefined) porCat[a.categoria]++; if (a.categoria === 'suporte' && porSetor[a.setor] !== undefined) porSetor[a.setor]++; });
  return { n, porCat, porSetor };
}

function blocoAmostragemHTML() {
  const ed = podeEditar();
  const ativo = periodoAtivo();
  const per = ativo || periodosAmostragem().slice(-1)[0] || null;
  const r = resultadoAmostragem(per);
  const pct = (v) => (r.n ? Math.round(100 * v / r.n) : 0);
  const margem = r.n ? Math.round(100 * 1.96 * Math.sqrt(0.25 / r.n)) : null;   // erro máximo aproximado (95%)
  const cab = ativo
    ? `<p class="painel-frase"><strong>Semana de amostragem em andamento</strong> até ${fmtData(ativo.fim)}. O app pergunta algumas vezes por dia "Agora você está em quê?". Um toque responde, sem nome.</p>
       ${ed ? '<button class="botao-sec" data-acao="amo-encerrar">Encerrar a amostragem agora</button>' : ''}`
    : `<p class="painel-frase">Duas semanas por trimestre, o app pergunta algumas vezes por dia, em horários sorteados, "Agora você está em quê?". Dá um número confiável do suporte do dia a dia sem ninguém preencher formulário. As respostas não guardam o nome.</p>
       ${ed ? `<button class="botao" data-acao="amo-iniciar">${icone('relogio')} Iniciar ${DIAS_AMOSTRAGEM / 7} semanas de amostragem</button>` : ''}`;
  const resultado = r.n ? `
    <p class="painel-frase"><strong>${pct(r.porCat.suporte)}%</strong> do tempo em suporte a outros setores
      (${r.n} respostas${per ? `, de ${fmtData(per.inicio)} a ${fmtData((per.encerradoEm || per.fim).slice(0, 10))}` : ''}${margem !== null ? `; margem de ±${margem} pontos` : ''}).</p>
    ${barrasH(CATEGORIAS_AMOSTRA.map(([k, nome]) => ({ rotulo: nome, valor: r.porCat[k], classe: k === 'suporte' ? 'seg-laranja' : 'seg-azul-escuro', valorTexto: `${pct(r.porCat[k])}%` })), r.n)}
    ${r.porCat.suporte ? `<h3 class="painel-sub">Suporte, por setor atendido</h3>
      ${barrasH(SETORES_SUPORTE.filter(s => r.porSetor[s]).map(s => ({ rotulo: s, valor: r.porSetor[s], classe: 'seg-laranja', valorTexto: `${Math.round(100 * r.porSetor[s] / r.porCat.suporte)}%` })), r.porCat.suporte)}` : ''}` : '';
  return bloco('Suporte do dia a dia (amostragem)', cab + resultado, 'painelAmostragem', 'largo');
}

// Pergunta em horários sorteados, só no expediente e só na semana de amostragem
function sortearProxima() {
  const min = AMOSTRA_MIN_MIN + Math.random() * (AMOSTRA_MAX_MIN - AMOSTRA_MIN_MIN);
  const t = Date.now() + min * 60000;
  try { localStorage.setItem(CHAVE_PROX_AMOSTRA, String(t)); } catch (e) { /* ignora */ }
  return t;
}
function verificarAmostragem() {
  if (!estado || !arm.usuario || !podeEditar() || !periodoAtivo() || !dentroDoExpediente()) return;
  if ($('#amostra-pergunta')) return;
  let prox = Number(localStorage.getItem(CHAVE_PROX_AMOSTRA) || 0);
  if (!prox) prox = sortearProxima();
  if (Date.now() < prox) return;
  sortearProxima();
  mostrarPerguntaAmostra();
}

function mostrarPerguntaAmostra() {
  const caixa = document.createElement('div');
  caixa.id = 'amostra-pergunta';
  caixa.className = 'amostra-pergunta';
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-label', 'Amostragem: agora você está em quê?');
  caixa.innerHTML = `
    <p class="amostra-titulo">${icone('relogio')} Amostragem: <strong>agora</strong> você está em quê?</p>
    <div class="amostra-botoes">${CATEGORIAS_AMOSTRA.map(([k, nome]) => `<button class="botao-sec" data-acao="amo-responder" data-cat="${k}">${nome}</button>`).join('')}</div>
    <button class="botao-link amostra-fechar" data-acao="amo-pular">Agora não</button>`;
  document.body.appendChild(caixa);
  if (typeof mostrarAviso === 'function' && document.hidden) mostrarAviso('Amostragem', 'Agora você está em quê? Um toque responde.', location.hash || '#/meudia', 'amostra');
  setTimeout(() => { if (caixa.isConnected) caixa.remove(); }, AMOSTRA_ESPERA_MIN * 60000);
}

function registrarAmostra(categoria, setor = '') {
  if (!Array.isArray(estado.amostras)) estado.amostras = [];
  estado.amostras.push({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), quando: new Date().toISOString(), categoria, setor });
  salvar();
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || !b.dataset.acao.startsWith('amo-')) return;
  const caixa = $('#amostra-pergunta');
  switch (b.dataset.acao) {
    case 'amo-responder': {
      const cat = b.dataset.cat;
      if (cat === 'suporte' && caixa) {
        caixa.innerHTML = `<p class="amostra-titulo">Suporte a qual setor?</p>
          <div class="amostra-botoes">${SETORES_SUPORTE.map(s => `<button class="botao-sec" data-acao="amo-setor" data-setor="${s}">${s}</button>`).join('')}</div>`;
        return;
      }
      registrarAmostra(cat);
      if (caixa) caixa.remove();
      aviso('Obrigado. Resposta registrada, sem o seu nome.');
      break;
    }
    case 'amo-setor':
      registrarAmostra('suporte', b.dataset.setor);
      if (caixa) caixa.remove();
      aviso('Obrigado. Resposta registrada, sem o seu nome.');
      break;
    case 'amo-pular': if (caixa) caixa.remove(); break;
    case 'amo-iniciar': {
      if (!podeEditar()) break;
      if (!Array.isArray(estado.amostragemPeriodos)) estado.amostragemPeriodos = [];
      const ini = hojeISO();
      estado.amostragemPeriodos.push({ id: 'p' + Date.now().toString(36), inicio: ini, fim: somarDias(ini, DIAS_AMOSTRAGEM - 1), iniciadoPor: quemSou(), encerradoEm: '' });
      salvar();
      sortearProxima();
      renderPainel();
      aviso(`Amostragem iniciada até ${fmtData(somarDias(ini, DIAS_AMOSTRAGEM - 1))}.`);
      break;
    }
    case 'amo-encerrar': {
      const p = periodoAtivo();
      if (!p || !podeEditar()) break;
      p.encerradoEm = new Date().toISOString();
      salvar();
      renderPainel();
      aviso('Amostragem encerrada.');
      break;
    }
  }
});

function iniciarAmostragem() {
  verificarAmostragem();
  setInterval(verificarAmostragem, 60 * 1000);
}
