// plano-qualidade.js — Dados do 1º ciclo de priorização da Qualidade de Produto (reunião de 04/12/2026):
// os temas com a nota Segurança × Impacto × Frequência e as ações do Plano de Ação, que viram tarefas no Kanban.
'use strict';

const CICLO_1 = { id: 'ciclo-1', nome: 'Ciclo 1', data: '2026-12-04' };

// [id, nome, área, S, I, F, palavras-chave para ligar tarefas automaticamente, descrição]
// S, I, F: 1 = baixo, 2 = médio, 3 = alto; null = sem nota.
const TEMAS_CICLO_1 = [
  ['sapatas', 'Sapatas hidráulicas', 'Hidráulica', 3, 3, 2, 'sapata, hidráulic, crimpagem, toco', 'Ruídos, quebras e vazamentos nas sapatas hidráulicas.'],
  ['gerador', 'Gerador', 'Elétrica', 3, 3, 2, 'gerador, toyama, jietek, hyundai', 'Mau funcionamento do gerador Toyama; substituição pelo Jietek/Hyundai.'],
  ['infiltracoes', 'Infiltrações', 'Estrutura', 1, 3, 3, 'infiltra, claraboia, calha, estanqueidade, fita 3m, butil, o-ring, vedação do teto', 'Infiltrações de água na carroceria, principalmente no teto e nas janelas.'],
  ['trincas', 'Trincas na pintura', 'Estrutura', 1, 3, 3, 'trinca, moldura, portinhola, estribo', 'Trincas na pintura na transição entre peças da carroceria.'],
  ['portas-externas', 'Portas externas', 'Estrutura', 1, 3, 3, 'porta de entrada, bagageiro, fechadura, dobradiça, maçaneta, lingueta, borracha de vedação', 'Portas externas, tampas de bagageiros, fechaduras, dobradiças e vedações.'],
  ['portas-correr', 'Portas de correr', 'Mobiliário', 1, 3, 3, 'porta de correr, portas de correr, trilho', 'Travamento, empenamento, trincas e desalinhamento das portas de correr.'],
  ['fotovoltaico', 'Fotovoltaico', 'Elétrica', 1, 3, 3, 'fotovolta, placa solar, placas solares, placas flexíveis, renogy', 'Eficiência do sistema fotovoltaico.'],
  ['acesso-remoto', 'Acesso remoto', 'Elétrica', 1, 3, 3, 'acesso remoto, tiptronic, roteador, starlink', 'Dificuldade de acessar o sistema remotamente.'],
  ['sem-energia', 'Sem energia / elétrica', 'Elétrica', 1, 3, 2, 'sem energia, kebo, multiplus, dps, surto, aterramento, technomaster', 'Motorhome fica sem energia (Kebo, Multiplus, cabo de comunicação ou mau contato).'],
  ['ventilacao', 'Ventilação do sistema elétrico', 'Elétrica', 1, 3, 2, 'ventilação, victron, orion, exaustor', 'Aquecimento e ventilação do sistema elétrico.'],
  ['odor-esgoto', 'Odor de esgoto', 'Hidrossanitário', 1, 3, 2, 'esgoto, odor', 'Odor de esgoto no sistema das vans.'],
  ['aquecedor', 'Aquecedor a diesel', 'Climatização', 1, 3, 2, 'aquecedor, diesel', 'Vazão, funcionamento e eficiência do aquecedor a diesel.'],
  ['componentes', 'Falhas em componentes', 'Elétrica', 1, 2, 2, 'tela de comando, componente eletrônico', 'Índice alto de falhas em componentes (tela de comando etc.).'],
  ['fibra', 'Ondulações na fibra', 'Estrutura', 1, 1, 3, 'ondulação, fibra de vidro', 'Ondulações e defeitos nas laterais e nas peças de fibra de vidro.'],
  ['piso', 'Piso vinílico', 'Estrutura', 1, 1, 2, 'piso vinílico', 'Descolamento do piso vinílico.'],
  ['ruidos', 'Ruídos e rangidos', 'Estrutura', 1, 2, 1, 'rangido, ruído, vibração', 'Ruídos, vibrações e rangidos durante o deslocamento.'],
  ['slide-out', 'Slide-out', 'Estrutura', 1, 2, 1, 'slide-out, slide', 'Rangidos, alinhamento e funcionamento do slide-out.'],
  ['portas-moveis', 'Portas dos móveis', 'Mobiliário', 1, 1, 2, 'portas dos móveis, porta do móvel', 'Desalinhamento e desregulagem das portas internas dos móveis.'],
  ['revestimento', 'Bordas e revestimento', 'Mobiliário', 1, 2, 1, 'descolamento de borda, bolha no revestimento', 'Descolamento de bordas e bolhas no revestimento.'],
  ['bms', 'BMS', 'Elétrica', 1, 1, 2, 'bms', 'Problemas elétricos causados pelo BMS.'],
  ['indicadores', 'Indicadores e gestão', 'Gestão', null, null, null, 'indicador, pareto, priorização', 'Indicadores, registro de ocorrências e gestão das reuniões (sem nota).']
];

