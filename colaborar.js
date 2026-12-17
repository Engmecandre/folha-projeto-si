// colaborar.js — Etapa 2: anotar, pegar e passar tarefas, triagem "tarefa ou projeto",
// faixa Urgente e desempate pela hierarquia da empresa (Segurança > Qualidade > Entrega > Custo).
// Carregado depois de gtd.js e antes de app.js.
'use strict';

// Hierarquia da empresa: desempata a ordem das tarefas de mesma cor
const NATUREZAS = ['Segurança', 'Qualidade', 'Entrega', 'Custo'];
const ORDEM_NATUREZA = { 'Segurança': 0, 'Qualidade': 1, 'Entrega': 2, 'Custo': 3, '': 4 };
const LIMITE_URGENTE = 2;      // urgentes abertas por pessoa; acima disso, só um aviso
const NOTAS_VISIVEIS = 3;      // anotações mostradas sem abrir o histórico

// As 4 perguntas da triagem: um SIM sugere virar projeto
const PERGUNTAS_TRIAGEM = [
  ['desenho', 'Vai gerar desenho de fabricação para arquivar?'],
  ['pessoas', 'Precisa de mais de uma pessoa, de outro setor ou de terceiro?'],
  ['fmea', 'Mexe em segurança, estrutura ou pede o FMEA simplificado?'],
  ['prazo', 'Vai levar mais de 2 semanas de trabalho?']
];

const ehUrgente = (t) => !!t.urgente && t.status !== 'Feito' && !estaCancelada(t);
function urgentesAbertas() { return tarefasAtivas().filter(x => ehUrgente(x.t)); }

function resultadoTriagem(t) {
  const r = t.triagem || {};
  const respondidas = PERGUNTAS_TRIAGEM.filter(([k]) => r[k] === 'sim' || r[k] === 'nao');
  const sins = PERGUNTAS_TRIAGEM.filter(([k]) => r[k] === 'sim');
  return { completa: respondidas.length === PERGUNTAS_TRIAGEM.length, sins, algum: respondidas.length > 0 };
}

// ---------------------------------------------------------------------
// Pedaços do painel da tarefa
// ---------------------------------------------------------------------
function notasDe(t) { return (t.historico || []).filter(h => h.nota); }

function anotarHTML(t) {
  const ed = podeEditar();
  const notas = notasDe(t).slice(0, NOTAS_VISIVEIS);
  return `
    <div class="anotar" data-ajuda="cAnotar">
      ${ed ? `
      <label class="campo"><span class="rotulo">Anotar o que foi feito</span>
        <span class="anotar-linha">
          <input id="c-nota" type="text" maxlength="300" placeholder="Ex.: Liguei para o fornecedor, amostra chega sexta" autocomplete="off">
          <button type="button" class="botao" data-acao="c-anotar">${icone('mais')} Anotar</button>
        </span></label>` : ''}
      ${notas.length ? `<ul class="anotacoes">${notas.map(h => `<li><span class="anotacao-quando">${esc(fmtDataHora(h.quando))} · ${esc(h.quem)}</span> ${esc(h.oQue)}</li>`).join('')}</ul>` : ''}
    </div>`;
}

function pessoaBotoesHTML(t) {
  if (!podeEditar() || t.status === 'Feito' || estaCancelada(t)) return '';
  const eu = quemSou();
  const jaEhMinha = nomesDe(t.quem).includes(eu);
  return `
    <div class="pessoa-botoes" data-ajuda="cPegar">
      ${jaEhMinha ? '' : `<button type="button" class="botao-sec botao-peq" data-acao="c-pegar">${icone('usuario')} Pegar para mim</button>`}
      <button type="button" class="botao-sec botao-peq" data-acao="c-passar-abrir">${icone('seta')} Passar para</button>
    </div>
    <div id="c-passar-form"></div>`;
}

