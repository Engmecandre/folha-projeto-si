// meudia.js — Etapa 3: "Meu dia", o gestor virtual por regras.
// Cada pessoa vê no máximo 5 tarefas que pedem ação hoje, com botões de um toque:
// Andou · Cobrei · Novo prazo · Feito · Cancelar. Também escolhe as 3 da semana.
// O Gestor do setor vê, além disso, as tarefas da equipe que "precisam de ajuda":
// sem resposta há 3 dias úteis depois de atrasar, parar ou esperar terceiros.
// Tudo por regras fixas; a IA (algoritmo da TI) poderá reescrever o texto depois.
'use strict';

const MAX_HOJE = 5;              // linhas do resumo
const MAX_SEMANA = 3;            // tarefas escolhidas para a semana
const DIAS_COBRAR = 7;           // esperando terceiros sem movimento há mais que isso = cobrar
const DIAS_AJUDA = 3;            // dias úteis sem resposta para aparecer ao gestor

// Semana ISO: "2026-W51"
function semanaDe(iso) {
  const d = dataDeISO(iso);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const s1 = new Date(d.getFullYear(), 0, 4);
  const n = 1 + Math.round(((d - s1) / 86400000 - 3 + ((s1.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(n).padStart(2, '0')}`;
}
const semanaAtual = () => semanaDe(hojeISO());

const minhas = (nome) => tarefasAtivas().filter(x => x.t.status !== 'Feito' && nomesDe(x.t.quem).includes(nome));
const ultimaMexida = (t) => (t.atualizadaEm || t.criadaEm || hojeISO()).slice(0, 10);
const maisRecente = (a, b) => (a > b ? a : b);

// Por que a tarefa pede ação hoje (null = não pede)
function motivoHoje(t) {
  const hoje = hojeISO();
  if (ehUrgente(t)) return { chave: 'urgente', texto: 'Urgente', desde: ultimaMexida(t) };
  if (estaAtrasada(t)) return { chave: 'atrasada', texto: `Atrasada desde ${fmtData(t.prazo)}`, desde: maisRecente(t.prazo, ultimaMexida(t)) };
  if (t.status === 'Aguardando terceiros') {
    const n = diasEntre(ultimaMexida(t), hoje);
    if (n > DIAS_COBRAR) return { chave: 'cobrar', texto: `Esperando ${t.aguardando || 'terceiros'} há ${n} dias`, desde: somarDias(ultimaMexida(t), DIAS_COBRAR) };
    return null;
  }
  if (estaParada(t)) return { chave: 'parada', texto: `Sem movimento há ${diasEntre(ultimaMexida(t), hoje)} dias`, desde: somarDias(ultimaMexida(t), DIAS_PARADA) };
  return null;
}

// Precisa de ajuda: pede ação e ninguém respondeu há 3 dias úteis
function precisaAjuda(t) {
  const m = motivoHoje(t);
  if (!m || m.chave === 'urgente') return null;
  const dias = diasUteisEntre(m.desde, hojeISO());
  return dias >= DIAS_AJUDA ? Object.assign({ dias }, m) : null;
}

// As até 5 linhas do dia, na ordem: urgentes, atrasadas, as da semana, paradas, cobrar e a principal
function itensDoDia(nome) {
  const lista = minhas(nome).filter(x => !estaBloqueada(x.t)).sort(ordenarTarefas);
  const sem = semanaAtual();
  const itens = [], vistos = new Set();
  const por = (filtro, motivo) => lista.forEach(x => {
    if (itens.length >= MAX_HOJE || vistos.has(x.t.id)) return;
    const m = filtro(x.t);
    if (!m) return;
    vistos.add(x.t.id);
    itens.push(Object.assign({}, x, { motivo: motivo || m }));
  });
  por(t => { const m = motivoHoje(t); return m && m.chave === 'urgente' ? m : null; });
  por(t => { const m = motivoHoje(t); return m && m.chave === 'atrasada' ? m : null; });
  por(t => (t.semana === sem ? { chave: 'semana', texto: 'Uma das 3 da semana' } : null));
  por(t => { const m = motivoHoje(t); return m && ['parada', 'cobrar'].includes(m.chave) ? m : null; });
  if (!itens.some(i => ['semana', 'urgente'].includes(i.motivo.chave))) {
    por(t => (t.status !== 'Aguardando terceiros' ? { chave: 'principal', texto: 'A mais importante da sua lista' } : null));
  }
  return itens;
}

function textoCobranca(t) {
  return `Olá${t.aguardando ? ', ' + t.aguardando.split(':')[0].trim() : ''}. Estou acompanhando "${t.oQueFazer}". Você tem uma previsão? Obrigado. ${quemSou()} · Engenharia de Produto SI`;
}

// ---------------------------------------------------------------------
// Tela
// ---------------------------------------------------------------------
function linhaDiaHTML({ t, p, motivo }, mostrarQuem = false) {
  const ed = podeEditar();
  const pr = prioridadeDe(t, p);
  const aguardando = t.status === 'Aguardando terceiros';
  return `
    <li class="dia-item motivo-${motivo.chave}" data-tid="${t.id}">
      <div class="dia-topo">
        <span class="dia-motivo">${motivo.chave === 'semana' || motivo.chave === 'principal' ? icone('bandeira') : icone('alerta')} ${esc(motivo.texto)}${motivo.dias ? ` · sem resposta há ${motivo.dias} dias úteis` : ''}</span>
        ${pr.cor ? `<span class="selo selo-pri pri-${pr.cor}">${esc(NOME_COR[pr.cor])}</span>` : ''}
      </div>
      <button class="dia-titulo" data-acao="md-abrir" data-id="${t.id}">${esc(t.oQueFazer || 'Tarefa sem título')}</button>
      <div class="dia-info">${mostrarQuem ? `${icone('usuario')} ${esc(t.quem || 'sem responsável')} · ` : ''}${p ? esc(nomeProjetoCurto(p)) + ' · ' : ''}${t.prazo ? 'Prazo ' + fmtData(t.prazo) : 'Sem prazo'}</div>
      ${ed ? `
      <div class="dia-botoes">
        <button class="botao-sec" data-acao="md-andou" data-id="${t.id}">${icone('check')} Andou</button>
        ${aguardando ? `<button class="botao-sec" data-acao="md-cobrei" data-id="${t.id}">${icone('relogio')} Cobrei</button>
        <button class="botao-sec" data-acao="md-copiar" data-id="${t.id}">Copiar texto da cobrança</button>` : ''}
        <button class="botao-sec" data-acao="md-prazo" data-id="${t.id}">${icone('calendario')} Novo prazo</button>
        <button class="botao-sec" data-acao="md-feito" data-id="${t.id}">${icone('check')} Feito</button>
        <button class="botao-sec" data-acao="md-cancelar" data-id="${t.id}">${icone('x')} Cancelar</button>
      </div>
      <div class="dia-form" id="md-form-${t.id}"></div>` : ''}
    </li>`;
}

function renderMeuDia() {
  projetoAberto = null;
  document.body.dataset.tela = 'meudia';
  const nome = quemSou();
  const itens = itensDoDia(nome);
  const todas = minhas(nome);
  const sem = semanaAtual();
  const daSemana = todas.filter(x => x.t.semana === sem);
  const ehGestor = gestorDoSetor() && gestorDoSetor() === nome;
  const ajuda = ehGestor ? tarefasAtivas().filter(x => x.t.status !== 'Feito' && !nomesDe(x.t.quem).includes(nome))
    .map(x => Object.assign({}, x, { motivo: precisaAjuda(x.t) })).filter(x => x.motivo).sort(ordenarTarefas) : [];
  const urgEquipe = ehGestor ? urgentesAbertas().filter(x => !nomesDe(x.t.quem).includes(nome)) : [];
  const h = new Date().getHours();
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const dataTxt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#conteudo').innerHTML = `
    <section class="meu-dia">
      <div class="barra-titulo">
        <div>
          <h1>${saudacao}, ${esc(nome)}</h1>
          <p class="sub">${esc(dataTxt)} · ${todas.length} ${todas.length === 1 ? 'tarefa aberta' : 'tarefas abertas'} com você.</p>
        </div>
        <a class="botao-sec" href="#/tarefas" data-acao="md-ver-todas">Ver todas no Kanban ${icone('seta')}</a>
      </div>

      <section class="dia-bloco" data-ajuda="mdHoje">
        <h2>Para hoje <span class="coluna-qtd">${itens.length}</span></h2>
        ${itens.length ? `<ol class="dia-lista">${itens.map(x => linhaDiaHTML(x)).join('')}</ol>`
          : `<p class="dia-vazio">${icone('check')} Nada pede ação hoje. Bom trabalho.</p>`}
      </section>

      <section class="dia-bloco" data-ajuda="mdSemana">
        <h2>As ${MAX_SEMANA} da semana <span class="coluna-qtd">${daSemana.length}</span></h2>
        ${daSemana.length ? `<ul class="dia-semana">${daSemana.map(({ t }) => `<li><button class="botao-link" data-acao="md-abrir" data-id="${t.id}">${esc(t.oQueFazer)}</button></li>`).join('')}</ul>`
          : '<p class="sub">Escolha até 3 tarefas para focar nesta semana. O resumo cobra essas e as urgentes.</p>'}
        ${podeEditar() && todas.length ? `<button class="botao" data-acao="md-escolher-semana">${icone('bandeira')} ${daSemana.length ? 'Trocar' : 'Escolher'} as ${MAX_SEMANA} da semana</button>` : ''}
      </section>

      ${ehGestor ? `
      <section class="dia-bloco dia-gestor" data-ajuda="mdAjuda">
        <h2>Equipe: precisam de ajuda <span class="coluna-qtd">${ajuda.length}</span></h2>
        <p class="sub">Tarefas de colegas sem resposta há ${DIAS_AJUDA} dias úteis ou mais, depois de atrasar, parar ou esperar terceiros. É para ajudar, não para cobrar.</p>
        ${ajuda.length ? `<ol class="dia-lista">${ajuda.map(x => linhaDiaHTML(x, true)).join('')}</ol>` : `<p class="dia-vazio">${icone('check')} Ninguém precisa de ajuda agora.</p>`}
        ${urgEquipe.length ? `<h3>Urgentes da equipe</h3><ul class="dia-semana">${urgEquipe.map(({ t }) => `<li><button class="botao-link" data-acao="md-abrir" data-id="${t.id}">${esc(t.oQueFazer)}</button> · ${esc(t.quem)}</li>`).join('')}</ul>` : ''}
      </section>` : (gestorDoSetor() ? '' : `<p class="sub dia-dica">${icone('info')} Ninguém está definido como Gestor do setor. Clique no seu nome, no topo, para escolher.</p>`)}
    </section>`;
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------
// Ações de um toque
// ---------------------------------------------------------------------
function depoisDeAgir(msg) {
  salvar();
  renderMeuDia();
  if (msg) aviso(msg);
}

function formDia(id, html) {
  $$('.dia-form').forEach(f => { f.innerHTML = ''; });
  const f = $('#md-form-' + id);
  if (f) { f.innerHTML = html; const i = $('input', f); if (i) i.focus(); }
}

function escolherSemana() {
  const nome = quemSou();
  const sem = semanaAtual();
  const lista = minhas(nome).filter(x => !estaBloqueada(x.t)).sort(ordenarTarefas);
  abrirModal(`As ${MAX_SEMANA} da semana`,
    `<p>Marque até ${MAX_SEMANA} tarefas para focar nesta semana.</p>
     <ul class="lista-semana">${lista.map(({ t }) => `
       <li><label><input type="checkbox" class="md-check" value="${t.id}" ${t.semana === sem ? 'checked' : ''}> ${esc(t.oQueFazer)}</label></li>`).join('')}</ul>`,
    '<button class="botao" data-acao="md-salvar-semana">Salvar</button>');
}

document.addEventListener('change', ev => {
  if (!ev.target.classList.contains('md-check')) return;
  const marcadas = $$('.md-check:checked');
  if (marcadas.length > MAX_SEMANA) { ev.target.checked = false; aviso(`No máximo ${MAX_SEMANA}. Desmarque uma para trocar.`); }
});

document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled || !b.dataset.acao.startsWith('md-')) return;
  const acao = b.dataset.acao;
  if (acao === 'md-abrir') { abrirTarefa(b.dataset.id); return; }
  if (acao === 'md-ver-todas') { filtrosTarefa.quem = quemSou(); gravarFiltroQuem(filtrosTarefa.quem); return; }
  if (acao === 'md-escolher-semana') { escolherSemana(); return; }
  if (acao === 'md-salvar-semana') {
    const sem = semanaAtual();
    const ids = new Set($$('.md-check:checked').map(c => c.value));
    minhas(quemSou()).forEach(({ t }) => {
      const antes = t.semana === sem, agora = ids.has(t.id);
      if (antes === agora) return;
      t.semana = agora ? sem : '';
      registrarTarefa(t, agora ? 'Escolhida como uma das 3 da semana' : 'Saiu das 3 da semana');
    });
    fecharModal();
    depoisDeAgir('As tarefas da semana foram salvas.');
    return;
  }
  if (!podeEditar()) return;
  const a = acharTarefa(b.dataset.id);
  if (!a) return;
  const t = a.t;
  switch (acao) {
    case 'md-andou':
      formDia(t.id, `<label class="campo"><span class="rotulo">O que andou? (opcional)</span>
        <span class="anotar-linha"><input id="md-texto-${t.id}" type="text" maxlength="300" placeholder="Ex.: desenho enviado para aprovação">
        <button class="botao" data-acao="md-andou-ok" data-id="${t.id}">Registrar</button></span></label>`);
      break;
    case 'md-andou-ok': {
      const texto = ($('#md-texto-' + t.id).value || '').trim();
      t.historico.unshift({ quem: quemSou(), quando: new Date().toISOString(), oQue: texto || 'Andou (registrado no Meu dia)', nota: true });
      tocar(t);
      depoisDeAgir('Registrado no histórico, com data e hora.');
      break;
    }
    case 'md-cobrei':
      tocar(t);
      registrarTarefa(t, `Cobrou ${t.aguardando || 'o terceiro'}`);
      depoisDeAgir('Cobrança registrada. Volta para a lista daqui a 7 dias se não andar.');
      break;
    case 'md-copiar': {
      const txt = textoCobranca(t);
      try { await navigator.clipboard.writeText(txt); aviso('Texto copiado. Cole no WhatsApp ou no e-mail.'); }
      catch (e) { formDia(t.id, `<label class="campo"><span class="rotulo">Copie o texto</span><textarea rows="3" readonly>${esc(txt)}</textarea></label>`); }
      break;
    }
    case 'md-prazo':
      formDia(t.id, `<label class="campo"><span class="rotulo">Novo prazo</span>
        <span class="anotar-linha"><input id="md-data-${t.id}" type="date" value="${somarDias(hojeISO(), PRAZO_PADRAO)}">
        <button class="botao" data-acao="md-prazo-ok" data-id="${t.id}">Salvar prazo</button></span></label>`);
      break;
    case 'md-prazo-ok': {
      const v = $('#md-data-' + t.id).value;
      if (!v) return;
      t.prazo = v;
      tocar(t);
      registrarTarefa(t, `Novo prazo: ${fmtData(v)} (Meu dia)`);
      depoisDeAgir(`Prazo: ${fmtData(v)}.`);
      break;
    }
    case 'md-feito':
      mudarStatus(a, 'Feito');
      depoisDeAgir('Feito. Uma a menos.');
      break;
    case 'md-cancelar':
      formDia(t.id, `<label class="campo"><span class="rotulo">Por que cancelar? (fica no histórico)</span>
        <span class="anotar-linha"><input id="md-motivo-${t.id}" type="text" maxlength="200" placeholder="Ex.: o cliente desistiu do pedido">
        <button class="botao botao-perigo" data-acao="md-cancelar-ok" data-id="${t.id}">Cancelar a tarefa</button></span></label>`);
      break;
    case 'md-cancelar-ok': {
      const motivo = $('#md-motivo-' + t.id).value.trim();
      if (!motivo) { $('#md-motivo-' + t.id).focus(); aviso('Escreva o motivo: ajuda quem olhar depois.'); return; }
      cancelarTarefa(a, motivo);
      depoisDeAgir('Tarefa cancelada, com o motivo no histórico.');
      break;
    }
  }
});

document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter' || !ev.target.id) return;
  const m = ev.target.id.match(/^md-(texto|data|motivo)-(.+)$/);
  if (!m) return;
  ev.preventDefault();
  const acao = { texto: 'md-andou-ok', data: 'md-prazo-ok', motivo: 'md-cancelar-ok' }[m[1]];
  const bt = $(`[data-acao="${acao}"][data-id="${m[2]}"]`);
  if (bt) bt.click();
});
