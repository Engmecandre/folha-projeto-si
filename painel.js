// painel.js — Painel do setor: o que a Engenharia entregou e onde está o trabalho.
// Tudo é calculado a partir do próprio uso (tarefas, temas, projetos e caixa de entrada).
// Só as reclamações e as NC do checklist são digitadas, 1 vez por mês (vêm do Power BI).
// Carregado depois de gtd.js e antes de app.js.
'use strict';

let mesPainel = null;   // 'AAAA-MM' escolhido na tela (padrão: mês atual)
const CORES_PAINEL = ['vermelha', 'laranja', 'azul', 'amarela', ''];

function diasUteisEntre(isoA, isoB) {
  const a = dataDeISO(isoA), b = dataDeISO(isoB);
  let n = 0;
  while (a < b) { a.setDate(a.getDate() + 1); if (diaUtil(a)) n++; }
  return n;
}
function mesesAte(m, qtd) {
  const [a, mm] = m.split('-').map(Number);
  const r = [];
  for (let i = qtd - 1; i >= 0; i--) { const d = new Date(a, mm - 1 - i, 1); r.push(isoDe(d).slice(0, 7)); }
  return r;
}

// Números do mês m
function calcularPainel(m) {
  const ativas = tarefasAtivas();
  const feitasMes = ativas.filter(x => x.t.status === 'Feito' && mesDe(x.t) === m);
  const abertas = ativas.filter(x => x.t.status !== 'Feito' && !estaBloqueada(x.t));
  const pedidos = feitasMes.filter(x => ehPedidoEspecial(x.t, x.p));
  const pedidosNoPrazo = pedidos.filter(x => x.t.criadaEm && x.t.feitaEm && diasUteisEntre(x.t.criadaEm.slice(0, 10), x.t.feitaEm.slice(0, 10)) <= 3);
  const projEntregues = estado.projetos.filter(p => p.gates[3] && p.gates[3].status === 'Aprovado' && String(p.gates[3].data || '').slice(0, 7) === m);
  const g1Mes = estado.projetos.filter(p => ['Melhoria', 'Modelo novo'].includes(p.tipo) && p.gates[0] && p.gates[0].status === 'Aprovado' && String(p.gates[0].data || '').slice(0, 7) === m);
  const ideiasMes = (estado.algumDia || []).filter(x => String(x.criadaEm || '').slice(0, 7) === m);
  // Tarefas feitas x Priorização: em que cor foi o esforço do mês
  const porCor = Object.fromEntries(CORES_PAINEL.map(c => [c, 0]));
  feitasMes.forEach(x => { porCor[prioridadeDe(x.t, x.p).cor]++; });
  // Carga por pessoa (tarefas abertas liberadas)
  const carga = {};
  abertas.forEach(x => nomesDe(x.t.quem).forEach(n => {
    const c = carga[n] || (carga[n] = { pessoa: n, andamento: 0, aFazer: 0, aguardando: 0, total: 0 });
    if (x.t.status === 'Em andamento') c.andamento++; else if (x.t.status === 'Aguardando terceiros') c.aguardando++; else c.aFazer++;
    c.total++;
  }));
  // Pareto por tema: feitas desde o início do ciclo atual e abertas agora
  const inicioCiclo = (estado.cicloAtual && estado.cicloAtual.data) || '0000';
  const temas = temasOrdenados(temasAtivos()).map(tm => {
    const doTema = ativas.filter(x => temaDaTarefa(x.t, x.p) === tm);
    return {
      tm, nota: notaTema(tm), cor: corTema(tm),
      feitas: doTema.filter(x => x.t.status === 'Feito' && (x.t.feitaEm || '').slice(0, 10) >= inicioCiclo).length,
      abertas: doTema.filter(x => x.t.status !== 'Feito').length
    };
  }).filter(x => x.feitas || x.abertas);
  return {
    feitasMes, abertas, pedidos, pedidosNoPrazo, projEntregues, g1Mes, ideiasMes, porCor, temas,
    carga: Object.values(carga).sort((a, b) => b.total - a.total),
    emAndamento: abertas.filter(x => x.t.status === 'Em andamento').length,
    aguardando: abertas.filter(x => x.t.status === 'Aguardando terceiros').length,
    atrasadas: abertas.filter(x => estaAtrasada(x.t)).length,
    paradas: abertas.filter(x => estaParada(x.t)).length,
    semPrazo: abertas.filter(x => vazio(x.t.prazo)).length,
    entrada: (estado.entrada || []).length
  };
}