function criarTemasExemplo() {
  return TEMAS_CICLO_1.map(([id, nome, area, s, i, f, palavras, descricao]) => ({
    id, nome, area, s, i, f, palavras, descricao, ativo: true, historico: []
  }));
}

// Guarda a foto das notas de um ciclo, para comparar ciclos depois
function fotoDoCiclo(ciclo, temas) {
  return Object.assign({}, ciclo, { temas: temas.map(t => ({ id: t.id, nome: t.nome, s: t.s, i: t.i, f: t.f })) });
}

// As ações do Plano de Ação viram tarefas do Kanban (sem projeto), ligadas ao tema.
function criarTarefasPlano() {
  return ACOES_PLANO_04DEZ.map(([item, tema, oQue, quem, status, inicio, prazo, progresso, andamento]) => {
    const t = tarefaVazia();
    const criada = (inicio || '2026-12-04') + 'T08:00:00';
    const feita = status === 'Feito' ? (prazo || inicio || '2026-12-04') + 'T17:00:00' : '';
    const cancelada = status === 'Cancelada';
    Object.assign(t, {
      oQueFazer: oQue, quem, status: cancelada ? 'A fazer' : status, prazo: prazo || '', tema,
      itemPlano: item, progresso: cancelada ? '' : (status === 'Feito' ? 100 : progresso || 0),
      cancelada: cancelada ? (andamento || 'Cancelada na reunião do comitê') : '',
      canceladaEm: cancelada ? '2026-12-04T17:00:00' : '',
      categoria: 'Qualidade e reclamação',
      obs: `Plano de Ação da Qualidade, item ${item}.` + (progresso && status !== 'Feito' ? ` Progresso em 07/12: ${progresso}%.` : '') + (andamento ? `\n${andamento}` : ''),
      origem: 'plano-04dez',
      criadaEm: criada,
      atualizadaEm: feita || '2026-12-07T12:00:00',
      feitaEm: feita,
      historico: [{ quem: 'Engenharia', quando: '2026-12-07T12:00:00', oQue: 'Importada do Plano de Ação da Qualidade (04/12/2026)' }]
    });
    return t;
  });
}

