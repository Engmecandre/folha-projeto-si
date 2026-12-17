// pedidos.js — Etapa 5: pedido especial automático.
// Quando o vendedor registra um pedido especial no sistema de pedidos (da TI), nasce sozinha a tarefa
// "Analisar pedido especial" para o Gestor do setor, com o número de série, o modelo, os opcionais e o prazo.
// A resposta (Viável · Viável com ressalva · Não viável) volta para o prontuário do veículo.
//
// Enquanto o sistema da TI não existe, a Visão Comercial tem um formulário que faz o papel dele.
// O formato (contrato) está em docs/MODELO_DE_DADOS.md; o servidor recebe em POST /api/pedido-especial.
'use strict';

const DIAS_UTEIS_RESPOSTA = 3;   // o Comercial recebe a resposta em até 3 dias úteis (Instruções, seção 5)
const DECISOES = [
  ['viavel', 'Viável', 'check'],
  ['ressalva', 'Viável com ressalva', 'alerta'],
  ['inviavel', 'Não viável', 'x']
];
const nomeDecisao = (d) => (DECISOES.find(x => x[0] === d) || [null, 'Em análise'])[1];

function somarDiasUteis(iso, n) {
  const d = dataDeISO(iso);
  while (n > 0) { d.setDate(d.getDate() + 1); if (diaUtil(d)) n--; }
  return isoDe(d);
}

// Monta a tarefa a partir do pedido (mesma regra do servidor.py: montar_tarefa_pedido)
function montarTarefaPedido(ped, quemRegistrou) {
  const t = tarefaVazia();
  const texto = String(ped.pedido || '').trim();
  const hoje = hojeISO();
  let prazo = somarDiasUteis(hoje, DIAS_UTEIS_RESPOSTA);
  if (ped.previsaoProducao && ped.previsaoProducao > hoje && ped.previsaoProducao < prazo) prazo = ped.previsaoProducao;
  Object.assign(t, {
    oQueFazer: `Analisar pedido especial: ${texto.slice(0, 120)}${ped.numeroSerie ? ' (série ' + ped.numeroSerie + ')' : ''}`,
    quem: gestorDoSetor(),
    prazo,
    categoria: 'Pedido especial',
    origem: `Comercial${ped.vendedor ? ': ' + ped.vendedor : ''}`,
    numeroSerie: String(ped.numeroSerie || '').trim(),
    pedidoEspecial: {
      idPedido: String(ped.idPedido || '').trim(),
      modelo: String(ped.modelo || '').trim(),
      opcionais: Array.isArray(ped.opcionais) ? ped.opcionais.map(String) : String(ped.opcionais || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean),
      texto,
      cliente: String(ped.cliente || '').trim(),
      vendedor: String(ped.vendedor || '').trim(),
      registradoEm: ped.registradoEm || new Date().toISOString(),
      previsaoProducao: ped.previsaoProducao || '',
      decisao: '', resposta: '', decididoPor: '', decididoEm: ''
    }
  });
  t.historico = [{ quem: quemRegistrou || 'Sistema de pedidos', quando: new Date().toISOString(),
    oQue: `Pedido especial recebido do Comercial${ped.vendedor ? ' (vendedor ' + ped.vendedor + ')' : ''}; tarefa criada para ${t.quem || 'o Gestor do setor (não definido)'}` }];
  return t;
}

async function registrarPedidoEspecial(ped) {
  if (modoServidor()) {
    const r = await api('pedido-especial', { method: 'POST', body: JSON.stringify(ped) });
    if (r.status !== 200) throw new Error((r.corpo && r.corpo.erro) || 'O servidor não aceitou o pedido.');
    await buscarMudancas();
    return r.corpo;
  }
  if (ped.idPedido && todasTarefas().some(x => x.t.pedidoEspecial && x.t.pedidoEspecial.idPedido === ped.idPedido)) {
    return { ok: true, repetido: true };
  }
  const t = montarTarefaPedido(ped, quemSou());
  estado.tarefas.push(t);
  salvar();
  return { ok: true, id: t.id, quem: t.quem };
}

