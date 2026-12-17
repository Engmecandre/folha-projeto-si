// regras.js — Regras do método de desenvolvimento de produto SI:
// etapas, gates, FMEA (R = G × C), bloqueios de gate, alertas,
// próximo passo sugerido, respostas ao Comercial e prazo do Pedido especial.

const ETAPAS = ['Ideia', 'Conceito', 'Projeto', 'FMEA e protótipo', 'Industrialização', 'Acompanhamento'];

// Gate g (0..3) fica entre a etapa g+1 e a etapa g+2.
const GATES = [
  { sigla: 'G1', nome: 'Conceito', aprovadores: 'Direção e Comercial', pergunta: 'Vale a pena? É seguro? O visual está aprovado?' },
  { sigla: 'G2', nome: 'Projeto', aprovadores: 'Eng. de Produto e Processos', pergunta: 'Projeto detalhado? A fábrica consegue fazer?' },
  { sigla: 'G3', nome: 'Validação', aprovadores: 'Eng. de Produto e Qualidade', pergunta: 'FMEA feito e riscos altos testados em uso real e rodagem?' },
  { sigla: 'G4', nome: 'Liberação', aprovadores: 'Eng. de Produto, Processos, Produção e Comercial', pergunta: 'Documentos, treinamento e comunicação prontos?' }
];

// Blocos da folha que pertencem a cada etapa ('cab' = cabeçalho)
const BLOCOS_DA_ETAPA = {
  0: ['cab', 1],
  1: ['cab', 1, 2, 3],
  2: [5],
  3: [4, 6],
  4: [7, 2],
  5: [8]
};

const TIPOS = ['Modelo novo', 'Melhoria', 'Pedido especial'];
const ORIGENS = ['Direção', 'Comercial', 'Pós-Vendas', 'Pedido de cliente', 'Engenharia'];
const STATUS_ETAPA = ['Não iniciada', 'Em andamento', 'Concluída', 'Não se aplica'];
const EQUIPE = [
  ['estruturaEletrica', 'Estrutura e elétrica'],
  ['carroceriaComponentes', 'Carroceria e componentes'],
  ['mobiliario', 'Mobiliário'],
  ['visual', 'Visual'],
  ['processos', 'Processos']
];

