// avisos.js — Etapa 4: avisos no celular e no computador, só no horário de expediente.
//
// O que avisa (para a pessoa que entrou):
//  • Resumo do dia: uma vez por dia, no começo do expediente ("3 para hoje, 1 atrasada").
//  • Tarefa nova para você: quando um colega passa ou cria uma tarefa no seu nome.
//  • Gestor do setor: quando uma tarefa da equipe passa a "precisar de ajuda".
// Fora do expediente (seg. a sex., 8h às 12h e 13h às 17h) não avisa nada; o resumo fica para o dia seguinte.
//
// Como chega:
//  • Com aviso do sistema permitido e endereço seguro (HTTPS ou localhost): aviso do Windows/Android,
//    enquanto o aplicativo estiver aberto (pode ficar minimizado ou em segundo plano).
//  • Sem isso (ex.: piloto em http://192.168...): aviso dentro do próprio aplicativo e número na aba "Meu dia".
//  • Com o aplicativo fechado: só quando o servidor da TI enviar Web Push (sw.js já está pronto para isso).
'use strict';

// Expediente: dias da semana (0 = domingo) e faixas [início, fim] em minutos do dia
const EXPEDIENTE = { dias: [1, 2, 3, 4, 5], faixas: [[8 * 60, 12 * 60], [13 * 60, 17 * 60]] };
const INTERVALO_AVISOS = 60 * 1000;
const CHAVE_AVISOS = 'folhaSI.avisos';   // por pessoa: dia do último resumo, tarefas já conhecidas, ajudas já avisadas

function dentroDoExpediente(d = new Date()) {
  if (!EXPEDIENTE.dias.includes(d.getDay())) return false;
  if (typeof emFerias === 'function' && emFerias(isoDe(d))) return false;   // ferias.js: sem avisos nas férias coletivas
  const m = d.getHours() * 60 + d.getMinutes();
  return EXPEDIENTE.faixas.some(([a, b]) => m >= a && m < b);
}

const avisoDoSistemaPossivel = () => 'Notification' in window && window.isSecureContext;
const avisoDoSistemaAtivo = () => avisoDoSistemaPossivel() && Notification.permission === 'granted';

function lerMemoriaAvisos() {
  try { return JSON.parse(localStorage.getItem(CHAVE_AVISOS)) || {}; } catch (e) { return {}; }
}
function gravarMemoriaAvisos(m) { try { localStorage.setItem(CHAVE_AVISOS, JSON.stringify(m)); } catch (e) { /* ignora */ } }

// Mostra um aviso: do sistema, se permitido; senão, dentro do aplicativo
async function mostrarAviso(titulo, corpo, url = '#/meudia', tag = 'si') {
  if (avisoDoSistemaAtivo()) {
    const opcoes = { body: corpo, icon: 'icone-192.png', badge: 'icone-192.png', tag, data: { url: './' + url } };
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) { await reg.showNotification(titulo, opcoes); return; }
      const n = new Notification(titulo, opcoes);
      n.onclick = () => { window.focus(); location.hash = url; n.close(); };
      return;
    } catch (e) { /* cai no aviso interno */ }
  }
  aviso(`${titulo}: ${corpo}`);
}

// Número na aba "Meu dia" e no título da janela: urgentes + atrasadas da pessoa
function atualizarContador() {
  if (!estado || !arm.usuario) return;
  const n = itensDoDia(quemSou()).filter(x => ['urgente', 'atrasada'].includes(x.motivo.chave)).length;
  const aba = $('.abas a[data-aba="meudia"]');
  if (aba) aba.innerHTML = `Meu dia${n ? ` <span class="aba-contador" aria-label="${n} pedem ação">${n}</span>` : ''}`;
  document.title = `${n ? '(' + n + ') ' : ''}Folha de Projeto de Produto · SI`;
}