function bloco(titulo, corpo, ajuda, classe = '') {
  return `<section class="painel-bloco ${classe}" ${ajuda ? `data-ajuda="${ajuda}"` : ''}><h2>${titulo}</h2>${corpo}</section>`;
}
function numeroGrande(valor, rotulo, detalhe = '', alerta = false) {
  return `<div class="numero-grande ${alerta ? 'numero-alerta' : ''}"><span class="ng-valor">${valor}</span><span class="ng-rotulo">${rotulo}</span>${detalhe ? `<span class="ng-detalhe">${detalhe}</span>` : ''}</div>`;
}
// Barra horizontal simples: [{ rotulo, valor, classe, dica }]
function barrasH(itens, max, unidade = '') {
  const m = Math.max(max || 0, ...itens.map(i => i.valor), 1);
  return `<ul class="barras-h">${itens.map(i => `
    <li title="${esc(i.dica || `${i.rotulo}: ${i.valor}${unidade}`)}">
      <span class="bh-rotulo">${i.rotuloHTML || esc(i.rotulo)}</span>
      <span class="bh-trilho"><span class="bh-barra ${i.classe || ''}" style="width:${(100 * i.valor / m).toFixed(1)}%"></span></span>
      <span class="bh-valor">${i.valorTexto ?? i.valor}</span>
    </li>`).join('')}</ul>`;
}

