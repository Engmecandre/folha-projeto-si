// temas.js — Priorização automática pelos temas de qualidade (nota Segurança × Impacto × Frequência),
// tela "Prioridades" (temas e ciclos de até 90 dias) e busca de tarefas parecidas já concluídas.
// Carregado depois de tarefas.js e antes de app.js.
'use strict';

const NIVEIS_SIF = [['', '—'], ['1', 'Baixo (1)'], ['2', 'Médio (2)'], ['3', 'Alto (3)']];
// Ordem das cores no Kanban: vermelho no topo. Pedido especial (azul) vem logo depois do laranja.
const ORDEM_COR = { vermelha: 0, laranja: 1, azul: 2, amarela: 3, '': 4 };
const NOME_COR = { vermelha: 'Vermelho', laranja: 'Laranja', azul: 'Pedido especial', amarela: 'Amarelo', '': 'Sem cor' };
// Peso de comparação quando a cor foi dada à mão (desempate com a nota dos temas)
const NOTA_DA_COR = { vermelha: 18, laranja: 9, azul: 0, amarela: 4, '': 0 };
const AUTO = 'auto';

// ---------------------------------------------------------------------
// Nota e cor
// ---------------------------------------------------------------------
function notaTema(tm) {
  if (!tm || !tm.s || !tm.i || !tm.f) return null;
  return Number(tm.s) * Number(tm.i) * Number(tm.f);
}
// Faixas aprovadas pelo André (16/12/2026). Segurança alta é sempre vermelho: caso raro, mas grave, não perde prioridade.
function corDaNota(n, s) {
  if (n === null) return '';
  if (Number(s) === 3 || n >= 18) return 'vermelha';
  if (n >= 9) return 'laranja';
  if (n >= 4) return 'amarela';
  return '';
}
function corTema(tm) { return tm && tm.ativo !== false ? corDaNota(notaTema(tm), tm.s) : ''; }
function temaPorId(id) { return id ? (estado.temas || []).find(x => x.id === id) || null : null; }
function temasAtivos() { return (estado.temas || []).filter(x => x.ativo !== false); }
function temasOrdenados(lista) {
  return lista.slice().sort((a, b) => (ORDEM_COR[corTema(a)] - ORDEM_COR[corTema(b)]) || ((notaTema(b) ?? -1) - (notaTema(a) ?? -1)) || a.nome.localeCompare(b.nome, 'pt-BR'));
}
// Tema da tarefa: o dela ou, se não tiver, o do projeto
function temaDaTarefa(t, p) { return temaPorId(t.tema) || (p ? temaPorId(p.tema) : null); }
function ehPedidoEspecial(t, p) { return t.categoria === 'Pedido especial' || (p && p.tipo === 'Pedido especial'); }

// Prioridade que vale para a tarefa: { cor, nota, origem, tema }
// 1º cor dada à mão · 2º pedido especial (azul) · 3º cor do tema · senão sem cor
function prioridadeDe(t, p) {
  const tm = temaDaTarefa(t, p);
  const nota = tm ? notaTema(tm) : null;
  if (t.prioridade === 'nenhuma') return { cor: '', nota: 0, origem: 'manual', tema: tm };
  if (t.prioridade && ORDEM_COR[t.prioridade] !== undefined) return { cor: t.prioridade, nota: nota ?? NOTA_DA_COR[t.prioridade], origem: 'manual', tema: tm };
  if (ehPedidoEspecial(t, p)) return { cor: 'azul', nota: nota ?? 0, origem: 'pedido', tema: tm };
  if (tm) return { cor: corTema(tm), nota: nota ?? 0, origem: 'tema', tema: tm };
  return { cor: '', nota: 0, origem: '', tema: null };
}
function textoPrioridade(pr) {
  const nome = NOME_COR[pr.cor];
  if (pr.origem === 'manual') return `${nome}, escolhida à mão`;
  if (pr.origem === 'pedido') return 'Azul: pedido especial';
  if (pr.origem === 'tema') return `${nome}, herdada do tema ${pr.tema.nome}${notaTema(pr.tema) !== null ? ` (nota ${notaTema(pr.tema)})` : ' (sem nota)'}`;
  return 'Sem cor (tarefa sem tema)';
}

// ---------------------------------------------------------------------
// Texto: normalizar, palavras e semelhança
// ---------------------------------------------------------------------
const PALAVRAS_VAZIAS = new Set(('a o e de da do das dos em no na nos nas um uma uns umas para pra por com sem que se ao aos as os ou mais menos ' +
  'como sobre entre ate apos antes depois ja nao sim muito pouco cada todo toda todos todas este esta isso isto ser ter fazer feito ' +
  'novo nova novos novas melhor pelo pela pelos pelas seu sua seus suas onde quando qual quais tambem ainda pedido especial').split(' '));