// ---------- Utilidades de data e texto ----------
function vazio(v) { return v === null || v === undefined || String(v).trim() === ''; }
function doisDig(n) { return String(n).padStart(2, '0'); }
function isoDe(d) { return `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`; }
function hojeISO() { return isoDe(new Date()); }
function dataDeISO(iso) { const [a, m, d] = String(iso).split('-').map(Number); return new Date(a, m - 1, d); }
function fmtData(iso) {
  if (vazio(iso)) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
function fmtDataHora(iso) {
  if (vazio(iso)) return '';
  const d = new Date(iso);
  return `${doisDig(d.getDate())}/${doisDig(d.getMonth() + 1)}/${d.getFullYear()} ${doisDig(d.getHours())}:${doisDig(d.getMinutes())}`;
}
function novoId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

// ---------- Projeto em branco ----------
function projetoVazio() {
  return {
    id: novoId(), numero: '', nome: '', tipo: '', origem: '', sigiloso: false,
    inicio: hojeISO(), prazo: '', metaTexto: '', responsavel: '', modelos: '', tema: '',
    numeroSerie: '',   // número de série do veículo (prontuário), em pedido especial
    equipe: { estruturaEletrica: '', carroceriaComponentes: '', mobiliario: '', visual: '', processos: '' },
    etapaAtual: 0,
    etapas: ETAPAS.map((_, i) => ({ status: i === 0 ? 'Em andamento' : 'Não iniciada', data: '' })),
    gates: GATES.map(() => ({ status: 'Pendente', aprovadoPor: '', data: '', comentario: '' })),
    pedidoEspecial: { daParaFazer: '', qualRisco: '', quantasHoras: '' },
    b1_porque: '',
    b2_requisitos: [],
    b3_opcoes: [],
    b4_riscos: [],
    b5_plano: [],
    b6_prototipo: { identificadoNaLinha: false, tempoExtraPlanejado: false, testes: [] },
    b7_liberacao: Object.fromEntries(ITENS_B7.map(([k]) => [k, 'Pendente'])),
    b8_acompanhamento: { primeirosCarros: '', reclamacoes30: '', reclamacoes180: '', licoes: '', riscosAtualizados: false, guiaAtualizado: false, encerradoEm: '' },
    anexos: [],
    historico: [],
    exemplo: false
  };
}

// ---------- Gates ----------
function gateOk(p, g) { const s = p.gates[g].status; return s === 'Aprovado' || s === 'Não se aplica'; }
// Gate logo depois da etapa e (null se não houver)
function gateApos(e) { return e >= 1 && e <= 4 ? e - 1 : null; }
// Etapa que vem antes do gate g
function etapaAntesDoGate(g) { return g + 1; }
function aprovadoresGate(p, g) {
  if (g === 0 && p.tipo === 'Melhoria') return 'Engenharia de Produto (em Melhoria, a própria Engenharia aprova)';
  return GATES[g].aprovadores;
}

// ---------- FMEA ----------
function calcR(r) { return r && r.g && r.c ? r.g * r.c : null; }
function nivelR(R) {
  if (!R) return { texto: 'Sem valor', classe: 'r-vazio' };
  if (R <= 2) return { texto: 'Baixo', classe: 'r-baixo' };
  if (R <= 4) return { texto: 'Médio', classe: 'r-medio' };
  if (R === 6) return { texto: 'Alto', classe: 'r-alto' };
  return { texto: 'Alto', classe: 'r-muito-alto' };
}
function nomeRisco(r, i) {
  const partes = [r.risco, r.oQuePodeAcontecer].filter(x => !vazio(x));
  let t = partes.join(' · ') || `risco ${i + 1}`;
  if (t.length > 70) t = t.slice(0, 67) + '...';
  return t;
}
function testesDoRisco(p, i) { return p.b6_prototipo.testes.filter(t => Number(t.riscoN) === i + 1); }
function riscoTestadoOk(p, i) { return testesDoRisco(p, i).some(t => t.passou === 'Sim'); }

// ---------- Bloqueios de cada gate (lista do que falta) ----------
function bloqueiosGate(p, g) {
  const f = [];
  if (g > 0 && !gateOk(p, g - 1)) f.push(`Aprove antes o ${GATES[g - 1].sigla} (${GATES[g - 1].nome}).`);

  if (g === 0) {
    if (vazio(p.b1_porque)) f.push('Bloco 1 · Por quê? está vazio.');
    const reqs = p.b2_requisitos.filter(r => !vazio(r.requisito));
    if (!reqs.length) f.push('Bloco 2: cadastre pelo menos 1 requisito.');
    const ops = p.b3_opcoes.filter(o => !vazio(o.opcao));
    if (ops.length < 2) f.push(`Bloco 3: são necessárias pelo menos 2 opções estudadas (há ${ops.length}).`);
    if (!ops.some(o => o.escolhida)) f.push('Bloco 3: marque a opção escolhida.');
  }

  if (g === 1) {
    const ok = p.b5_plano.some(a => !vazio(a.oQueFazer) && !vazio(a.quem) && !vazio(a.prazo));
    if (!ok) f.push('Bloco 5: é preciso pelo menos 1 ação com responsável e prazo.');
  }

  if (g === 2) {
    if (!p.b4_riscos.length) f.push('Bloco 4: cadastre pelo menos 1 risco (FMEA).');
    p.b4_riscos.forEach((r, i) => {
      const R = calcR(r);
      if (!R || R < 6) return;
      const nome = nomeRisco(r, i);
      const testes = testesDoRisco(p, i);
      if (!testes.length) {
        f.push(`Risco ${i + 1} (${nome}) tem R = ${R} e não tem teste no bloco 6.`);
      } else if (!testes.some(t => t.passou === 'Sim')) {
        const t = testes[testes.length - 1];
        const sit = t.passou === 'Não' ? 'não passou' : t.passou === 'Em teste' ? 'ainda está em andamento' : 'ainda não tem resultado';
        f.push(`Risco ${i + 1} (${nome}) tem R = ${R}: o teste "${t.teste || 'sem nome'}" ${sit}${vazio(t.resultado) ? '' : ` (${t.resultado})`}.`);
      }
      if (!(r.rDepois && r.rDepois < 6)) {
        f.push(`Risco ${i + 1} (${nome}): o "R depois" precisa ficar abaixo de 6 (${r.rDepois ? 'está ' + r.rDepois : 'não informado'}).`);
      }
    });
  }

  if (g === 3) {
    const pend = ITENS_B7.filter(([k]) => !['OK', 'Não se aplica'].includes(p.b7_liberacao[k]));
    if (pend.length) f.push(`Bloco 7: ${pend.length} ${pend.length > 1 ? 'itens ainda não estão' : 'item ainda não está'} OK: ${pend.map(x => x[1]).join('; ')}.`);
  }
  return f;
}

// ---------- O que a etapa exige (na ordem da folha) ----------
// Cada item: { ok, texto, alvo } — alvo é o id do campo na tela.
function requisitosEtapa(p, e = p.etapaAtual) {
  const r = [];
  const add = (ok, texto, alvo) => r.push({ ok: !!ok, texto, alvo });

  if (e === 0) {
    add(!vazio(p.nome), 'Dê ao projeto um nome curto que todos entendam.', 'f-nome');
    add(!vazio(p.tipo), 'Escolha o tipo do projeto.', 'f-tipo');
    add(!vazio(p.origem), 'Informe de onde veio a ideia (Origem).', 'f-origem');
    add(!vazio(p.responsavel), 'Informe o responsável pelo projeto.', 'f-responsavel');
    add(!vazio(p.b1_porque), 'Bloco 1: escreva por que este projeto existe (o problema, não a solução).', 'f-b1');
  }

  if (e === 1) {
    add(!vazio(p.inicio), 'Informe a data de início.', 'f-inicio');
    add(!vazio(p.prazo), 'Informe a data da meta/prazo.', 'f-prazo');
    add(!vazio(p.modelos), 'Informe em quais modelos a mudança entra.', 'f-modelos');
    add(EQUIPE.some(([k]) => !vazio(p.equipe[k])), 'Preencha a equipe (um nome por especialidade).', 'f-equipe-estruturaEletrica');
    if (p.tipo === 'Pedido especial') {
      add(!vazio(p.pedidoEspecial.daParaFazer), 'Pedido especial: responda "Dá para fazer?".', 'pe-daParaFazer');
      add(!vazio(p.pedidoEspecial.qualRisco), 'Pedido especial: responda "Qual o risco?".', 'pe-qualRisco');
      add(!vazio(p.pedidoEspecial.quantasHoras), 'Pedido especial: responda "Quantas horas?".', 'pe-quantasHoras');
    }
    add(!vazio(p.b1_porque), 'Bloco 1: escreva por que este projeto existe.', 'f-b1');
    if (!p.b2_requisitos.length) add(false, 'Bloco 2: cadastre pelo menos um requisito com meta medível.', 'add-b2');
    p.b2_requisitos.forEach((q, i) => {
      add(!vazio(q.requisito), `Bloco 2: escreva o requisito da linha ${i + 1}.`, `b2-${i}-requisito`);
      add(!vazio(q.meta), `Bloco 2: dê uma meta medível para "${q.requisito || 'linha ' + (i + 1)}".`, `b2-${i}-meta`);
    });
    if (p.b3_opcoes.length < 2) add(false, `Bloco 3: registre pelo menos duas opções estudadas (há ${p.b3_opcoes.length}).`, 'add-b3');
    p.b3_opcoes.forEach((o, i) => add(!vazio(o.opcao), `Bloco 3: dê um nome à opção ${i + 1}.`, `b3-${i}-opcao`));
    if (p.b3_opcoes.length) add(p.b3_opcoes.some(o => o.escolhida), 'Bloco 3: marque a opção escolhida.', 'b3-0-escolhida');
  }

  if (e === 2) {
    if (!p.b5_plano.length) add(false, 'Bloco 5: registre a primeira ação do plano (o que fazer, quem e prazo).', 'add-b5');
    p.b5_plano.forEach((a, i) => {
      if (!vazio(a.canceladaEm)) return;   // ação cancelada não precisa de prazo nem responsável
      add(!vazio(a.oQueFazer), `Bloco 5: descreva a ação ${i + 1}, começando com verbo.`, `b5-${i}-oQueFazer`);
      add(!vazio(a.quem), `Bloco 5: informe quem faz a ação ${i + 1}.`, `b5-${i}-quem`);
      add(!vazio(a.prazo), `Bloco 5: informe o prazo da ação ${i + 1}.`, `b5-${i}-prazo`);
    });
  }

  if (e === 3) {
    if (!p.b4_riscos.length) add(false, 'Bloco 4: cadastre o primeiro risco (FMEA simplificado).', 'add-b4');
    p.b4_riscos.forEach((q, i) => {
      add(!vazio(q.risco), `Bloco 4: escolha o tipo de risco do risco ${i + 1}.`, `b4-${i}-risco`);
      add(!vazio(q.oQuePodeAcontecer), `Bloco 4: descreva o que pode acontecer no risco ${i + 1}.`, `b4-${i}-oQuePodeAcontecer`);
      add(!!q.g, `Bloco 4: dê a gravidade (G) do risco ${i + 1}.`, `b4-${i}-g`);
      add(!!q.c, `Bloco 4: dê a chance (C) do risco ${i + 1}.`, `b4-${i}-c`);
      add(!vazio(q.comoEvitar), `Bloco 4: diga como evitar o risco ${i + 1}.`, `b4-${i}-comoEvitar`);
      add(!vazio(q.comoTestar), `Bloco 4: diga como testar o risco ${i + 1}.`, `b4-${i}-comoTestar`);
    });
    add(p.b6_prototipo.identificadoNaLinha, 'Bloco 6: confirme que o protótipo está identificado na linha.', 'f-b6-identificado');
    add(p.b6_prototipo.tempoExtraPlanejado, 'Bloco 6: confirme que o tempo extra do protótipo foi planejado.', 'f-b6-tempo');
    p.b4_riscos.forEach((q, i) => {
      const R = calcR(q);
      if (!R || R < 6) return;
      const nome = q.risco || `risco ${i + 1}`;
      const todos = p.b6_prototipo.testes;
      const testes = testesDoRisco(p, i);
      if (!testes.length) {
        add(false, `Bloco 6: cadastre o teste do risco ${i + 1} (${nome}, R ${R}).`, 'add-b6');
      } else {
        const t = testes.find(x => x.passou === 'Sim') || testes[testes.length - 1];
        const j = todos.indexOf(t);
        add(!vazio(t.resultado), `Bloco 6: registre o resultado do teste do risco ${i + 1}.`, `b6-${j}-resultado`);
        add(t.passou === 'Sim',
          t.passou === 'Não'
            ? `O teste do risco ${i + 1} (${nome}) não passou: crie uma ação nova no bloco 5 e repita o teste.`
            : `Bloco 6: informe se o teste do risco ${i + 1} passou.`,
          `b6-${j}-passou`);
      }
      add(q.rDepois && q.rDepois < 6, `Bloco 4: informe o "R depois" do risco ${i + 1} (precisa ficar abaixo de 6).`, `b4-${i}-rDepois`);
    });
  }

  if (e === 4) {
    ITENS_B7.forEach(([k, t]) => add(['OK', 'Não se aplica'].includes(p.b7_liberacao[k]), `Bloco 7: "${t}" ainda está pendente.`, `b7-${k}`));
    p.b2_requisitos.forEach((q, i) => add(!vazio(q.atingiu), `Bloco 2: confira se a meta "${q.requisito || 'linha ' + (i + 1)}" foi atingida.`, `b2-${i}-atingiu`));
  }

  if (e === 5) {
    const a = p.b8_acompanhamento;
    add(!vazio(a.primeirosCarros), 'Bloco 8: informe os números de série dos primeiros carros.', 'b8-primeirosCarros');
    add(!vazio(a.reclamacoes30), 'Bloco 8: registre as reclamações em 30 dias (mesmo que zero).', 'b8-reclamacoes30');
    add(!vazio(a.reclamacoes180), 'Bloco 8: registre as reclamações em 180 dias (mesmo que zero).', 'b8-reclamacoes180');
    add(!vazio(a.licoes), 'Bloco 8: escreva as lições aprendidas.', 'b8-licoes');
    add(a.riscosAtualizados, 'Bloco 8: atualize a lista de riscos e marque "Riscos atualizados".', 'b8-riscosAtualizados');
    add(a.guiaAtualizado, 'Bloco 8: atualize o guia de projeto e marque "Guia atualizado".', 'b8-guiaAtualizado');
    add(!vazio(a.encerradoEm), 'Bloco 8: informe a data de encerramento.', 'b8-encerradoEm');
  }
  return r;
}

function progressoEtapa(p, e = p.etapaAtual) {
  const r = requisitosEtapa(p, e);
  if (!r.length) return 100;
  return Math.round(100 * r.filter(x => x.ok).length / r.length);
}

// ---------- Próximo passo sugerido ----------
function proximoPasso(p) {
  const falta = requisitosEtapa(p).find(x => !x.ok);
  if (falta) return { acao: 'campo', texto: falta.texto, alvo: falta.alvo };
  const e = p.etapaAtual;
  const st = p.etapas[e].status;
  if (st !== 'Concluída' && st !== 'Não se aplica') {
    return { acao: 'concluir', texto: `A etapa ${e} · ${ETAPAS[e]} está completa. Marque-a como concluída.` };
  }
  const g = gateApos(e);
  if (g !== null && !gateOk(p, g)) {
    return { acao: 'gate', g, texto: `Peça a aprovação do ${GATES[g].sigla} · ${GATES[g].nome} (${aprovadoresGate(p, g)}).` };
  }
  if (e < 5) return { acao: 'avancar', texto: `Tudo certo. Avance o projeto para a etapa ${e + 1} · ${ETAPAS[e + 1]}.` };
  return { acao: 'fim', texto: 'Projeto encerrado. As lições ficam registradas no bloco 8.' };
}

// ---------- Alertas do cartão ----------
function prazoVencido(p) {
  if (vazio(p.prazo)) return false;
  const encerrado = p.etapaAtual === 5 && p.etapas[5].status === 'Concluída';
  return !encerrado && p.prazo < hojeISO();
}
function alertas(p) {
  const a = [];
  const e = p.etapaAtual;
  const g = gateApos(e);
  if (p.etapas[e].status === 'Concluída' && g !== null && !gateOk(p, g)) {
    a.push({ chave: 'alertaGate', texto: `Gate pendente: ${GATES[g].sigla}` });
  }
  const semTeste = p.b4_riscos.some((r, i) => (calcR(r) || 0) >= 6 && !riscoTestadoOk(p, i));
  if (semTeste) a.push({ chave: 'alertaRisco', texto: 'Risco alto sem teste' });
  if (prazoVencido(p)) a.push({ chave: 'alertaPrazo', texto: 'Prazo vencido' });
  // GTD: projeto aberto sem nenhuma tarefa liberada está parado (gtd.js)
  if (typeof projetoSemProximaAcao === 'function' && projetoSemProximaAcao(p)) a.push({ chave: 'alertaSemAcao', texto: 'Sem próxima ação' });
  return a;
}

// ---------- Visão Comercial ----------
function respostasComercial(p) {
  const g1 = gateOk(p, 0), g3 = gateOk(p, 2), g4 = gateOk(p, 3);
  return [
    {
      pergunta: 'Posso comentar com o cliente?',
      nivel: g3 ? 'sim' : g1 ? 'parcial' : 'nao',
      texto: g3 ? 'Sim.' : g1 ? 'Só como novidade em estudo, sem data e sem preço.' : 'Não. O projeto ainda não passou pelo G1.'
    },
    {
      pergunta: 'Posso levar à feira?',
      nivel: g3 ? 'sim' : 'nao',
      texto: g3 ? 'Sim. O protótipo já foi validado (G3).' : 'Ainda não. Só depois do G3 (validação do protótipo).'
    },
    {
      pergunta: 'Posso vender em série?',
      nivel: g4 ? 'sim' : 'nao',
      texto: g4 ? 'Sim. Produto liberado para a linha (G4).' : 'Ainda não. Só depois do G4 (liberação).'
    }
  ];
}

// ---------- Pedido especial: 3 dias úteis para responder ----------
function diaUtil(d) { const w = d.getDay(); return w !== 0 && w !== 6; }
function prazoResposta(p) {
  if (vazio(p.inicio)) return null;
  const limite = dataDeISO(p.inicio);
  let c = 0;
  while (c < 3) { limite.setDate(limite.getDate() + 1); if (diaUtil(limite)) c++; }
  const hoje = dataDeISO(hojeISO());
  let faltam = 0;
  const d = new Date(hoje);
  while (d < limite) { d.setDate(d.getDate() + 1); if (diaUtil(d)) faltam++; }
  const pe = p.pedidoEspecial || {};
  const respondido = !vazio(pe.daParaFazer) && !vazio(pe.qualRisco) && !vazio(pe.quantasHoras);
  return { limite, faltam, vencido: hoje > limite, respondido };
}
function textoPrazoResposta(pr) {
  if (!pr) return 'Informe a data de início para contar o prazo.';
  const dia = pr.limite.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  if (pr.respondido) return `Respondido. O prazo era ${dia}.`;
  if (pr.vencido) return `Prazo vencido em ${dia}. Responda ao Comercial hoje.`;
  if (pr.faltam === 0) return `Vence hoje (${dia}).`;
  return `Faltam ${pr.faltam} ${pr.faltam === 1 ? 'dia útil' : 'dias úteis'} · até ${dia}.`;
}