function renderPainel() {
  projetoAberto = null;
  document.body.dataset.tela = 'painel';
  const hoje = hojeISO().slice(0, 7);
  if (!mesPainel) mesPainel = hoje;
  const m = mesPainel;
  const d = calcularPainel(m);
  const ed = podeEditar();
  const totalMes = d.feitasMes.length;
  const prioritarias = d.porCor.vermelha + d.porCor.laranja;
  const pctPrior = totalMes ? Math.round(100 * prioritarias / totalMes) : 0;
  const ind = (estado.indicadores || {})[m] || {};
  const mesesOpc = mesesAte(hoje, 12).reverse();

  // Entregas dos últimos 6 meses
  const seis = mesesAte(m, 6);
  const entregas = seis.map(mm => ({ mm, n: tarefasAtivas().filter(x => x.t.status === 'Feito' && mesDe(x.t) === mm).length }));
  const maxEnt = Math.max(1, ...entregas.map(e => e.n));

  $('#conteudo').innerHTML = `
    <section class="painel-setor">
      <div class="barra-titulo">
        <div>
          <h1>Painel da Engenharia</h1>
          <p class="sub">Calculado sozinho a partir do Kanban, dos temas e dos projetos. Ninguém preenche nada a mais.
            Os primeiros 90 dias são linha de base, sem metas.</p>
        </div>
        <div class="botoes-mural">
          <label class="filtro"><span>Mês</span>
            <select id="painel-mes">${mesesOpc.map(x => `<option value="${x}" ${x === m ? 'selected' : ''}>${nomeMes(x)}</option>`).join('')}</select></label>
          <button class="botao-sec" data-acao="painel-tela-cheia" data-ajuda="painelTelaCheia">${icone('olho')} Tela cheia</button>
        </div>
      </div>

      <div class="painel-numeros" data-ajuda="painelNumeros">
        ${numeroGrande(totalMes, `tarefas entregues em ${nomeMes(m)}`)}
        ${numeroGrande(d.projEntregues.length, 'projetos entregues (G4)')}
        ${numeroGrande(d.pedidos.length, 'pedidos especiais concluídos', d.pedidos.length ? `${Math.round(100 * d.pedidosNoPrazo.length / d.pedidos.length)}% em até 3 dias úteis` : '')}
        ${numeroGrande(d.ideiasMes.length + d.g1Mes.length, 'inovações', `${d.ideiasMes.length} ideias registradas · ${d.g1Mes.length} projetos passaram o G1`)}
        ${numeroGrande(d.emAndamento, 'em andamento agora', `${d.aguardando} aguardando terceiros`)}
        ${numeroGrande(d.atrasadas, 'atrasadas agora', `${d.paradas} paradas · ${d.semPrazo} sem prazo`, d.atrasadas > 0)}
      </div>

      <div class="painel-grade">
        ${blocoFluxoHTML(m)}
        ${blocoAmostragemHTML()}
        ${bloco('Tarefas feitas x Priorização', `
          <p class="painel-frase"><strong>${pctPrior}%</strong> das tarefas entregues em ${nomeMes(m)} foram de temas vermelhos ou laranjas.</p>
          ${totalMes ? `<div class="barra-empilhada" role="img" aria-label="Tarefas entregues por cor: ${CORES_PAINEL.map(c => `${NOME_COR[c]} ${d.porCor[c]}`).join(', ')}">
            ${CORES_PAINEL.filter(c => d.porCor[c]).map(c => `<span class="be-seg seg-${c || 'nenhuma'}" style="flex:${d.porCor[c]}" title="${NOME_COR[c]}: ${d.porCor[c]}"></span>`).join('')}
          </div>
          <ul class="legenda-painel">${CORES_PAINEL.map(c => `<li><span class="lp-cor seg-${c || 'nenhuma'}"></span>${NOME_COR[c]}: <strong>${d.porCor[c]}</strong></li>`).join('')}</ul>`
          : '<p class="painel-vazio">Nenhuma tarefa entregue neste mês.</p>'}`, 'painelPriorizacao', 'largo')}

        ${bloco('Pareto dos temas no ciclo', `
          <p class="painel-frase">Tarefas feitas desde ${fmtData((estado.cicloAtual || CICLO_1).data)}, com a nota de cada tema.</p>
          ${d.temas.length ? barrasH(d.temas.map(x => ({
            rotulo: x.tm.nome,
            rotuloHTML: `${seloCor(x.cor, x.nota === null ? '—' : String(x.nota))} ${esc(x.tm.nome)}`,
            valor: x.feitas, classe: 'seg-' + (x.cor || 'nenhuma'),
            valorTexto: `${x.feitas} feita${x.feitas === 1 ? '' : 's'} · ${x.abertas} aberta${x.abertas === 1 ? '' : 's'}`,
            dica: `${x.tm.nome} (nota ${x.nota ?? '—'}): ${x.feitas} feitas no ciclo, ${x.abertas} abertas`
          }))) : '<p class="painel-vazio">Nenhuma tarefa ligada a temas.</p>'}`, 'painelPareto')}

        ${bloco('Carga por pessoa agora', `
          <p class="painel-frase">Tarefas abertas que já podem ser feitas. Mais de 3 em andamento ao mesmo tempo é sinal de gargalo.</p>
          ${d.carga.length ? barrasH(d.carga.map(c => ({
            rotulo: c.pessoa, valor: c.total, classe: c.andamento > 3 ? 'seg-vermelha' : 'seg-azul-escuro',
            valorTexto: `${c.total} · ${c.andamento} em andamento${c.andamento > 3 ? ' ⚠' : ''}`,
            dica: `${c.pessoa}: ${c.aFazer} a fazer, ${c.andamento} em andamento, ${c.aguardando} aguardando terceiros`
          }))) : '<p class="painel-vazio">Nenhuma tarefa aberta.</p>'}`, 'painelCarga')}

        ${bloco('Entregas por mês', `
          <div class="colunas-mes" role="img" aria-label="Tarefas entregues por mês: ${entregas.map(e => `${nomeMes(e.mm)} ${e.n}`).join(', ')}">
            ${entregas.map(e => `<div class="cm-item ${e.mm === m ? 'cm-atual' : ''}" title="${nomeMes(e.mm)}: ${e.n} tarefas entregues">
              <span class="cm-valor">${e.n}</span>
              <span class="cm-barra" style="height:${Math.round(100 * e.n / maxEnt)}%"></span>
              <span class="cm-mes">${nomeMes(e.mm)}</span></div>`).join('')}
          </div>`, 'painelEntregas')}

        ${bloco('Resultado: reclamações e checklist', `
          <p class="painel-frase">Números do Power BI, digitados 1 vez por mês. Meta da política: reclamação zero.</p>
          <div class="grade-ind">
            ${[['rec30', 'Reclamações por carro até 30 dias'], ['rec180', 'Reclamações por carro até 180 dias'], ['nc', 'NC no checklist final']].map(([k, r]) => `
              <label class="campo"><span class="rotulo">${r}</span>
                <input type="number" min="0" step="0.1" data-ind="${k}" value="${esc(ind[k] ?? '')}" ${ed ? '' : 'disabled'} placeholder="—"></label>`).join('')}
          </div>`, 'painelResultado')}
      </div>
    </section>`;
}

// ---------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'painel-mes') { mesPainel = el.value; renderPainel(); return; }
  if (el.dataset && el.dataset.ind && podeEditar()) {
    estado.indicadores = estado.indicadores || {};
    const m = mesPainel || hojeISO().slice(0, 7);
    const reg = estado.indicadores[m] || (estado.indicadores[m] = {});
    reg[el.dataset.ind] = el.value === '' ? null : Number(el.value);
    salvar();
    aviso(`Indicador de ${nomeMes(m)} salvo.`);
  }
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao="painel-tela-cheia"]');
  if (!b) return;
  const alvo = document.documentElement;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (alvo.requestFullscreen) alvo.requestFullscreen().catch(() => aviso('O navegador não deixou abrir em tela cheia. Use F11.'));
});
