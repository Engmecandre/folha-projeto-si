// revisao.js — Revisão semanal guiada (GTD, 15 minutos, sugestão: sexta-feira antes do almoço)
// e o aviso de limite de tarefas em andamento por pessoa (Teoria das Restrições).
// Carregado depois de painel.js e antes de app.js.
'use strict';

const LIMITE_ANDAMENTO = 3;   // acima disso, só um aviso: "termine antes de começar outra"
const DIAS_REVISAO = 7;
let pessoaRevisao = '';

function emAndamentoDe(nome, exceto) {
  return tarefasAtivas().filter(x => x.t.id !== exceto && x.t.status === 'Em andamento' && nomesDe(x.t.quem).includes(nome)).length;
}
// Chamado por mudarStatus (tarefas.js) quando a tarefa vai para "Em andamento"
function avisoLimiteAndamento(t) {
  const acima = nomesDe(t.quem).filter(n => emAndamentoDe(n, t.id) >= LIMITE_ANDAMENTO);
  if (!acima.length) return;
  setTimeout(() => aviso(`${acima.join(' e ')} já ${acima.length > 1 ? 'têm' : 'tem'} ${LIMITE_ANDAMENTO} ou mais tarefas em andamento. Termine uma antes de começar outra (é só um aviso).`), 700);
}

function ultimaRevisao(nome) {
  const r = (estado.revisoes || []).filter(x => x.quem === nome).sort((a, b) => b.quando.localeCompare(a.quando))[0];
  return r ? r.quando : '';
}
function revisaoPendente(nome) {
  const u = ultimaRevisao(nome);
  return !u || diasEntre(u.slice(0, 10), hojeISO()) >= DIAS_REVISAO;
}
// Faixa no Kanban quando a pessoa do filtro está sem revisão há 7 dias
function faixaRevisaoHTML() {
  const n = filtrosTarefa.quem;
  if (!n || !podeEditar() || !revisaoPendente(n)) return '';
  const u = ultimaRevisao(n);
  return `<div class="faixa-revisao" data-ajuda="revisaoSemanal">${icone('relogio')}
    <span><strong>${esc(n)}: hora da revisão semanal</strong> (15 minutos). ${u ? `A última foi em ${fmtData(u.slice(0, 10))}.` : 'Ainda não foi feita nenhuma.'}</span>
    <a class="botao botao-peq" href="#/revisao" data-acao="rev-abrir" data-quem="${esc(n)}">Fazer agora</a></div>`;
}

// ---------------------------------------------------------------------
// Tela
// ---------------------------------------------------------------------
function linhaRevisao({ t, p }, botoes) {
  const pr = prioridadeDe(t, p);
  return `
    <li>
      <span class="rev-texto">${pr.cor ? seloCor(pr.cor) + ' ' : ''}<a href="#/tarefa/${t.id}" target="_blank" rel="noopener">${esc(t.oQueFazer)}</a></span>
      <span class="rev-info">${esc(t.quem || 'Sem responsável')} · ${t.prazo ? 'prazo ' + fmtData(t.prazo) : 'sem prazo'}${t.aguardando ? ' · espera: ' + esc(t.aguardando) : ''}${p ? ' · ' + esc(p.numero) : ''}</span>
      <span class="rev-botoes">${botoes.map(([acao, txt]) => `<button class="botao-sec botao-peq" data-acao="${acao}" data-tid="${t.id}">${txt}</button>`).join('')}</span>
    </li>`;
}

function passoRevisao(n, titulo, lista, ajuda, vazioTxt, corpo) {
  const ok = !lista.length;
  return `
    <section class="rev-passo ${ok ? 'rev-ok' : ''}" data-ajuda="${ajuda}">
      <h2><span class="rev-num">${ok ? icone('check') : n}</span> ${titulo} <span class="coluna-qtd">${lista.length}</span></h2>
      ${ok ? `<p class="rev-vazio">${vazioTxt}</p>` : corpo}
    </section>`;
}