function urgenciaHTML(t) {
  const dis = podeEditar() ? '' : 'disabled';
  return `
    <div class="grade-2">
      <div class="campo" data-ajuda="cUrgente"><span class="rotulo">Urgente?</span>
        <button type="button" class="botao-urgente ${t.urgente ? 'ativo' : ''}" data-acao="c-urgente" aria-pressed="${!!t.urgente}" ${dis}>
          ${t.urgente ? `${icone('alerta')} Urgente` : 'Não é urgente'}</button></div>
      <label class="campo" data-ajuda="cNatureza"><span class="rotulo">Impacto principal</span>
        <select id="tp-natureza" data-t="natureza" ${dis}><option value="">(não definido)</option>
          ${NATUREZAS.map(n => `<option ${t.natureza === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>`;
}

function triagemHTML(t, p) {
  if (p || t.status === 'Feito' || estaCancelada(t)) return '';
  const ed = podeEditar();
  const r = t.triagem || {};
  const res = resultadoTriagem(t);
  let conclusao = '<p class="triagem-conclusao">Responda as 4 perguntas. Um SIM já sugere virar projeto.</p>';
  if (res.sins.length) {
    conclusao = `<p class="triagem-conclusao triagem-projeto">${icone('alerta')} <strong>Sugiro virar projeto.</strong> ${res.sins.length === 1 ? 'Uma resposta' : res.sins.length + ' respostas'} SIM.</p>
      ${ed ? `<button type="button" class="botao" data-acao="g-promover">${icone('seta')} Virar projeto agora</button>` : ''}`;
  } else if (res.completa) {
    conclusao = `<p class="triagem-conclusao triagem-tarefa">${icone('check')} <strong>Continua tarefa</strong>, com um só responsável.</p>`;
  }
  return `
    <details class="triagem" data-ajuda="cTriagem" ${res.algum && !res.completa ? 'open' : ''}>
      <summary>Tarefa ou projeto? ${res.sins.length ? '· sugere projeto' : res.completa ? '· continua tarefa' : ''}</summary>
      <ol class="triagem-lista">
        ${PERGUNTAS_TRIAGEM.map(([k, txt]) => `
          <li><span>${esc(txt)}</span>
            <span class="triagem-botoes" role="group" aria-label="${esc(txt)}">
              <button type="button" class="sim-nao ${r[k] === 'sim' ? 'ativo sim' : ''}" data-acao="c-triagem" data-q="${k}" data-v="sim" aria-pressed="${r[k] === 'sim'}" ${ed ? '' : 'disabled'}>Sim</button>
              <button type="button" class="sim-nao ${r[k] === 'nao' ? 'ativo nao' : ''}" data-acao="c-triagem" data-q="${k}" data-v="nao" aria-pressed="${r[k] === 'nao'}" ${ed ? '' : 'disabled'}>Não</button>
            </span></li>`).join('')}
      </ol>
      ${conclusao}
    </details>`;
}

// Selos no cartão do Kanban
function selosColaborarHTML(t) {
  return `${ehUrgente(t) ? `<span class="selo selo-urgente">${icone('alerta')} Urgente</span>` : ''}${t.natureza === 'Segurança' ? '<span class="selo selo-seguranca">Segurança</span>' : ''}`;
}

// Faixa acima do Kanban com as urgentes abertas
function faixaUrgenteHTML() {
  const urg = urgentesAbertas().sort(ordenarTarefas);
  if (!urg.length) return '';
  return `
    <section class="faixa-urgente" data-ajuda="cUrgente">
      <h2>${icone('alerta')} Urgentes agora <span class="coluna-qtd">${urg.length}</span></h2>
      <ul>${urg.map(({ t }) => `<li><button class="botao-link" data-acao="c-abrir" data-id="${t.id}">${esc(t.oQueFazer.slice(0, 90) || 'Tarefa sem título')}</button> · ${esc(t.quem || 'sem responsável')}</li>`).join('')}</ul>
    </section>`;
}

// ---------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------
function tarefaAbertaEditavel() {
  if (!tarefaAberta || !podeEditar()) return null;
  return acharTarefa(tarefaAberta);
}

function anotar() {
  const a = tarefaAbertaEditavel();
  const el = $('#c-nota');
  if (!a || !el) return;
  const texto = el.value.trim();
  if (!texto) { el.focus(); aviso('Escreva uma frase curta sobre o que foi feito.'); return; }
  a.t.historico.unshift({ quem: quemSou(), quando: new Date().toISOString(), oQue: texto, nota: true });
  tocar(a.t);
  salvar();
  abrirTarefa(a.t.id, 'c-nota');
  aviso('Anotado no histórico, com data e hora.');
}

function passarPara(destino, motivo) {
  const a = tarefaAbertaEditavel();
  if (!a) return;
  const antes = a.t.quem || 'ninguém';
  if (destino === a.t.quem) { aviso(`A tarefa já é de ${destino}.`); return; }
  a.t.quem = destino;
  tocar(a.t);
  registrarTarefa(a.t, `Passou de ${antes} para ${destino}${motivo ? ': ' + motivo : ''}`);
  salvar();
  abrirTarefa(a.t.id);
  aviso(`Tarefa passada para ${destino}.`);
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  switch (b.dataset.acao) {
    case 'c-anotar': anotar(); break;
    case 'c-pegar': {
      const a = tarefaAbertaEditavel();
      if (!a) break;
      const eu = quemSou();
      const antes = a.t.quem;
      a.t.quem = eu;
      tocar(a.t);
      registrarTarefa(a.t, `Pegou a tarefa${antes ? ' (antes: ' + antes + ')' : ''}`);
      salvar();
      abrirTarefa(a.t.id);
      aviso(`A tarefa agora é sua, ${eu}.`);
      break;
    }
    case 'c-passar-abrir':
      $('#c-passar-form').innerHTML = `
        <div class="passar-form">
          <label class="campo"><span class="rotulo">Para quem?</span>
            <input id="c-passar-quem" type="text" list="lista-pessoas-painel" autocomplete="off"></label>
          <label class="campo"><span class="rotulo">Por quê? (opcional)</span>
            <input id="c-passar-motivo" type="text" maxlength="200" placeholder="Ex.: é da área de elétrica"></label>
          <button type="button" class="botao botao-peq" data-acao="c-passar-confirmar">Passar</button>
        </div>`;
      $('#c-passar-quem').focus();
      break;
    case 'c-passar-confirmar': {
      const destino = $('#c-passar-quem').value.trim();
      if (!destino) { $('#c-passar-quem').focus(); aviso('Escolha para quem passar.'); break; }
      passarPara(destino, $('#c-passar-motivo').value.trim());
      break;
    }
    case 'c-urgente': {
      const a = tarefaAbertaEditavel();
      if (!a) break;
      a.t.urgente = !a.t.urgente;
      tocar(a.t);
      registrarTarefa(a.t, a.t.urgente ? 'Marcou como urgente' : 'Tirou a urgência');
      salvar();
      abrirTarefa(a.t.id);
      if (a.t.urgente) {
        const acima = nomesDe(a.t.quem).filter(n => urgentesAbertas().filter(x => nomesDe(x.t.quem).includes(n)).length > LIMITE_URGENTE);
        if (acima.length) setTimeout(() => aviso(`${acima.join(' e ')} já ${acima.length > 1 ? 'têm' : 'tem'} mais de ${LIMITE_URGENTE} urgentes. Se tudo é urgente, nada é: veja se alguma pode esperar (é só um aviso).`), 700);
      }
      break;
    }
    case 'c-triagem': {
      const a = tarefaAbertaEditavel();
      if (!a) break;
      const k = b.dataset.q, v = b.dataset.v;
      if (!a.t.triagem || typeof a.t.triagem !== 'object') a.t.triagem = {};
      a.t.triagem[k] = a.t.triagem[k] === v ? '' : v;
      tocar(a.t);
      const res = resultadoTriagem(a.t);
      if (res.completa) {
        registrarTarefa(a.t, res.sins.length
          ? `Triagem: sugere virar projeto (${res.sins.map(([q]) => ({ desenho: 'desenho', pessoas: 'mais pessoas', fmea: 'segurança/FMEA', prazo: 'mais de 2 semanas' }[q])).join(', ')})`
          : 'Triagem: continua tarefa');
      }
      salvar();
      abrirTarefa(a.t.id);
      const det = $('.triagem');
      if (det) { det.open = true; const bt = $(`.sim-nao[data-q="${k}"][data-v="${v}"]`); if (bt) bt.focus(); }
      break;
    }
    case 'c-abrir': abrirTarefa(b.dataset.id); break;
  }
});

document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'c-nota') { ev.preventDefault(); anotar(); }
  if (ev.target.id === 'c-passar-quem' || ev.target.id === 'c-passar-motivo') { ev.preventDefault(); $('[data-acao="c-passar-confirmar"]').click(); }
});