function semAcento(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
// Raízes das palavras importantes (até 6 letras: "vedação" e "vedar" ficam parecidas)
function raizes(s) {
  return semAcento(s).split(/[^a-z0-9.]+/).map(w => w.replace(/^\.+|\.+$/g, ''))
    .filter(w => w.length >= 3 && !PALAVRAS_VAZIAS.has(w)).map(w => /^[0-9.]+$/.test(w) ? w : w.slice(0, 6));
}

// Liga a tarefa a um tema pelas palavras-chave do tema. Devolve o tema ou null.
function sugerirTema(texto) {
  const alvo = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  let melhor = null, melhorN = 0;
  for (const tm of temasAtivos()) {
    const chaves = String(tm.palavras || '').split(',').map(x => semAcento(x).replace(/[^a-z0-9]+/g, ' ').trim()).filter(Boolean);
    let n = 0;
    for (const c of chaves) if (alvo.includes(' ' + c)) n += c.includes(' ') ? 2 : 1;
    const cor = ORDEM_COR[corTema(tm)];
    if (n > melhorN || (n && n === melhorN && cor < ORDEM_COR[corTema(melhor)])) { melhor = tm; melhorN = n; }
  }
  return melhor;
}

// Tarefas concluídas parecidas com um texto (para pedidos especiais e tarefas repetidas)
function parecidasConcluidas(texto, opcoes = {}) {
  const r = raizes(texto);
  if (r.length < 1) return [];
  const feitas = tarefasAtivas().filter(x => x.t.status === 'Feito' && x.t.id !== opcoes.excluir);
  if (!feitas.length) return [];
  // Palavras raras pesam mais que palavras comuns
  const freq = new Map();
  const conj = feitas.map(x => new Set(raizes(x.t.oQueFazer + ' ' + (x.t.obs || '').slice(0, 300))));
  conj.forEach(c => c.forEach(w => freq.set(w, (freq.get(w) || 0) + 1)));
  const minhas = new Set(r);
  const res = [];
  feitas.forEach((x, i) => {
    let pont = 0, comuns = 0, palavra = false;
    minhas.forEach(w => { if (conj[i].has(w)) { comuns++; if (!/^[0-9.]+$/.test(w)) palavra = true; pont += Math.log(1 + feitas.length / freq.get(w)); } });
    if (!comuns) return;
    if (opcoes.categoria && x.t.categoria === opcoes.categoria) pont *= 1.3;
    // Duas palavras em comum, ou uma palavra rara (que aparece em poucas tarefas feitas)
    if (comuns >= 2 || (palavra && pont >= 2.3)) res.push({ ...x, pont, comuns });
  });
  // Só as que chegam perto da mais parecida (corta as que têm uma palavra em comum por acaso)
  res.sort((a, b) => b.pont - a.pont);
  return res.filter(x => x.pont >= res[0].pont * 0.55).slice(0, opcoes.max || 5);
}

function parecidasHTML(lista, titulo) {
  if (!lista.length) return '';
  return `
    <aside class="parecidas" aria-label="${esc(titulo)}" data-ajuda="tParecidas">
      <h3>${icone('busca')} ${esc(titulo)}</h3>
      <ul>
        ${lista.map(({ t, p }) => `
          <li>
            <a href="#/tarefa/${t.id}" target="_blank" rel="noopener">${esc(t.oQueFazer)} ${icone('seta')}</a>
            <span class="parecida-info">${esc(t.quem || 'Sem responsável')} · feita em ${t.feitaEm ? fmtData(t.feitaEm.slice(0, 10)) : '—'}${p ? ' · ' + esc(p.numero) : ''}${t.categoria ? ' · ' + esc(t.categoria) : ''}</span>
            ${t.obs ? `<span class="parecida-obs">${esc(t.obs.length > 160 ? t.obs.slice(0, 157) + '...' : t.obs)}</span>` : ''}
          </li>`).join('')}
      </ul>
      <p class="parecida-dica">O link abre a tarefa concluída numa nova guia.</p>
    </aside>`;
}

// ---------------------------------------------------------------------
// Tela "Prioridades": temas, notas e ciclos
// ---------------------------------------------------------------------
function contagemPorTema() {
  const c = {};
  tarefasAtivas().forEach(({ t, p }) => {
    const tm = temaDaTarefa(t, p);
    if (!tm) return;
    const x = c[tm.id] || (c[tm.id] = { abertas: 0, feitas: 0 });
    if (t.status === 'Feito') x.feitas++; else x.abertas++;
  });
  return c;
}

function seloCor(cor, texto) {
  return `<span class="selo selo-pri pri-${cor || 'nenhuma'}">${esc(texto ?? NOME_COR[cor])}</span>`;
}

function renderTemas() {
  projetoAberto = null;
  document.body.dataset.tela = 'temas';
  const ed = podeEditar();
  const dis = ed ? '' : 'disabled';
  const cont = contagemPorTema();
  const ciclo = estado.cicloAtual || CICLO_1;
  const lista = temasOrdenados(estado.temas || []);
  const linha = (tm) => {
    const n = notaTema(tm), cor = corTema(tm), c = cont[tm.id] || { abertas: 0, feitas: 0 };
    const total = c.abertas + c.feitas;
    const sel = (campo) => `<select data-tema="${tm.id}" data-campo-tema="${campo}" aria-label="${campo === 's' ? 'Segurança' : campo === 'i' ? 'Impacto' : 'Frequência'} de ${esc(tm.nome)}" ${dis}>
        ${NIVEIS_SIF.map(([v, txt]) => `<option value="${v}" ${String(tm[campo] ?? '') === v ? 'selected' : ''}>${txt}</option>`).join('')}</select>`;
    return `
      <tr class="${tm.ativo === false ? 'tema-encerrado' : ''}">
        <td class="tema-nome">
          <input type="text" value="${esc(tm.nome)}" data-tema="${tm.id}" data-campo-tema="nome" aria-label="Nome do tema" ${dis}>
          <span class="tema-area">${esc(tm.area || '')}</span>
        </td>
        <td>${sel('s')}</td><td>${sel('i')}</td><td>${sel('f')}</td>
        <td class="tema-nota">${n === null ? '—' : n}</td>
        <td>${tm.ativo === false ? seloCor('', 'Encerrado') : seloCor(cor)}</td>
        <td class="tema-tarefas">
          <a href="#/tarefas" data-acao="tema-ver-tarefas" data-tema="${tm.id}">${c.abertas} ${c.abertas === 1 ? 'aberta' : 'abertas'}</a>
          <span>${c.feitas} feita${c.feitas === 1 ? '' : 's'}${total ? ` · ${Math.round(100 * c.feitas / total)}%` : ''}</span>
        </td>
        <td><input type="text" value="${esc(tm.palavras || '')}" data-tema="${tm.id}" data-campo-tema="palavras" aria-label="Palavras-chave de ${esc(tm.nome)}" placeholder="Ex.: claraboia, calha" ${dis}></td>
        <td><label class="campo-check"><input type="checkbox" data-tema="${tm.id}" data-campo-tema="ativo" ${tm.ativo !== false ? 'checked' : ''} ${dis}><span>Ativo</span></label></td>
      </tr>`;
  };
  const ciclos = (estado.ciclos || []).slice().reverse();
  $('#conteudo').innerHTML = `
    <section class="temas">
      <div class="barra-titulo">
        <div>
          <h1>Temas e prioridades</h1>
          <p class="sub">${esc(ciclo.nome)} · priorização de ${fmtData(ciclo.data)}. Nota = Segurança × Impacto × Frequência (1 a 27).
            Cada tarefa ligada a um tema herda a cor do tema. Mudou a nota aqui, o Kanban se reorganiza sozinho.</p>
        </div>
        ${ed ? `<div class="botoes-mural">
          <button class="botao-sec" data-acao="tema-novo" data-ajuda="temaNovo">${icone('mais')} Novo tema</button>
          <button class="botao" data-acao="ciclo-novo" data-ajuda="cicloNovo">${icone('calendario')} Começar novo ciclo</button>
        </div>` : ''}
      </div>
      <div class="legenda-cores" data-ajuda="legendaCores">
        ${seloCor('vermelha', 'Vermelho: 18 a 27 ou Segurança alta')}
        ${seloCor('laranja', 'Laranja: 9 a 12')}
        ${seloCor('amarela', 'Amarelo: 4 a 8')}
        ${seloCor('', 'Sem cor: 1 a 3 ou sem nota')}
        ${seloCor('azul', 'Azul: pedido especial')}
      </div>
      <div class="tabela-rolagem">
        <table class="tabela-temas">
          <thead><tr>
            <th data-ajuda="temaNome">Tema</th><th data-ajuda="temaS">Segurança</th><th data-ajuda="temaI">Impacto</th><th data-ajuda="temaF">Frequência</th>
            <th data-ajuda="temaNota">Nota</th><th data-ajuda="legendaCores">Cor</th><th data-ajuda="temaTarefas">Tarefas</th><th data-ajuda="temaPalavras">Palavras-chave</th><th data-ajuda="temaAtivo">Situação</th>
          </tr></thead>
          <tbody>${lista.map(linha).join('')}</tbody>
        </table>
      </div>
      ${ciclos.length ? `
      <section class="ciclos" data-ajuda="ciclosHist">
        <h2>Ciclos anteriores</h2>
        ${ciclos.map(c => {
          const top = c.temas.map(x => ({ ...x, n: notaTema(x) })).filter(x => x.n !== null).sort((a, b) => b.n - a.n).slice(0, 8);
          return `<p><strong>${esc(c.nome)} · ${fmtData(c.data)}:</strong> ${top.map(x => `${esc(x.nome)} (${x.n})`).join(' · ') || 'sem notas'}</p>`;
        }).join('')}
      </section>` : ''}
    </section>`;
}

function mudarCampoTema(el, final) {
  if (!podeEditar()) return;
  const tm = temaPorId(el.dataset.tema);
  if (!tm) return;
  const campo = el.dataset.campoTema;
  const antes = notaTema(tm);
  if (campo === 'ativo') tm.ativo = el.checked;
  else if (['s', 'i', 'f'].includes(campo)) tm[campo] = el.value ? Number(el.value) : null;
  else tm[campo] = el.value;
  if (!final) { salvar(); return; }
  if (['s', 'i', 'f'].includes(campo)) {
    const depois = notaTema(tm);
    tm.historico = tm.historico || [];
    tm.historico.unshift({ quem: quemSou(), quando: new Date().toISOString(), oQue: `Nota ${antes ?? '—'} → ${depois ?? '—'}` });
    aviso(`${tm.nome}: nota ${depois ?? '—'} · ${NOME_COR[corTema(tm)]}. As tarefas do tema já mudaram de lugar no Kanban.`);
  } else if (campo === 'ativo') {
    aviso(tm.ativo ? `Tema ${tm.nome} reativado.` : `Tema ${tm.nome} encerrado: as tarefas dele ficam sem cor.`);
  }
  salvar();
  renderTemas();
}

function novoTema() {
  const id = 'tema-' + Date.now().toString(36);
  estado.temas.push({ id, nome: 'Tema novo', area: '', s: null, i: null, f: null, palavras: '', descricao: '', ativo: true, historico: [] });
  salvar();
  renderTemas();
  const el = document.querySelector(`[data-tema="${id}"][data-campo-tema="nome"]`);
  if (el) { el.focus(); el.select(); }
}

function abrirNovoCiclo() {
  const n = (estado.ciclos || []).length + 1;
  abrirModal('Começar novo ciclo de priorização', `
    <p>Use na reunião de priorização (ciclos de até 90 dias). As notas atuais ficam guardadas no histórico para comparar depois. Em seguida, mude Segurança, Impacto e Frequência de cada tema.</p>
    <label class="campo"><span class="rotulo">Nome do ciclo</span><input id="ciclo-nome" type="text" value="Ciclo ${n + 1}"></label>
    <label class="campo"><span class="rotulo">Data da reunião</span><input id="ciclo-data" type="date" value="${hojeISO()}"></label>`,
    '<button class="botao" data-acao="ciclo-confirmar">Começar ciclo</button>', '#ciclo-nome');
}

function confirmarNovoCiclo() {
  const nome = $('#ciclo-nome').value.trim() || 'Novo ciclo';
  const data = $('#ciclo-data').value || hojeISO();
  estado.ciclos = estado.ciclos || [];
  estado.ciclos.push(fotoDoCiclo(estado.cicloAtual || CICLO_1, estado.temas));
  estado.cicloAtual = { id: 'ciclo-' + Date.now().toString(36), nome, data };
  salvar();
  fecharModal();
  renderTemas();
  aviso(`${nome} começou. As notas anteriores estão em "Ciclos anteriores".`);
}

// ---------------------------------------------------------------------
// Eventos da tela de temas
// ---------------------------------------------------------------------
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.dataset && el.dataset.campoTema) mudarCampoTema(el, true);
});
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.dataset && el.dataset.campoTema && (el.dataset.campoTema === 'nome' || el.dataset.campoTema === 'palavras')) mudarCampoTema(el, false);
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  switch (b.dataset.acao) {
    case 'tema-novo': if (podeEditar()) novoTema(); break;
    case 'ciclo-novo': if (podeEditar()) abrirNovoCiclo(); break;
    case 'ciclo-confirmar': if (podeEditar()) confirmarNovoCiclo(); break;
    case 'tema-ver-tarefas':
      ev.preventDefault();
      limparFiltrosTarefa();
      filtrosTarefa.tema = b.dataset.tema;
      location.hash = '#/tarefas';
      break;
  }
});
