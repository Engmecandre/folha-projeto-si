// ferias.js — Férias coletivas: reagenda de uma vez os prazos das tarefas atrasadas
// (e, se quiser, das que vencem durante as férias) para o dia da volta.
// Guarda o período em estado.config.ferias = { inicio, volta } e não manda avisos nesse período.
// Carregado depois de avisos.js e antes de armazenamento.js e app.js.
'use strict';

function feriasDoSetor() {
  const f = estado && estado.config && estado.config.ferias;
  return f && f.inicio && f.volta ? f : null;
}
// true entre o início e a véspera da volta
function emFerias(iso = hojeISO()) {
  const f = feriasDoSetor();
  return !!f && iso >= f.inicio && iso < f.volta;
}

// Tarefas que mudam de prazo: abertas, liberadas ou não, com prazo antes da volta.
// Sem "incluirNasFerias", só as que já estão atrasadas hoje.
function tarefasParaReagendar(volta, incluirNasFerias) {
  const hoje = hojeISO();
  return tarefasAtivas().filter(({ t }) => t.status !== 'Feito' && !vazio(t.prazo) && t.prazo < volta &&
    (incluirNasFerias || t.prazo < hoje));
}

function abrirFerias() {
  if (!podeEditar()) return;
  const f = feriasDoSetor() || {};
  const inicio = f.inicio || hojeISO();
  const volta = f.volta || '2027-01-11';
  abrirModal('Férias coletivas',
    `<p>Muda de uma vez o prazo das tarefas para o dia da volta. Cada tarefa ganha uma linha no histórico com o prazo antigo.</p>
     <div class="grade-2">
       <label class="campo"><span class="rotulo">Início das férias</span><input id="fe-inicio" type="date" value="${esc(inicio)}"></label>
       <label class="campo"><span class="rotulo">Dia da volta (novo prazo)</span><input id="fe-volta" type="date" value="${esc(volta)}"></label>
     </div>
     <label class="campo campo-check"><input id="fe-nasferias" type="checkbox" checked> Também as que vencem durante as férias</label>
     <p class="fe-conta" id="fe-conta" role="status"></p>`,
    '<button class="botao" data-acao="fe-ok">Reagendar</button>', '#fe-volta');
  contarFerias();
}

function contarFerias() {
  const v = $('#fe-volta'), caixa = $('#fe-conta');
  if (!v || !caixa) return;
  if (!v.value) { caixa.textContent = 'Escolha o dia da volta.'; return; }
  const lista = tarefasParaReagendar(v.value, $('#fe-nasferias').checked);
  const atrasadas = lista.filter(x => x.t.prazo < hojeISO()).length;
  caixa.innerHTML = lista.length
    ? `<strong>${lista.length} ${lista.length === 1 ? 'tarefa vai' : 'tarefas vão'} para ${fmtData(v.value)}</strong>: ${atrasadas} ${atrasadas === 1 ? 'atrasada' : 'atrasadas'} e ${lista.length - atrasadas} que ${lista.length - atrasadas === 1 ? 'vence' : 'vencem'} antes da volta.`
    : 'Nenhuma tarefa para reagendar.';
}

function reagendarFerias() {
  const inicio = $('#fe-inicio').value, volta = $('#fe-volta').value;
  if (!volta) { $('#fe-volta').focus(); return; }
  if (inicio && inicio >= volta) { aviso('O início das férias precisa ser antes do dia da volta.'); return; }
  const lista = tarefasParaReagendar(volta, $('#fe-nasferias').checked);
  lista.forEach(({ t, p }) => {
    const antes = t.prazo;
    t.prazo = volta;
    tocar(t);
    registrarTarefa(t, `Reagendou por férias coletivas: prazo de ${fmtData(antes)} para ${fmtData(volta)}`);
    if (p) registrar(p, `Reagendou a ação "${t.oQueFazer.slice(0, 50)}" para ${fmtData(volta)} (férias coletivas)`);
  });
  if (estado.config) estado.config.ferias = { inicio: inicio || hojeISO(), volta };
  salvar();
  fecharModal();
  rotear();
  aviso(lista.length ? `${lista.length} ${lista.length === 1 ? 'tarefa reagendada' : 'tarefas reagendadas'} para ${fmtData(volta)}. Boas férias!` : 'Nenhuma tarefa precisava mudar. Boas férias!');
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  if (b.dataset.acao === 'fe-abrir') abrirFerias();
  else if (b.dataset.acao === 'fe-ok') reagendarFerias();
});
document.addEventListener('change', ev => {
  if (['fe-volta', 'fe-nasferias'].includes(ev.target.id)) contarFerias();
});