function verificarAvisos() {
  if (!estado || !arm.usuario) return;
  atualizarContador();
  const nome = quemSou();
  const memoria = lerMemoriaAvisos();
  const m = memoria[nome] || (memoria[nome] = {});
  const minhasAbertas = minhas(nome).map(x => x.t);
  const primeiraVez = !Array.isArray(m.conhecidas);
  const conhecidas = new Set(m.conhecidas || []);
  const novas = minhasAbertas.filter(t => !conhecidas.has(t.id) && !(t.historico[0] && t.historico[0].quem === nome));
  m.conhecidas = minhasAbertas.map(t => t.id);
  const ehGestor = gestorDoSetor() && gestorDoSetor() === nome;
  const ajudas = ehGestor ? tarefasAtivas().filter(x => x.t.status !== 'Feito' && !nomesDe(x.t.quem).includes(nome) && precisaAjuda(x.t)).map(x => x.t) : [];
  const jaAvisadas = new Set(m.ajudas || []);
  const ajudasNovas = ajudas.filter(t => !jaAvisadas.has(t.id));

  if (dentroDoExpediente()) {
    const hoje = hojeISO();
    if (m.resumoEm !== hoje) {
      const itens = itensDoDia(nome);
      const atrasadas = itens.filter(x => x.motivo.chave === 'atrasada').length;
      const urgentes = itens.filter(x => x.motivo.chave === 'urgente').length;
      const partes = [`${itens.length} para hoje`];
      if (urgentes) partes.push(`${urgentes} urgente${urgentes > 1 ? 's' : ''}`);
      if (atrasadas) partes.push(`${atrasadas} atrasada${atrasadas > 1 ? 's' : ''}`);
      if (ehGestor && ajudas.length) partes.push(`${ajudas.length} da equipe precisando de ajuda`);
      mostrarAviso(`${new Date().getHours() < 12 ? 'Bom dia' : 'Boa tarde'}, ${nome}`, partes.join(', ') + '. Toque para abrir o Meu dia.', '#/meudia', 'resumo');
      m.resumoEm = hoje;
    } else {
      if (!primeiraVez && novas.length) {
        mostrarAviso(novas.length === 1 ? 'Tarefa nova para você' : `${novas.length} tarefas novas para você`,
          novas.slice(0, 3).map(t => (ehUrgente(t) ? 'URGENTE: ' : '') + t.oQueFazer.slice(0, 80)).join(' · '),
          novas.length === 1 ? '#/tarefa/' + novas[0].id : '#/meudia', 'novas');
      }
      if (ajudasNovas.length) {
        mostrarAviso('Equipe: precisa de ajuda', ajudasNovas.slice(0, 3).map(t => `${t.quem}: ${t.oQueFazer.slice(0, 60)}`).join(' · '), '#/meudia', 'ajuda');
      }
    }
    m.ajudas = ajudas.map(t => t.id);
  }
  // Fora do expediente: lembra das tarefas já vistas, mas não avisa (as novas aparecem no resumo do dia)
  gravarMemoriaAvisos(memoria);
}

// Ativar avisos neste aparelho (precisa de um toque da pessoa)
async function ativarAvisos() {
  if (!avisoDoSistemaPossivel()) {
    aviso('Este endereço não é seguro (HTTPS): os avisos aparecem só dentro do aplicativo e no número da aba "Meu dia".');
    return;
  }
  const r = await Notification.requestPermission();
  if (r === 'granted') {
    mostrarAviso('Avisos ativados', 'Você recebe o resumo do dia e as tarefas novas, só no horário de expediente.', '#/meudia', 'teste');
  } else {
    aviso('Avisos não permitidos. Para mudar, use o cadeado ao lado do endereço, no navegador.');
  }
  abrirMenuUsuario();
}

function situacaoAvisosHTML() {
  if (!avisoDoSistemaPossivel()) {
    return `<p class="sub">${icone('info')} Avisos do sistema precisam de endereço seguro (HTTPS). Neste endereço, os avisos aparecem dentro do aplicativo e no número da aba "Meu dia".</p>`;
  }
  const p = Notification.permission;
  if (p === 'granted') return `<p class="sub">${icone('check')} Avisos ativados neste aparelho (seg. a sex., 8h às 12h e 13h às 17h).</p>`;
  if (p === 'denied') return `<p class="sub">${icone('alerta')} Avisos bloqueados neste navegador. Libere no cadeado ao lado do endereço.</p>`;
  return '<button class="botao-sec" data-acao="ativar-avisos">Ativar avisos neste aparelho</button>';
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao="ativar-avisos"]');
  if (b) ativarAvisos();
});

function iniciarAvisos() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sem instalação: avisos seguem pela página */ });
  }
  verificarAvisos();
  setInterval(verificarAvisos, INTERVALO_AVISOS);
}