// Gerado a partir da planilha "Plano de Ação - Qualidade" (reunião de 04/12/2026).
// Nomes com uma letra trocada por número e sem nomes de clientes (repositório público).
// [item, tema, o que fazer, quem, status, início, prazo, progresso %, andamento]
// status "Cancelada": entra cancelada, com o andamento como motivo (3.13 e 3.17, incluídas em 18/12/2026).
const ACOES_PLANO_04DEZ = [
  ["1.1", "sapatas", "Realizar reunião presencial com a Toco Metalúrgica (Júnior), levando pauta escrita: melhoria do produto e bancada de teste das mangueiras.", "Ângelo / André", "Feito", "2026-10-30", "2026-11-16", 100, "Feita reunião com Júnior da TOCO em 16/11, às 14h. Passado os 4 problemas recorrentes das sapatas: Ruído/Trepidação, Sapatas Cedendo, Haste caindo e Vazamentos"],
  ["1.2 (1A)", "sapatas", "Ruído/trepidação: discutir com o fornecedor melhorias adicionais (mancais/usinagem já melhorados; avaliar redução de vazão ou de rotação, pois o motor é superdimensionado).", "Rafael", "Em andamento", "2026-10-14", "", 75, "Fornecedor alega ter melhorado a usinagem e as gaxetas, sem assumir compromisso de melhoria. Passa a item de acompanhamento pelo Pós-Vendas (Rafael); se surgirem novas reclamações, o plano de ação é reaberto."],
  ["1.3 (1B)", "sapatas", "Sapata cedendo: obter solução definitiva para a válvula de retenção pilotada.", "André", "Em andamento", "2026-10-14", "2026-12-11", 75, "Fornecedor informou que pesquisou motores e válvulas, mas ainda não adquiriu nada. Este problema precisa acompanhamento: pois é a principal ocorência em sapatas atualmente. Este é um processo crítico e precisa ser auditado."],
  ["1.4 (1D)", "sapatas", "Haste caindo: verificar com o fornecedor a confiabilidade do projeto após a melhoria da usinagem da porca de fixação do êmbolo.", "André", "Em andamento", "2026-10-14", "2026-12-11", 75, "Fornecedor alega que melhou a usinagem na rosca do topo da haste e que o problema não voltou a ocorrer em novos lotes. Necessário fazer acompanhamento para termos certeza."],
  ["1.5 (1C)", "sapatas", "Adquirir a unidade de alta pressão/bancada para teste das mangueiras.", "Diego / Ângelo", "Em andamento", "2026-10-14", "2026-12-11", 50, "Tratado com a Toco na reunião de 16/11. Júnior ficou de fornecer uma unidade de teste com pressão superior à de trabalho. Diego e Ângelo cuidam da aquisição."],
  ["1.6 (1C)", "sapatas", "Revisar o procedimento de crimpagem e de limpeza do corte das mangueiras.", "Diego", "Feito", "2026-10-14", "2026-10-30", 100, "Procedimento revisado com a equipe de produção."],
  ["1.7 (1C)", "sapatas", "Auditar a aplicação do procedimento de crimpagem e limpeza das mangueiras.", "Diego", "Em andamento", "2026-11-13", "2026-12-11", 50, "Procedimento revisado, mas ainda não auditado. Entra na lista de operações críticas (ação 3.14)."],
  ["1.8 (1B)", "sapatas", "Proteger a montagem contra contaminação do óleo: limpeza das mangueiras após o corte, funil de abastecimento com tela/peneira e avaliação de filtro na linha.", "Diego", "Feito", "2026-10-30", "2026-11-20", 100, "Processo revisado e em uso (confirmado em 04/12). Falta auditar a efetividade: entra na lista de operações críticas (ação 3.14)."],
  ["1.9", "sapatas", "Levantar as reclamações dos últimos anos e classificá-las nos 4 tipos de problema (A, B, C e D).", "Rafael / João", "Em andamento", "2026-10-14", "2026-12-11", 75, "Banco de dados foi atualizado e agora é possível filtras os dados. Falta padronizar os problemas por cadastro/código."],
  ["2A", "gerador", "Revisar e melhorar o projeto de instalação em relação ao primeiro protótipo.", "Marcos", "A fazer", "2026-10-14", "2026-12-11", 0, "Após o retorno da Expomotorhome (encerra em 29/11). Previsão: 2ª semana de dezembro."],
  ["2B", "gerador", "Testar o abastecimento do tanque de gasolina e o comportamento do tanque cheio em viagens longas.", "Arthur", "A fazer", "2026-10-14", "2026-12-11", 0, "Será testado entre os dias 14 e 17/12/2026"],
  ["2C", "gerador", "Teste longo de funcionamento: 8 horas ininterruptas, com carga elevada, preferencialmente em dia quente.", "André", "A fazer", "2026-10-14", "2026-12-11", 0, "Será testado entre os dias 14 e 17/12/2026"],
  ["2D", "gerador", "Avaliar a montagem e verificar se há retorno de odor de gasolina para o quarto após os testes de viagem e de funcionamento prolongado.", "Ezequiel", "A fazer", "2026-10-14", "2026-12-11", 0, "Será testado entre os dias 14 e 17/12/2026"],
  ["2E", "gerador", "Obter do fornecedor a lista de peças de reposição.", "Ângelo", "Feito", "2026-10-14", "2026-10-30", 100, "Concluído: fornecedor enviou a lista."],
  ["2F", "gerador", "Conduzir a validação técnica e comercial do gerador.", "Arthur", "A fazer", "2026-10-14", "", 0, "Depende dos testes 2A a 2D (ainda não realizados em 04/12) e, depois, da validação com o Comercial. Sem os testes, o Comercial não pode aprovar. Sem data definida."],
  ["2G", "gerador", "Definir, pela vista explodida, quais peças de reposição devem vir com o lote, caso a compra seja confirmada.", "Rafael", "Feito", "2026-11-13", "2026-11-20", 100, "Ângelo repassou a vista explodida a Rafael."],
  ["3.1", "infiltracoes", "Fita 3M 4411N: comprar lote de teste e roletes de aplicação.", "Ângelo", "Feito", "2026-10-30", "2026-11-13", 100, "Concluído: fitas e roletes de borracha recebidos."],
  ["3.2", "infiltracoes", "Fita 3M 4411N: construir caixa de teste (cheia de água, ao tempo) e conduzir teste de longa duração.", "André", "Em andamento", "2026-10-14", "2026-12-11", 75, "Caixa de teste fabricada, porém, não é possível aplicar a fita em cantos Fazer Nova caixa de teste. internos. Necessário providenciar nova caixa de teste, com aplicação da fita de forma plana, tal como no teto."],
  ["3.3", "infiltracoes", "Fita 3M 4411N: teste piloto em um veículo inteiro, na pintura (aplicar antes da pintura, pintar até a fita, sem pintar sobre ela).", "Alexandre / André", "Em andamento", "2026-11-13", "2026-12-11", 75, "Teste feito em um veículo com aplicação da fita 3M antes da pintura. Solicitado novo teste com aplicação da fita após a pintura do teto para melhor resultado."],
  ["3.4", "infiltracoes", "Fita 3M 4411N: definir o procedimento e a etapa de aplicação (pintura), incluindo o rasgo de passagem dos cabos do ar-condicionado junto à calha, onde a fita fica irregular.", "Marco / André", "Feito", "2026-11-13", "2026-11-20", 100, "Definido que o momento de aplicação da fita e logo após a pintura do teto."],
  ["3.5 (A1–A3)", "infiltracoes", "Revisar colagem da traseira, mistura dos componentes A e B e tolerâncias de montagem.", "Marco", "Feito", "2026-10-14", "2026-10-30", 100, "Sem problemas identificados. Supervisão orientada; manter acompanhamento de rotina."],
  ["3.6 (A4)", "infiltracoes", "FIFO no almoxarifado e monitoramento do consumo médio em relação à validade dos químicos.", "Jossemar", "Feito", "2026-10-14", "2026-10-30", 100, "Medidas implantadas. Manter acompanhamento de rotina."],
  ["3.7 (A5)", "infiltracoes", "Compra fracionada de itens com validade curta e conferência no recebimento.", "Ângelo / Jossemar", "Feito", "2026-10-14", "2026-11-13", 100, "Concluído. Inventário quinzenal; manter acompanhamento para preservar a eficácia."],
  ["3.8 (A6/A7)", "infiltracoes", "Croqui de vedação perimetral do teto com a fita 3M e procedimento para vedar as cavidades do painel traseiro da cama.", "Marcos", "Feito", "2026-10-14", "2026-10-30", 100, "Concluído."],
  ["3.9 (B1)", "infiltracoes", "Calhas do teto: criar instrução de trabalho de lixamento e limpeza.", "Marco", "Feito", "2026-10-30", "2026-11-13", 100, "Instrução criada e em uso (lixar sempre, mesmo que a peça pareça lixada)."],
  ["3.10 (B1)", "infiltracoes", "Calhas do teto: investigar a causa da cura inadequada da cola estrutural (junta flexível – falha de mistura ou de catalisador).", "Marco", "Feito", "2026-10-30", "2026-12-11", 100, "Identificado falta de lixaçãoe limpeza nas calhas e demais peças que tiveram problemas de colagem. Necessário incluir atividade em lista de procedimentos críticos que deverão sofrer auditagem na linha de produção."],
  ["3.11 (B2/D1)", "infiltracoes", "Desenvolver passa-fio estanque para o teto e verificar a posição das subidas dos fios.", "André", "Em andamento", "2026-10-14", "2026-12-11", 75, "Projeto enviado à RB Injetados para orçamento (modelo impresso em 3D). Consultada a FDL Trading sobre importação de modelos padrão; aguardando retorno. Retorno janeiro/2027. Mandar cotação para outra empresa de Caxias/Galópolis. Ver para a solução andar mair rápido!"],
  ["3.12 (B2/D1)", "infiltracoes", "Mudar o projeto para levar os cabos do ar-condicionado por eletrodutos internos no teto.", "Marcos", "Em andamento", "2026-10-30", "2026-12-11", 25, "Não iniciado (previsto para a semana, não foi possível). Começar pelos modelos de maior volume. Arthur vai cobrar finalização da ação."],
  ["3.13 (B3)", "infiltracoes", "Definir se a vedação das bordas do teto com hidroasfalto é necessária.", "Marco / Arthur", "Cancelada", "2026-10-14", "2026-12-11", 0, "Sem definição. Custo baixo, mas Arthur considera desnecessário se a vedação e o backup forem garantidos."],
  ["3.14 (C1)", "infiltracoes", "Montar a lista de 15 a 20 operações críticas da fábrica para auditoria de processo (calhas, teto, claraboias, mangueiras hidráulicas etc.).", "Ronaldo / Marco", "Em andamento", "2026-11-13", "2026-12-11", 25, "A Engenharia de Processos monta o formulário de auditoria; Marco define como fazer (foto do operador consolidada no formulário). Começar por calhas e claraboias e incluir limpeza/crimpagem das mangueiras. Já há um líder de processo (Douglas) controlando a colagem de calhas/teto na linha."],
  ["3.15 (C1)", "infiltracoes", "Implantar o registro fotográfico, pelo operador, da aplicação do adesivo butílico nas claraboias.", "Marco", "Em andamento", "2026-10-14", "2026-12-11", 25, "Ideia: foto feita pelo operador, consolidada no formulário de auditoria (3.14). Ainda não combinado com os operadores."],
  ["3.16 (C2)", "infiltracoes", "Backup nas claraboias com anel O-ring: conferir o material recebido e testar.", "Marco", "Em andamento", "2026-10-14", "2026-11-20", 50, "Autotravi demorou; itens pedidos à Casa das Gaxetas já comprados e recebidos. Conceito: O-ring de 8 mm no último filete, arruelas espaçadoras para não deformar o flange plástico no aparafusamento e maior espessura de butil nos primeiros filetes."],
  ["3.17 (E1)", "infiltracoes", "Prever backup na junção alcova/teto (calha/anteparo com dreno).", "Marcos", "Cancelada", "2026-10-14", "", 0, "Discutido em 13/11: solução cara e complexa, com risco de mascarar o problema. Sem definição."],
  ["3.19 (F1)", "infiltracoes", "Cabine de chuveiros para teste de estanqueidade: executar.", "Ronaldo", "A fazer", "2026-10-14", "", 0, "Fica para 2027: infraestrutura ocupada com prioridades de segurança. Sem data definida. Ronaldo vai encontrar empresa para desenvolver o projeto. Simular chuva de 150 mm/hora."],
  ["3.20", "infiltracoes", "Identificar a causa raiz do veículo que voltou a infiltrar após o reparo (série 1212) (hipóteses: calha sob a placa solar, câmera e claraboia da sala).", "Rafael / Diego", "Feito", "2026-11-13", "2026-12-11", 100, "Em 04/12: investigação em andamento. O Pós-Vendas não encontrou infiltração e levantou a hipótese de condensação (umidade no forro). Outras hipóteses: calha sob a placa solar, câmera e claraboia."],
  ["3.21", "infiltracoes", "Teste de água do checklist final antes e depois do test drive, para verificar se as torções da carroceria na rodagem abrem vazamentos.", "André / Ezequiel", "Feito", "2026-12-04", "2026-12-04", 100, "Em uso no checklist da Qualidade; Ezequiel e responsáveis orientados."],
  ["3.22", "infiltracoes", "Avaliar a montagem da traseira: verificar se está sendo montada mais para trás, abraçando menos o teto e as laterais (o beiral na Iveco já foi aumentado).", "Marcos / Arthur", "Em andamento", "2026-12-04", "2027-01-31", 25, "Avaliar alteração no molde para a traseira abraçar o teto de forma tangente. Arthur/Marcos estão avaliando com DMG."],
  ["4.1", "trincas", "Projeto de melhoria das junções, começando pelas molduras das portinholas próximas à roda traseira (fresta proposital/molde novo, como já feito em outros modelos).", "Arthur", "Em andamento", "2026-10-30", "2027-01-30", 0, "Apresentar posição até meados de dezembro; execução no início de 2027. Em 04/12: assunto ainda não iniciado (ficou pendente desde as feiras). Montar plano de ação com desmembramento de tarefas para melhorar montagem das peças na carroceria (gabarito de colagem das molduras, RTM das molduras, processo especializado de montagem)."],
  ["4.2", "trincas", "Estender o estudo aos demais pontos: estribos, cantos inferiores da traseira, junção cúpula/traseira e lateral das vans (junta de Sikaflex pintada).", "Arthur", "A fazer", "2026-11-13", "2027-01-30", 0, "Após a conclusão da ação 4.1. Sem data definida."],
  ["4.3", "trincas", "Acompanhar na montagem a posição do apoio metálico do estribo junto à borda inferior da fibra (principalmente no 7.5).", "Marco", "Em andamento", "2026-11-13", "2027-01-30", 50, "Metalúrgica já ajustou a posição; em 11/11 houve um veículo com o apoio afastado no lado do motorista."],
  ["5.1", "portas-externas", "Desenvolver novas borrachas de vedação (porta de entrada e bagageiros) que exijam cerca de metade da força de fechamento.", "André", "Em andamento", "2026-10-30", "2027-01-30", 50, "Visita do engenheiro da Autotravi realizada no dia 04/12/2026. Fornecedor sugeriu testar composto mais macio, antes de tentar desenvolver no perfil. Vai produzir amostras e nos envar. Chamar outras empresas para avaliar e desenvolver perfis."],
  ["5.2", "portas-externas", "Conferir o gabarito da porta de entrada com uma casca nova e com o marco (verificar se a matriz do fornecedor foi alterada) e acompanhar a montagem com a nova fechadura.", "Marco / Arthur", "Em andamento", "2026-11-13", "2027-01-30", 25, "Portas chegam empenadas e são difíceis de regular."],
  ["5.3", "portas-externas", "Avaliar a amostra da nova maçaneta já montada.", "André", "Em andamento", "2026-11-13", "2027-01-15", 25, "Maçaneta Trimark sendo colocada em porta da van de um cliente Adaptação está sendo complexa e trabalhosa, pois, o projeto original da porta da van é para fechadura de lingueta. Avaliar a montagem da contrachapa da lingueta - Melhorar a montagem da fechadura Southco."],
  ["5.4", "portas-externas", "Testar a estanqueidade das borrachas novas com água em várias montagens (não só amostra ideal) e reforçar o treinamento de montagem das borrachas.", "Marco / André", "A fazer", "2026-12-04", "2027-01-30", 0, "Autotravi deixou amostra mais macia (parece silicone) e vai enviar outros perfis. Chamar Ciaflex para desenvolver perfis melhores."],
  ["5.5", "portas-externas", "Projetar lingueta da porta de entrada com dobra e ângulos otimizados para a nossa montagem (menos força de fechamento, sem riscar a borracha).", "Marco", "Em andamento", "2026-12-04", "2027-01-30", 75, "A lingueta original da STS trava ou entorta no giro; hoje a ponta é dobrada na montagem e risca a borracha. Marcos finalizou o projeto e está em produção. Necessário acompanhamento na Produção,"],
  ["6.1", "portas-correr", "Fazer nova forma construtiva - precisa ser leve e não empenar", "Todos", "A fazer", "2026-11-13", "2026-12-31", 0, "Assunto demorado: não se achou forma de deixar as portas mais leves e sem empenar, melhor do que a atual. Ideia: visitar fornecedores na China em busca de chapas sanduíche prontas; nada concreto ainda."],
  ["6.2", "portas-correr", "Encontrar trilho melhor para as portas de correr,", "André", "A fazer", "2026-12-11", "2026-12-31", 0, ""],
  ["7.1", "fotovoltaico", "Explicar ao Comercial a diferença entre potência nominal e geração real (placa plana e sombreamento).", "André", "Em andamento", "2026-11-13", "2026-12-17", 25, "Apresentação ao Comercial ainda não realizada. Explicar por que a geração do motorhome é menor que a residencial: placa na horizontal, sombreamento, sol útil e sazonalidade."],
  ["7.2", "fotovoltaico", "Revisar o material e o treinamento comercial sobre o sistema fotovoltaico.", "André / Jéssica", "Em andamento", "2026-11-13", "2026-12-17", 25, "Evitar expectativa de geração igual à nominal."],
  ["7.3", "fotovoltaico", "Investigar a causa do esbranquiçamento das placas flexíveis: perguntar aos clientes, após o atendimento, quais produtos de limpeza usaram.", "Rafael", "A fazer", "2026-11-13", "2026-12-11", 0, "Trocas frequentes; em alguns casos com cerca de 6 meses de uso."],
  ["7.4", "fotovoltaico", "Estudar forma de evitar água parada sobre as placas (curvatura ou calço) e avaliar o novo modelo de placa.", "André / Arthur", "Em andamento", "2026-11-13", "2027-01-31", 25, "A Shawllar, de quem a SI comprava, encerrou a divisão de placas flexíveis; as próximas placas serão da BR Solar (China). Rafael relatou instalador dizendo que flexíveis não são duráveis."],
  ["7.4", "fotovoltaico", "Testar placa da Renogy e comparar com Shawllar, simulando sol a pleno e sombra parcial (várias condições)", "André", "A fazer", "2026-12-11", "2027-01-31", 0, ""],
  ["8.1", "acesso-remoto", "Concluir e validar o roteador pré-programado na próxima atualização do sistema Tiptronic e o aplicativo de celular.", "André", "Em andamento", "2026-11-13", "2027-01-31", 50, "Projeto desenvolvido internamente; versão final com terceiro. O Tiptronic nova geração (tela com mais memória e processamento) simplifica a conexão à internet, mas exige trocar a tela (hardware): só para veículos novos, não por firmware. Entrega do fornecedor no início do próximo ano."],
  ["9.1", "sem-energia", "Incluir proteção contra surtos (DPS) na entrada de energia do projeto elétrico.", "André", "Em andamento", "2026-11-13", "2027-01-31", 25, "Decidido em 13/11. Projeto em andamento: DPS + monitor de aterramento. Transformador isolado avaliado e praticamente descartado (custo cerca de 5 vezes maior e peso)."],
  ["9.2", "sem-energia", "Levantar as trocas por componente (Kebo e demais), considerando os veículos em garantia (até 1 ano). 2026 - 18 Kebos trocados 2025 - 11 Kebos", "Rafael / João", "A fazer", "2026-11-13", "2026-12-11", 0, "Kebo é hoje o componente com maior índice de substituição no Pós-Vendas. Apontado como atrasado em 04/12: levantar também o percentual de falha e o motivo."],
  ["9.3", "sem-energia", "Solicitar ao fornecedor laudo dos Kebo recolhidos (placa eletrônica ou relé).", "Rafael / Ângelo", "A fazer", "2026-11-13", "2026-12-11", 0, "Hoje não há diagnóstico dos aparelhos trocados. Apontado como atrasado em 04/12."],
  ["9.4", "sem-energia", "Refinar o teste elétrico final: todos os consumidores ligados ao mesmo tempo, verificação após a rodagem e uso do termógrafo.", "André / Ezequiel", "Feito", "2026-11-13", "2026-12-11", 100, "Termógrafo já aplicado: achou erro de montagem na linha B (terminal sobre porca de aço, com aquecimento anormal). Implantação em andamento: atualizar o checklist de Ezequiel e treinar líderes da elétrica."],
  ["9.5", "sem-energia", "Avaliar custo e benefício de uma chave de bypass do Kebo/MultiPlus.", "André", "A fazer", "2026-11-13", "2027-01-31", 0, "Sugestão da Victron; sem consenso na reunião. Definido que vamos usar a chave Citex para by pass no KEBO. Colocar no central de Backup"],
  ["9.6", "sem-energia", "Desenvolver com a Technomaster um conversor de tensão nacional (autotransformador toroidal e relés melhores) para substituir o Kebo.", "André", "Em andamento", "2026-12-04", "2027-02-28", 25, "Márcio (Technomaster) pretende ter protótipo pronto em fevereiro/2027."],
  ["10.1", "indicadores", "Registrar todas as ocorrências de clientes no sistema novo.", "Rafael", "Feito", "2026-10-14", "2026-11-13", 100, "Em dia, incluindo ordens de serviço e casos do grupo de qualidade. Rotina contínua."],
  ["10.2", "indicadores", "Conferir os filtros e validar os indicadores de 30 dias e de 6 meses.", "Rafael / João", "Em andamento", "2026-11-13", "2026-12-11", 25, "Previsto para 16 ou 17/11. O sistema ainda apresenta instabilidades."],
  ["10.3", "indicadores", "Apresentar os indicadores de reclamações no início de cada reunião.", "Ronaldo / Rafael", "A fazer", "2026-11-13", "2026-12-11", 0, "Em 04/12: os dados estatísticos do Pós-Vendas ainda não estão sendo entregues. Ronaldo cobra em toda reunião, para acompanhar a tendência das reclamações."],
  ["10.4", "indicadores", "Atualizar a lista de priorização com base nos dados do sistema.", "André / Rafael", "A fazer", "2026-11-13", "2026-12-31", 0, "Fazer antes do fim do ano, para iniciar 2027 com os novos temas. Rafael fará Pareto por palavra-chave nas ordens de serviço; incluir problemas simples e frequentes (escada, adesivagem, bolhas) além dos graves."],
  ["10.5", "indicadores", "Unificar as listas de ações em um plano de ação único em Excel, organizado por assunto.", "André", "Feito", "2026-11-13", "2026-11-20", 100, "Esta planilha."],
  ["10.6", "indicadores", "Reunião Rafael / André / Jéssica para cruzar pesquisas de satisfação e ordens de serviço (Pareto de frequência) e repriorizar os temas.", "Rafael / Jéssica / André", "A fazer", "2026-12-04", "2026-12-11", 0, "Proposta na reunião de 04/12 para a semana seguinte."],
  ["11.1", "", "Atualizar os vídeos e as instruções ao cliente, incluindo vídeo sobre o que verificar quando o motorhome fica sem energia.", "Rafael / Jéssica", "Em andamento", "2026-11-13", "2027-01-31", 25, "Marketing fará os vídeos aos poucos (foco atual em vendas); faltam alguns conteúdos novos. Ronaldo apoia na obtenção de recursos."],
  ["12.1", "ventilacao", "Estudar e melhorar a ventilação e a refrigeração do sistema Victron (alarmes de temperatura dos Orion XS)", "André / Marcos", "A fazer", "2026-12-11", "2027-02-28", 0, "Reclamações de alarme de temperatura dos Orion XS. (Na planilha, o texto da ação 12.1 repetia a ação 9.6.)"],
];