function renderRevisao() {
  projetoAberto = null;
  document.body.dataset.tela = 'revisao';
  const pessoas = pessoasConhecidas();
  if (!pessoaRevisao) pessoaRevisao = filtrosTarefa.quem || '';
  const nome = pessoaRevisao;
  const ed = podeEditar();
  const minhas = tarefasAtivas().filter(x => !nome || nomesDe(x.t.quem).includes(nome));
  const abertas = minhas.filter(x => x.t.status !== 'Feito' && !estaBloqueada(x.t));
  const atrasadas = abertas.filter(x => estaAtrasada(x.t)).sort(ordenarTarefas);
  const paradas = abertas.filter(x => !estaAtrasada(x.t) && estaParada(x.t) && x.t.status !== 'Aguardando terceiros').sort(ordenarTarefas);
  const aguardando = abertas.filter(x => x.t.status === 'Aguardando terceiros').sort(ordenarTarefas);
  const semPrazo = abertas.filter(x => vazio(x.t.prazo)).sort(ordenarTarefas);
  const andamento = abertas.filter(x => x.t.status === 'Em andamento');
  const projetos = projetosAbertos().filter(p => projetoSemProximaAcao(p) && (!nome || nomesDe(p.responsavel).includes(nome)));
  const ideias = estado.algumDia || [];
  const u = nome ? ultimaRevisao(nome) : '';
  const btPrazo = ['rev-prazo', '+7 dias'], btFeito = ['rev-feito', 'Já está feita'], btAndou = ['rev-andou', 'Ainda vale'], btCobrei = ['rev-cobrei', 'Cobrei hoje'], btAlgum = ['rev-algum-dia', 'Algum dia'];

  $('#conteudo').innerHTML = `
    <section class="revisao">
      <div class="barra-titulo">
        <div>
          <h1>Revisão semanal</h1>
          <p class="sub">15 minutos, de preferência na sexta antes do almoço. Deixe cada passo verde e a lista volta a ser confiável.
            ${u ? `Última revisão de ${esc(nome)}: ${fmtDataHora(u)}.` : ''}</p>
        </div>
        <label class="filtro" data-ajuda="tFiltroQuem"><span>De quem?</span>
          <select id="rev-quem"><option value="">Todos (setor)</option>${pessoas.map(n => `<option ${n === nome ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      </div>

      ${passoRevisao(1, 'Esvaziar a caixa de entrada', estado.entrada || [], 'caixaEntrada', 'Caixa de entrada vazia.', '<div id="caixa-entrada" class="rev-entrada"></div>')}
      ${passoRevisao(2, 'Atrasadas: novo prazo, feita ou replanejar', atrasadas, 'tfAtrasadas', 'Nada atrasado.',
        `<ul class="rev-lista">${atrasadas.map(x => linhaRevisao(x, [btPrazo, btFeito])).join('')}</ul>`)}
      ${passoRevisao(3, 'Paradas há mais de 15 dias', paradas, 'tfParadas', 'Nada parado.',
        `<ul class="rev-lista">${paradas.map(x => linhaRevisao(x, [btAndou, btFeito, btAlgum])).join('')}</ul>`)}
      ${passoRevisao(4, 'Aguardando terceiros: quem cobrar', aguardando, 'tfAguardando', 'Nada esperando terceiros.',
        `<ul class="rev-lista">${aguardando.map(x => linhaRevisao(x, [btCobrei, btFeito])).join('')}</ul>`)}
      ${passoRevisao(5, 'Sem prazo: dar um prazo ou guardar', semPrazo, 'tfSemPrazo', 'Toda tarefa tem prazo.',
        `<ul class="rev-lista">${semPrazo.map(x => linhaRevisao(x, [btPrazo, btAlgum])).join('')}</ul>`)}
      ${passoRevisao(6, 'Projetos sem próxima ação', projetos, 'alertaSemAcao', 'Todo projeto aberto tem uma próxima ação.',
        `<ul class="rev-lista">${projetos.map(p => `<li><span class="rev-texto"><a href="#/projeto/${p.id}">${esc(p.numero)} · ${esc(p.nome || 'Projeto sem nome')}</a></span>
          <span class="rev-info">${esc(p.responsavel || 'Sem responsável')} · abra a folha e crie a próxima ação no bloco 5</span></li>`).join('')}</ul>`)}
      ${passoRevisao(7, `Em andamento: no máximo ${LIMITE_ANDAMENTO} por pessoa`, nome && andamento.length > LIMITE_ANDAMENTO ? andamento : [], 'limiteAndamento',
        nome ? `${esc(nome)} tem ${andamento.length} em andamento.` : 'Escolha uma pessoa para conferir.',
        `<p class="rev-aviso">${esc(nome)} tem ${andamento.length} tarefas em andamento. Escolha as ${LIMITE_ANDAMENTO} mais importantes e volte as outras para "A fazer".</p>
         <ul class="rev-lista">${andamento.sort(ordenarTarefas).map(x => linhaRevisao(x, [['rev-voltar', 'Voltar para A fazer'], btFeito])).join('')}</ul>`)}
      <section class="rev-passo rev-ideias" data-ajuda="algumDia">
        <h2><span class="rev-num">8</span> Olhar o "Algum dia / talvez" <span class="coluna-qtd">${ideias.length}</span></h2>
        ${ideias.length ? `<p class="rev-vazio">Alguma ideia já pode virar tarefa? Use "Virar tarefa" no Kanban.</p>
          <ul class="rev-lista">${ideias.map(i => `<li><span class="rev-texto">${esc(i.texto)}</span><span class="rev-info">${esc(i.quem || '')}</span></li>`).join('')}</ul>` : '<p class="rev-vazio">Nenhuma ideia guardada.</p>'}
      </section>

      ${ed ? `<div class="rev-fim">
        <button class="botao" data-acao="rev-concluir" ${nome ? '' : 'disabled'}>${icone('check')} Revisão concluída${nome ? ' · ' + esc(nome) : ''}</button>
        ${nome ? '' : '<span class="painel-dica">Escolha de quem é a revisão para registrar.</span>'}
      </div>` : ''}
    </section>`;
  renderEntrada();
}

function acaoRevisao(acao, id) {
  const a = acharTarefa(id);
  if (!a || !podeEditar()) return;
  const { t } = a;
  switch (acao) {
    case 'rev-prazo': {
      const base = vazio(t.prazo) || t.prazo < hojeISO() ? hojeISO() : t.prazo;
      t.prazo = somarDias(base, 7); tocar(t);
      registrarTarefa(t, `Revisão semanal: novo prazo ${fmtData(t.prazo)}`);
      aviso(`Novo prazo: ${fmtData(t.prazo)}.`);
      break;
    }
    case 'rev-feito': mudarStatus(a, 'Feito'); aviso('Marcada como feita.'); break;
    case 'rev-andou': tocar(t); registrarTarefa(t, 'Revisão semanal: ainda vale'); aviso('Combinado: a tarefa continua valendo.'); break;
    case 'rev-cobrei': tocar(t); registrarTarefa(t, `Revisão semanal: cobrou ${t.aguardando || 'o terceiro'}`); aviso('Cobrança registrada no histórico da tarefa.'); break;
    case 'rev-voltar': mudarStatus(a, 'A fazer'); aviso('Voltou para "A fazer".'); break;
    case 'rev-algum-dia': {
      cancelarTarefa(a, 'Guardada em "Algum dia / talvez" na revisão semanal');
      estado.algumDia.push({ id: novoIdTarefa(), texto: t.oQueFazer, quem: t.quem, criadaEm: new Date().toISOString() });
      aviso('Guardada em "Algum dia / talvez".');
      break;
    }
  }
  salvar();
  renderRevisao();
}

document.addEventListener('change', ev => {
  if (ev.target.id === 'rev-quem') { pessoaRevisao = ev.target.value; renderRevisao(); }
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  const acao = b.dataset.acao;
  if (acao === 'rev-abrir') { pessoaRevisao = filtrosTarefa.quem || b.dataset.quem || ''; return; }   // o link já leva a #/revisao
  if (acao === 'rev-concluir') {
    if (!podeEditar() || !pessoaRevisao) return;
    estado.revisoes = estado.revisoes || [];
    estado.revisoes.push({ quem: pessoaRevisao, quando: new Date().toISOString() });
    salvar();
    aviso(`Revisão semanal de ${pessoaRevisao} registrada. Até a próxima sexta!`);
    renderRevisao();
    return;
  }
  if (acao.startsWith('rev-') && b.dataset.tid) acaoRevisao(acao, b.dataset.tid);
});
// A caixa de entrada também funciona dentro da revisão: redesenha a tela depois de cada decisão
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao^="ent-"]');
  if (b && document.body.dataset.tela === 'revisao') setTimeout(() => { if ($('#modal').hidden) renderRevisao(); }, 0);
});