// ---------------------------------------------------------------------
// No painel da tarefa: dados do pedido e a resposta ao Comercial
// ---------------------------------------------------------------------
function pedidoHTML(t) {
  const pe = t.pedidoEspecial;
  if (!pe || typeof pe !== 'object') return '';
  const ed = podeEditar();
  return `
    <section class="pedido-box" data-ajuda="peResposta">
      <h3>${icone('arquivo')} Pedido especial do Comercial</h3>
      <dl class="pedido-dados">
        ${t.numeroSerie ? `<dt>Número de série</dt><dd>${esc(t.numeroSerie)}</dd>` : ''}
        ${pe.modelo ? `<dt>Modelo</dt><dd>${esc(pe.modelo)}</dd>` : ''}
        ${pe.opcionais && pe.opcionais.length ? `<dt>Opcionais</dt><dd>${esc(pe.opcionais.join(', '))}</dd>` : ''}
        <dt>Pedido</dt><dd>${esc(pe.texto)}</dd>
        ${pe.vendedor ? `<dt>Vendedor</dt><dd>${esc(pe.vendedor)}${pe.registradoEm ? ' · ' + esc(fmtDataHora(pe.registradoEm)) : ''}</dd>` : ''}
        ${pe.previsaoProducao ? `<dt>Previsão de produção</dt><dd>${esc(fmtData(pe.previsaoProducao))}</dd>` : ''}
      </dl>
      <p class="pedido-situacao">Resposta ao Comercial: <strong class="dec-${pe.decisao || 'analise'}">${esc(nomeDecisao(pe.decisao))}</strong>${pe.decididoPor ? ` · ${esc(pe.decididoPor)}, ${esc(fmtDataHora(pe.decididoEm))}` : ''}</p>
      ${pe.resposta ? `<p class="pedido-resposta">${esc(pe.resposta)}</p>` : ''}
      ${ed ? `
      <label class="campo"><span class="rotulo">Explicação para o vendedor (curta)</span>
        <input id="pe-resposta" type="text" maxlength="300" value="${esc(pe.resposta)}" placeholder="Ex.: dá para fazer, acrescenta 4 horas de linha"></label>
      <div class="pedido-botoes">
        ${DECISOES.map(([v, txt, ic]) => `<button type="button" class="botao-sec botao-dec dec-${v} ${pe.decisao === v ? 'ativo' : ''}" data-acao="pe-decidir" data-v="${v}">${icone(ic)} ${txt}</button>`).join('')}
      </div>` : ''}
    </section>`;
}

// ---------------------------------------------------------------------
// Na Visão Comercial: pedidos e formulário de simulação
// ---------------------------------------------------------------------
function pedidosComercialHTML() {
  const lista = todasTarefas().filter(x => x.t.pedidoEspecial && typeof x.t.pedidoEspecial === 'object')
    .sort((a, b) => (b.t.pedidoEspecial.registradoEm || '').localeCompare(a.t.pedidoEspecial.registradoEm || ''));
  return `
    <section class="dia-bloco pedidos-comercial" data-ajuda="peComercial">
      <div class="barra-titulo"><h2>${icone('arquivo')} Pedidos especiais <span class="coluna-qtd">${lista.length}</span></h2>
        <button class="botao" data-acao="pe-novo">${icone('mais')} Registrar pedido especial</button></div>
      <p class="sub">Formulário provisório: faz o papel do sistema de pedidos da TI. O pedido vira sozinho uma tarefa para o Gestor do setor${gestorDoSetor() ? ' (' + esc(gestorDoSetor()) + ')' : ''}, com resposta em até ${DIAS_UTEIS_RESPOSTA} dias úteis.</p>
      ${lista.length ? `<table class="tabela-pedidos"><thead><tr><th>Série</th><th>Pedido</th><th>Com quem</th><th>Resposta</th></tr></thead><tbody>
        ${lista.map(({ t, p }) => { const pe = t.pedidoEspecial; return `<tr>
          <td>${esc(t.numeroSerie || '—')}${pe.modelo ? '<br><small>' + esc(pe.modelo) + '</small>' : ''}</td>
          <td>${esc(pe.texto)}${p ? `<br><small>Virou o projeto ${esc(p.numero)}</small>` : ''}</td>
          <td>${esc(t.quem || '—')}<br><small>${estaCancelada(t) ? 'Cancelada' : esc(t.status)}</small></td>
          <td><strong class="dec-${pe.decisao || 'analise'}">${esc(nomeDecisao(pe.decisao))}</strong>${pe.resposta ? '<br><small>' + esc(pe.resposta) + '</small>' : ''}</td></tr>`; }).join('')}
        </tbody></table>` : '<p class="sub">Nenhum pedido especial registrado.</p>'}
    </section>`;
}

function abrirFormPedido() {
  abrirModal('Registrar pedido especial',
    `<p class="sub">Como fará o sistema de pedidos da TI. Só o pedido é obrigatório.</p>
     <div class="grade-2">
       <label class="campo"><span class="rotulo">Número de série do veículo</span><input id="pe-serie" type="text" maxlength="40"></label>
       <label class="campo"><span class="rotulo">Modelo</span><input id="pe-modelo" type="text" maxlength="60" placeholder="Ex.: 8.9"></label>
     </div>
     <label class="campo"><span class="rotulo">Opcionais (separe por vírgula)</span><input id="pe-opcionais" type="text" maxlength="300"></label>
     <label class="campo"><span class="rotulo">Pedido especial do cliente</span><textarea id="pe-texto" rows="3" maxlength="1000" placeholder="Ex.: tomada USB extra na cabeceira da cama de casal"></textarea></label>
     <div class="grade-2">
       <label class="campo"><span class="rotulo">Vendedor</span><input id="pe-vendedor" type="text" maxlength="60" value="${esc(perfil === 'Comercial' ? quemSou() : '')}"></label>
       <label class="campo"><span class="rotulo">Previsão de produção</span><input id="pe-previsao" type="date"></label>
     </div>`,
    '<button class="botao" data-acao="pe-enviar">Registrar</button>', '#pe-serie');
}

document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled || !b.dataset.acao.startsWith('pe-')) return;
  switch (b.dataset.acao) {
    case 'pe-novo': abrirFormPedido(); break;
    case 'pe-enviar': {
      const ped = {
        numeroSerie: $('#pe-serie').value.trim(), modelo: $('#pe-modelo').value.trim(), opcionais: $('#pe-opcionais').value,
        pedido: $('#pe-texto').value.trim(), vendedor: $('#pe-vendedor').value.trim(), previsaoProducao: $('#pe-previsao').value
      };
      if (!ped.pedido) { $('#pe-texto').focus(); aviso('Escreva o pedido do cliente.'); break; }
      b.disabled = true;
      try {
        const r = await registrarPedidoEspecial(ped);
        fecharModal();
        if (document.body.dataset.tela === 'comercial') renderComercial();
        aviso(`Pedido registrado. Virou tarefa para ${r.quem || gestorDoSetor() || 'o Gestor do setor'}.`);
      } catch (e) {
        aviso(e.message);
        b.disabled = false;
      }
      break;
    }
    case 'pe-decidir': {
      if (!tarefaAberta || !podeEditar()) break;
      const a = acharTarefa(tarefaAberta);
      if (!a || !a.t.pedidoEspecial) break;
      const pe = a.t.pedidoEspecial;
      const v = b.dataset.v;
      const resposta = ($('#pe-resposta').value || '').trim();
      if (v !== 'viavel' && !resposta) { $('#pe-resposta').focus(); aviso('Explique em uma frase para o vendedor.'); break; }
      pe.decisao = v; pe.resposta = resposta; pe.decididoPor = quemSou(); pe.decididoEm = new Date().toISOString();
      tocar(a.t);
      registrarTarefa(a.t, `Resposta ao Comercial: ${nomeDecisao(v)}${resposta ? ' · ' + resposta : ''}`);
      salvar();
      abrirTarefa(a.t.id);
      aviso(`Resposta "${nomeDecisao(v)}" registrada. O vendedor vê na Visão Comercial.`);
      break;
    }
  }
});
