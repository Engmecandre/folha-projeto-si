// ajuda.js — Textos dos balões de ajuda (Para que serve · Exemplo · Cuidado),
// lista de riscos sugeridos e os 10 itens de liberação do bloco 7.

const AJUDA = {
  // ---------- Cabeçalho ----------
  numero: { titulo: 'Nº do projeto', serve: 'Número gerado automaticamente pelo aplicativo.', exemplo: 'PP-2026-001', cuidado: 'Use sempre este número em e-mails e reuniões, para não confundir projetos parecidos.' },
  nome: { titulo: 'Projeto', serve: 'Nome curto que todos entendam.', exemplo: '"Suporte de TV giratório sob a beliche".', cuidado: '"Projeto novo" não diz nada.' },
  tipo: { titulo: 'Tipo', serve: 'Modelo novo (modelo ou layout novo), Melhoria (componente novo ou melhoria), Pedido especial (pedido de um cliente na compra).', exemplo: 'Pia dobrável sem rangido = Melhoria.', cuidado: 'O tipo muda quem aprova o G1: em Melhoria, a própria Engenharia aprova.' },
  origem: { titulo: 'Origem', serve: 'De onde veio a ideia: Direção, Comercial, Pós-Vendas, Pedido de cliente ou Engenharia.', exemplo: 'Reclamação que chegou pela assistência técnica = Pós-Vendas.', cuidado: 'Escolha quem trouxe a ideia, não quem vai fazer.' },
  sigiloso: { titulo: 'Sigiloso', serve: 'Esconde o projeto de quem não é da Engenharia enquanto ele é só uma ideia.', exemplo: 'Modelo novo que ainda não pode ser comentado fora da Engenharia.', cuidado: 'Projetos sigilosos não aparecem para Aprovador nem para o Comercial.' },
  inicio: { titulo: 'Início', serve: 'Data em que o projeto começou a ser estudado.', exemplo: '02/03/2026.', cuidado: 'Em Pedido especial, é a partir desta data que contam os 3 dias úteis para responder ao Comercial.' },
  prazo: { titulo: 'Meta/prazo', serve: 'Até quando precisa ficar pronto.', exemplo: '"Expo Motorhome 2026".', cuidado: 'Preencha também a data: sem data, ninguém sabe se está atrasado.' },
  responsavel: { titulo: 'Responsável', serve: 'Quem conduz o projeto e responde por ele.', exemplo: 'André.', cuidado: 'Um só responsável. Os demais vão no campo Equipe.' },
  modelos: { titulo: 'Modelo(s)', serve: 'Em quais modelos a mudança entra.', exemplo: 'SI 8.5 e SI 8.9.', cuidado: 'Se vale para todos os modelos, escreva "Todos".' },
  equipe: { titulo: 'Equipe', serve: 'Um nome por especialidade: Estrutura e elétrica, Carroceria e componentes, Mobiliário, Visual, Processos.', exemplo: 'Mobiliário: Gustavo.', cuidado: 'Deixe em branco quem não participa.' },

  // ---------- Barra, gates, próximo passo ----------
  barra: { titulo: 'Barra de etapas', serve: 'É o termômetro do projeto. Mostra o status de cada etapa e a aprovação de cada gate. Clique numa etapa ou num gate para ver os detalhes.', exemplo: 'Verde = concluída/aprovado · Amarelo = em andamento/pendente · Cinza = não se aplica · Branco = não iniciada.', cuidado: 'Só aprove o gate depois do "de acordo" de quem aprova.' },
  gate: { titulo: 'Gate (aprovação)', serve: 'Aprovação entre duas etapas. Clique para abrir o painel: quem aprova, a pergunta do gate e o que ainda falta.', exemplo: 'G3 Validação: "FMEA feito e riscos altos testados em uso real e rodagem?"', cuidado: 'O botão Aprovar só libera quando o método está cumprido.' },
  gate1: { titulo: 'G1 · Conceito', serve: 'Entre Conceito e Projeto. Aprovam Direção e Comercial (em Melhoria, a própria Engenharia).', exemplo: '"Vale a pena? É seguro? O visual está aprovado?"', cuidado: 'Precisa dos blocos 1, 2 e 3 preenchidos.' },
  gate2: { titulo: 'G2 · Projeto', serve: 'Entre Projeto e FMEA/protótipo. Aprovam Eng. de Produto e Processos.', exemplo: '"Projeto detalhado? A fábrica consegue fazer?"', cuidado: 'Precisa de pelo menos 1 ação no bloco 5 com responsável e prazo.' },
  gate3: { titulo: 'G3 · Validação', serve: 'Entre FMEA/protótipo e Industrialização. Aprovam Eng. de Produto e Qualidade.', exemplo: '"FMEA feito e riscos altos testados em uso real e rodagem?"', cuidado: 'Todo risco com R 6 ou 9 precisa de teste aprovado e R depois menor que 6.' },
  gate4: { titulo: 'G4 · Liberação', serve: 'Entre Industrialização e Acompanhamento. Aprovam Eng. de Produto, Processos, Produção e Comercial.', exemplo: '"Documentos, treinamento e comunicação prontos?"', cuidado: 'Os 10 itens do bloco 7 precisam estar OK ou Não se aplica.' },
  proximo: { titulo: 'Próximo passo', serve: 'O aplicativo olha a etapa atual e sugere o próximo campo a preencher.', exemplo: '"Bloco 2: cadastre pelo menos um requisito com meta medível."', cuidado: 'Clique em "Ir para o campo" e o cursor já fica no lugar certo.' },
  perfil: { titulo: 'Perfil', serve: 'Só na demonstração: troca o ponto de vista do aplicativo.', exemplo: 'Engenharia edita tudo · Aprovador aprova gates e comenta · Comercial só lê.', cuidado: 'Na versão oficial, o perfil vem do cadastro de cada usuário.' },
  gestorSetor: { titulo: 'Gestor do setor', serve: 'É um papel, não uma pessoa fixa: recebe os pedidos especiais para analisar e os avisos de tarefas paradas.', exemplo: 'Hoje é quem coordena as tarefas da Engenharia de Produto.', cuidado: 'Se a pessoa mudar de função, troque aqui. O resto do sistema acompanha sozinho.' },
  salvarCopia: { titulo: 'Salvar cópia', serve: 'Baixa um arquivo com todos os projetos e tarefas deste navegador.', exemplo: 'Salve no fim do dia numa pasta da rede ou na nuvem.', cuidado: 'Os dados ficam só neste navegador: limpar o histórico do navegador apaga tudo. A cópia é a sua garantia.' },
  abrirCopia: { titulo: 'Abrir cópia', serve: 'Carrega um arquivo salvo pelo botão "Salvar cópia".', exemplo: 'Para levar os projetos para outro computador.', cuidado: 'Substitui os projetos e as tarefas deste navegador. Salve uma cópia antes, se quiser guardar os atuais.' },
  anexos: { titulo: 'Anexos', serve: 'Guarda o link de uma pasta ou arquivo compartilhado (Google Drive, OneDrive).', exemplo: '"Layouts 8.9" → link da pasta no Drive.', cuidado: 'Confira se a pasta está compartilhada com a equipe, senão o link não abre.' },
  historico: { titulo: 'Histórico', serve: 'Registra automaticamente quem mudou o quê e quando.', exemplo: '"Marc0s · Aprovou o G2".', cuidado: 'Não é preciso escrever nada aqui: o aplicativo anota sozinho.' },

  // ---------- Mural ----------
  filtroTipo: { titulo: 'Filtro por tipo', serve: 'Mostra só os projetos do tipo escolhido.', exemplo: 'Só Melhorias.', cuidado: 'Volte para "Todos os tipos" para ver tudo.' },
  filtroResp: { titulo: 'Filtro por responsável', serve: 'Mostra só os projetos de uma pessoa.', exemplo: 'Projetos do André.', cuidado: 'Volte para "Todos" para ver tudo.' },
  busca: { titulo: 'Busca', serve: 'Procura pelo nome, número ou modelo do projeto.', exemplo: '"8.9" ou "pia".', cuidado: 'Apague o texto para ver todos de novo.' },
  folhaBranco: { titulo: 'Imprimir folha em branco', serve: 'Imprime a Folha de Projeto A3 vazia, para preencher à mão ou colar na parede.', exemplo: 'Folha do quadro da Engenharia, preenchida na reunião semanal.', cuidado: 'Na janela de impressão, escolha papel A3 e orientação paisagem.' },
  novo: { titulo: 'Novo projeto', serve: 'Cria uma folha em branco na coluna 0 Ideia. O aplicativo guia o preenchimento.', exemplo: 'Uma sugestão que veio do Pós-Vendas.', cuidado: 'Marque como sigiloso se ainda não puder ser comentado fora da Engenharia.' },
  colunaIdeia: { titulo: '0 Ideia (com cadeado)', serve: 'Ideias ainda em avaliação. Projetos marcados como sigilosos só aparecem para a Engenharia.', exemplo: 'Um modelo novo ainda em conversa com a Direção.', cuidado: 'Nada desta coluna deve ser comentado com cliente.' },
  cartao: { titulo: 'Cartão do projeto', serve: 'Resumo do projeto. Clique para abrir a folha. Arraste para a coluna seguinte quando o gate estiver aprovado.', exemplo: 'A barra mostra quanto da etapa atual já foi preenchido.', cuidado: 'Os avisos em laranja pedem atenção.' },
  alertaGate: { titulo: 'Gate pendente', serve: 'A etapa atual já foi concluída, mas o gate seguinte ainda não foi aprovado.', exemplo: 'Etapa 3 concluída, G3 aguardando Eng. de Produto e Qualidade.', cuidado: 'O projeto fica parado até a aprovação.' },
  alertaRisco: { titulo: 'Risco alto sem teste', serve: 'Há risco com R 6 ou 9 sem um teste aprovado no bloco 6.', exemplo: 'Mola da pia: teste de ciclos não passou.', cuidado: 'Sem isso o G3 não aprova.' },
  alertaPrazo: { titulo: 'Prazo vencido', serve: 'A data da meta já passou e o projeto não foi encerrado.', exemplo: 'Meta 30/11, hoje 14/12.', cuidado: 'Atualize o prazo ou explique o atraso no histórico.' },

  // ---------- Pedido especial ----------
  pe_contador: { titulo: 'Resposta ao Comercial', serve: 'Em Pedido especial, a Engenharia responde ao Comercial em até 3 dias úteis a partir da data de início.', exemplo: 'Início na segunda → resposta até quinta.', cuidado: 'Sábados e domingos não contam.' },
  pe_dar: { titulo: 'Dá para fazer?', serve: 'Resposta direta: sim, não, ou sim com condições.', exemplo: '"Sim, usando o circuito da garagem."', cuidado: 'Se for "sim com condições", escreva quais.' },
  pe_risco: { titulo: 'Qual o risco?', serve: 'O que pode dar errado e se é baixo, médio ou alto.', exemplo: '"Baixo: tomada fora da área molhada."', cuidado: 'Pense em segurança, garantia e prazo de entrega.' },
  pe_horas: { titulo: 'Quantas horas?', serve: 'Estimativa de horas de Engenharia e de linha.', exemplo: '"2 h de Engenharia + 4 h de linha."', cuidado: 'O Comercial usa este número para fazer o preço.' },

  // ---------- Bloco 1 ----------
  b1: { titulo: 'Bloco 1 · Por quê?', serve: 'Em 3 a 5 linhas: quem pediu, qual o problema, para quem, com números se tiver.', exemplo: '"Cliente na feira queria um SI para a família com dois filhos; no 8.5 só a cama traseira fica sempre pronta."', cuidado: 'Descreva o problema, não a solução.' },

  // ---------- Bloco 2 ----------
  b2: { titulo: 'Bloco 2 · Requisitos e metas', serve: 'O que a solução precisa atender, com meta medível.', exemplo: '"Comprimento: o menor possível com beliche."', cuidado: '"Cama de 1,90 m", não "cama confortável". "Atingiu?" se preenche no G3/G4.' },
  b2_requisito: { titulo: 'Requisito', serve: 'O que a solução precisa atender.', exemplo: '"Beliche para duas crianças."', cuidado: 'Um requisito por linha.' },
  b2_meta: { titulo: 'Meta medível', serve: 'Um número ou critério que dá para conferir.', exemplo: '"Cama de 1,90 m × 0,70 m."', cuidado: '"Confortável" não é meta: não dá para medir.' },
  b2_atingiu: { titulo: 'Atingiu?', serve: 'Confere se a meta foi alcançada.', exemplo: 'Sim · Não · Não se aplica.', cuidado: 'Preencha no G3/G4, depois dos testes, não antes.' },
  b2_obs: { titulo: 'Observação', serve: 'Comentário curto sobre o requisito.', exemplo: '"Medido no protótipo 1."', cuidado: 'Opcional.' },

  // ---------- Bloco 3 ----------
  b3: { titulo: 'Bloco 3 · Opções estudadas', serve: 'Pelo menos duas opções com prós e contras; marque a escolhida.', exemplo: '"Beliche dentro do 8.5" (descartada) × "Carroceria de 8,9 m" (escolhida).', cuidado: 'Registre as descartadas, para ninguém repetir o estudo.' },
  b3_opcao: { titulo: 'Opção', serve: 'Nome curto da alternativa estudada.', exemplo: '"Carroceria de 8,9 m com beliche."', cuidado: 'Inclua também as opções descartadas.' },
  b3_pros: { titulo: 'Prós', serve: 'Vantagens da opção.', exemplo: '"Camas sempre prontas."', cuidado: 'Seja específico.' },
  b3_contras: { titulo: 'Contras', serve: 'Desvantagens da opção.', exemplo: '"Chassi mais longo, mais peso."', cuidado: 'É o contra que explica por que foi descartada.' },
  b3_escolhida: { titulo: 'Escolhida', serve: 'Marque a(s) opção(ões) que seguem adiante.', exemplo: 'As versões Beliche e Ampliada do 8.9.', cuidado: 'O G1 exige pelo menos uma escolhida.' },

  // ---------- Bloco 4 ----------
  b4: { titulo: 'Bloco 4 · Análise prévia de riscos (FMEA simplificado)', serve: 'Feita entre o G2 e o G3. Produto (falha no motorhome) ou Processo (falha na fabricação/montagem); gravidade e chance de 1 a 3; R calculado; como evitar; como testar; R depois da ação.', exemplo: '"Mola da pia rangendo: G2 × C3 = 6 → teste de ciclos de abrir e fechar."', cuidado: 'R 6 ou 9 exige ação e teste antes do G3.' },
  b4_tipo: { titulo: 'Produto ou Processo', serve: 'Produto = falha no motorhome do cliente. Processo = falha na fabricação ou montagem.', exemplo: '"Beliche não passa na porta durante a montagem" = Processo.', cuidado: 'Na dúvida: se o cliente sente, é Produto.' },
  b4_risco: { titulo: 'Risco', serve: 'O tipo de risco. Escolha da lista ou digite outro.', exemplo: 'Ruído e rangido.', cuidado: 'A lista ajuda a lembrar o que costuma dar problema.' },
  b4_oque: { titulo: 'O que pode acontecer', serve: 'A falha concreta, como o cliente ou a linha veria.', exemplo: '"Mola da pia rangendo ao abrir e fechar."', cuidado: 'Descreva a falha, não a causa.' },
  b4_g: { titulo: 'Gravidade (G)', serve: 'Quão grave é se acontecer.', exemplo: '1 incômodo · 2 reclamação ou retrabalho · 3 segurança ou dano grave.', cuidado: 'Tudo que envolve gás, elétrica ou estrutura tende a ser 3.' },
  b4_c: { titulo: 'Chance (C)', serve: 'Quão provável é acontecer.', exemplo: '1 rara · 2 pode acontecer · 3 vai acontecer.', cuidado: 'Se já aconteceu em outro modelo, é 3.' },
  b4_r: { titulo: 'R = G × C', serve: 'Calculado sozinho. 1 a 2 = baixo, 3 a 4 = médio, 6 ou 9 = alto.', exemplo: 'G2 × C3 = 6 (alto).', cuidado: 'R 6 ou 9 exige ação e teste antes do G3.' },
  b4_evitar: { titulo: 'Como evitar', serve: 'A ação de projeto ou de processo que reduz o risco.', exemplo: '"Trocar a mola e incluir bucha de nylon."', cuidado: 'Se a ação gera trabalho, registre também no bloco 5.' },
  b4_testar: { titulo: 'Como testar', serve: 'Como provar que a ação funcionou.', exemplo: '"Ensaio de 5.000 ciclos de abrir e fechar."', cuidado: 'Prefira teste em uso real e rodagem.' },
  b4_rdepois: { titulo: 'R depois', serve: 'O novo R, depois da ação e do teste.', exemplo: 'Antes 6 → depois 2.', cuidado: 'Para o G3, todo risco alto precisa ficar abaixo de 6.' },

  // ---------- Bloco 5 ----------
  b5: { titulo: 'Bloco 5 · Plano de ação', serve: 'O que fazer (comece com verbo), quem, prazo, status.', exemplo: '"Desenhar os layouts Beliche e Ampliada · Arthur · 30/06 · Feito".', cuidado: 'Uma ação, um responsável.' },
  b5_oque: { titulo: 'O que fazer', serve: 'A ação, começando com verbo.', exemplo: '"Alongar o chassi em 700 mm."', cuidado: '"Chassi" sozinho não é ação.' },
  b5_quem: { titulo: 'Quem', serve: 'Uma pessoa responsável pela ação.', exemplo: 'Marcos.', cuidado: 'Uma ação, um responsável. "Equipe" não vale.' },
  b5_prazo: { titulo: 'Prazo da ação', serve: 'Até quando a ação deve estar feita.', exemplo: '30/01/2027.', cuidado: 'Sem prazo, a ação não conta para o G2.' },
  b5_status: { titulo: 'Status da ação', serve: 'A fazer · Em andamento · Aguardando terceiros · Feito. É o mesmo status do cartão no Kanban de tarefas.', exemplo: 'Em andamento.', cuidado: 'Mudou aqui, muda no Kanban; mudou no Kanban, muda aqui.' },
  b5_kanban: { titulo: 'Ações no Kanban', serve: 'Cada ação do bloco 5 é uma tarefa no Kanban de tarefas. Abre o Kanban mostrando só as tarefas deste projeto.', exemplo: 'O Marcos arrasta a tarefa para "Feito" no Kanban e a ação aparece como Feito aqui.', cuidado: 'Tarefa criada no Kanban com este projeto escolhido também aparece aqui.' },

  // ---------- Kanban de tarefas ----------
  tTitulo: { titulo: 'O que fazer', serve: 'A tarefa, começando com verbo. É o único campo obrigatório: os outros já vêm preenchidos.', exemplo: '"Ajustar desenho do bagageiro 7.5" ou "Responder dúvida da linha B sobre o quebra-vento".', cuidado: 'Depois de digitar, aperte Enter: a tarefa é criada e o cursor fica pronto para a próxima.' },
  tQuem: { titulo: 'Quem', serve: 'Uma pessoa responsável pela tarefa.', exemplo: 'Gustavo.', cuidado: 'O aplicativo lembra o último nome usado, para criar várias tarefas seguidas.' },
  tProjeto: { titulo: 'Projeto', serve: 'Liga a tarefa a um projeto do Mural. Ela passa a aparecer no bloco 5 (Plano de ação) da folha.', exemplo: '"PP-2026-002 · Pia dobrável sem rangido". Dúvida da linha, ajuste de desenho, atendimento: "Rotina/Suporte".', cuidado: 'Se a tarefa cresceu e envolve várias pessoas e semanas, talvez seja um projeto: crie no Mural de projetos.' },
  tPrazo: { titulo: 'Prazo', serve: 'Até quando a tarefa deve estar feita. Vem sugerido para daqui a 7 dias.', exemplo: 'Mude para a data real quando souber.', cuidado: 'Sem prazo nada fica atrasado, e as tarefas paradas somem na fila (83% das abertas no Jira não tinham prazo).' },
  tCategoria: { titulo: 'Categoria', serve: 'Que tipo de trabalho é. Serve para os indicadores (quanto tempo vai para cada coisa).', exemplo: 'Qualidade e reclamação · Pedido especial · Desenho e ajuste · Suporte à linha · Melhoria · P&D e testes.', cuidado: 'Lista tirada do que a equipe faz hoje no Jira. Pode escolher depois.' },
  tPrioridade: { titulo: 'Cor (prioridade)', serve: 'Em "Automática", a cor vem sozinha: do tema de qualidade (nota Segurança × Impacto × Frequência) ou azul, se for pedido especial. Escolha outra cor só se precisar.', exemplo: 'Tarefa avulsa sem tema = sem cor. Se for urgente, escolha Vermelho: o cartão mostra a mão (✋) para lembrar que foi escolhida à mão.', cuidado: 'Se tudo for vermelho, nada é. Use pouco.' },
  tCriar: { titulo: 'Criar tarefa', serve: 'Cria a tarefa na coluna "A fazer". Atalho: Enter no campo "O que fazer".', exemplo: 'Digite, Enter, digite a próxima, Enter...', cuidado: 'Leva menos de 15 segundos. Detalhes podem ser postos depois, tocando no cartão.' },
  tJaFiz: { titulo: 'Já fiz', serve: 'Registra uma tarefa que já foi feita, direto na coluna "Feito".', exemplo: '"Imprimir desenhos dos tanques para a solda", feito agora há pouco.', cuidado: 'Serve para o trabalho aparecer nos indicadores sem passar pelas colunas.' },
  tStatus: { titulo: 'Status', serve: 'Em que pé está a tarefa. Toque num botão para mudar. No computador, também dá para arrastar o cartão entre as colunas.', exemplo: 'Em andamento → Aguardando terceiros quando depende do fornecedor.', cuidado: 'Ao mudar para "Aguardando terceiros", anote de quem depende.' },
  tAguardando: { titulo: 'Aguardando quem ou o quê?', serve: 'De quem a tarefa depende para andar. Aparece no cartão.', exemplo: '"Fornecedor da borracha: amostra" ou "Rafael (Pós-Vendas): lista de carros".', cuidado: 'Depois de 15 dias esperando, o cartão avisa para cobrar.' },
  tObs: { titulo: 'Observações', serve: 'Detalhes, combinados e links (pasta, foto, desenho).', exemplo: '"Foto do problema na pasta do carro 1192."', cuidado: 'Coisa grande demais para uma tarefa? Talvez seja um projeto.' },
  tHistorico: { titulo: 'Histórico da tarefa', serve: 'O aplicativo anota sozinho quem mudou o quê e quando. As suas anotações aparecem aqui também.', exemplo: '"Marc0s · Mudou de A fazer para Em andamento".', cuidado: 'Nada aqui é apagado: é a memória da tarefa.' },
  cAnotar: { titulo: 'Anotar', serve: 'Uma frase curta sobre o que foi feito. Entra no histórico com data, hora e seu nome, e nunca apaga a anterior.', exemplo: '"Liguei para o fornecedor, amostra chega sexta".', cuidado: 'Anotar conta como movimento: a tarefa deixa de ficar "parada".' },
  cPegar: { titulo: 'Pegar para mim · Passar para', serve: 'Todos veem as tarefas de todos. Pegue uma tarefa para ajudar, ou passe para quem pode resolver.', exemplo: 'Passar para o colega da elétrica, com o motivo.', cuidado: 'A troca fica no histórico, com quem passou e para quem.' },
  cUrgente: { titulo: 'Urgente', serve: 'Para o que não pode esperar: linha parada, risco de segurança, cliente esperando o carro.', exemplo: 'Urgentes aparecem no topo do Kanban e numa faixa própria.', cuidado: 'No máximo 2 por pessoa. Se tudo é urgente, nada é.' },
  cNatureza: { titulo: 'Impacto principal', serve: 'Desempata a ordem das tarefas de mesma cor, pela hierarquia da empresa.', exemplo: 'Segurança > Qualidade > Entrega > Custo.', cuidado: 'Escolha só o impacto mais forte.' },
  cTriagem: { titulo: 'Tarefa ou projeto?', serve: 'Quatro perguntas de sim ou não. Um SIM sugere transformar a tarefa em projeto (Folha A3).', exemplo: 'Pedido especial que pede desenho de fabricação vira projeto.', cuidado: 'Quem decide é a pessoa. O botão "Virar projeto agora" leva a tarefa para o bloco 5 sem perder o histórico.' },
  tfUrgentes: { titulo: 'Urgentes', serve: 'Mostra só as tarefas marcadas como urgentes.', exemplo: 'Para a conversa rápida do começo do dia.', cuidado: 'Urgentes já aparecem no topo de cada coluna.' },
  tFiltroQuem: { titulo: 'Filtro: quem', serve: 'Mostra só as tarefas de uma pessoa.', exemplo: 'Gustavo vê só as dele na reunião diária.', cuidado: 'Lembre de voltar para "Todos" para ver o quadro inteiro.' },
  tFiltroProjeto: { titulo: 'Filtro: projeto', serve: 'Mostra só as tarefas de um projeto, ou só as de Rotina/Suporte.', exemplo: 'PP-2026-001: o plano de ação do 8.9 em forma de quadro.', cuidado: 'A folha de cada projeto tem um link que já abre o Kanban filtrado.' },
  tBusca: { titulo: 'Buscar', serve: 'Procura uma palavra no texto, no nome, na categoria e nas observações.', exemplo: '"porta", "7.5", "fornecedor".', cuidado: 'Não diferencia acentos nem maiúsculas.' },
  tTema: { titulo: 'Tema de qualidade', serve: 'Liga a tarefa a um tema da priorização (ex.: Infiltrações). A tarefa herda a cor e a nota do tema e sobe ou desce junto quando o comitê muda a nota.', exemplo: '"Testar a fita 3M na caixa de água" → Infiltrações (nota 9, laranja).', cuidado: 'Em "Automático pelo texto", o aplicativo procura as palavras-chave do tema no texto da tarefa. Confira e mude se não for o tema certo.' },
  tFiltroTema: { titulo: 'Filtro: tema', serve: 'Mostra só as tarefas de um tema de qualidade. Substitui a aba do tema na planilha do Plano de Ação.', exemplo: 'Na reunião de qualidade: tema Sapatas hidráulicas.', cuidado: 'Tarefa de projeto com tema também aparece aqui.' },
  tfAtrasadas: { titulo: 'Atrasadas', serve: 'Só as tarefas com prazo vencido que ainda não estão feitas.', exemplo: 'Junte com o seu nome no filtro Quem: "o que eu devo".', cuidado: 'Pode combinar com os outros botões.' },
  tfSemana: { titulo: 'Vencem esta semana', serve: 'Tarefas com prazo de hoje até domingo.', exemplo: 'Use na segunda-feira para planejar a semana.', cuidado: 'Atrasadas não entram aqui: use o botão Atrasadas.' },
  tfPrioritarias: { titulo: 'Prioritárias', serve: 'Só as tarefas vermelhas e laranjas.', exemplo: 'Sapatas e Gerador (vermelho) e Infiltrações (laranja).', cuidado: 'A cor vem do tema; mude as notas na tela Prioridades.' },
  tfPedidos: { titulo: 'Pedidos especiais', serve: 'Pedidos de clientes fora do catálogo (cor azul).', exemplo: 'Respostas ao Comercial que vencem em 3 dias úteis.', cuidado: 'Pedido que se repete 3 vezes vira Melhoria.' },
  tfParadas: { titulo: 'Paradas', serve: 'Tarefas sem nenhuma mudança há mais de 15 dias.', exemplo: 'Use na revisão semanal para destravar.', cuidado: 'Ou anda, ou ganha prazo novo, ou é excluída.' },
  tfAguardando: { titulo: 'Aguardando terceiros', serve: 'Tarefas que dependem de fornecedor ou de outro setor.', exemplo: 'Lista de quem cobrar na semana.', cuidado: 'Anote de quem depende no campo "Aguardando quem ou o quê?".' },
  tfSemPrazo: { titulo: 'Sem prazo', serve: 'Tarefas abertas sem data.', exemplo: 'Na revisão semanal, dê um prazo ou exclua.', cuidado: 'Sem prazo, nada fica atrasado e a tarefa some na fila.' },
  tMesesAnteriores: { titulo: 'Meses anteriores', serve: 'As tarefas feitas ficam numa coluna por mês de conclusão. Na tela aparece o mês atual; os anteriores ficam à direita.', exemplo: 'Clique aqui ou role o quadro para a direita.', cuidado: 'Com o filtro Quem, cada um vê só as suas concluídas de cada mês.' },
  tParecidas: { titulo: 'Parecidas já concluídas', serve: 'O aplicativo compara as palavras da tarefa com as tarefas já feitas e mostra as mais parecidas, com o comentário de cada uma.', exemplo: 'Pedido de suporte na tulha do gerador → mostra o suporte do galão já feito em outubro.', cuidado: 'O link abre a tarefa concluída numa nova guia. É só uma sugestão: confira se serve.' },
  'tCol-feito': { titulo: 'Feito', serve: 'Tarefas concluídas, uma coluna por mês de conclusão. O número no alto é o total entregue no mês.', exemplo: 'Feito · dez/2026 (12).', cuidado: 'Nada é apagado: tudo conta para os indicadores.' },
  temaProjeto: { titulo: 'Tema de qualidade', serve: 'Liga o projeto a um tema da priorização. Todas as tarefas do projeto herdam a cor do tema.', exemplo: 'Passa-fio estanque → Infiltrações.', cuidado: 'Uma tarefa pode ter outro tema escolhido no painel dela.' },
  temaNovo: { titulo: 'Novo tema', serve: 'Cria um tema de qualidade novo.', exemplo: 'Escada elétrica (candidato à repriorização).', cuidado: 'Dê a nota na reunião de priorização, com dados de frequência.' },
  cicloNovo: { titulo: 'Novo ciclo', serve: 'Guarda as notas atuais no histórico e começa um ciclo novo de até 90 dias.', exemplo: 'Ciclo 2 · reunião de março/2027.', cuidado: 'Depois de começar, mude Segurança, Impacto e Frequência dos temas.' },
  legendaCores: { titulo: 'Cores', serve: 'Vermelho: nota 18 a 27 ou Segurança alta · Laranja: 9 a 12 · Amarelo: 4 a 8 · Sem cor: 1 a 3 ou sem nota · Azul: pedido especial.', exemplo: 'Vazamento de gás: Segurança alta = vermelho, mesmo se for raro.', cuidado: 'No Kanban, vermelho fica no topo.' },
  temaNome: { titulo: 'Tema', serve: 'Problema de qualidade priorizado pelo comitê.', exemplo: 'Infiltrações.', cuidado: 'Nome curto que todos entendam.' },
  temaS: { titulo: 'Segurança', serve: 'Risco à segurança do usuário: Baixo 1, Médio 2, Alto 3.', exemplo: 'Vazamento de gás = Alto.', cuidado: 'Segurança alta deixa o tema vermelho, qualquer que seja a nota.' },
  temaI: { titulo: 'Impacto no cliente', serve: 'Quanto incomoda o cliente: Baixo 1, Médio 2, Alto 3.', exemplo: 'Infiltração no teto = Alto (insatisfação máxima, sem risco à segurança).', cuidado: 'Pense no cliente, não no custo para a fábrica.' },
  temaF: { titulo: 'Frequência', serve: 'Falha pontual ou problema crônico: Baixo 1, Médio 2, Alto 3.', exemplo: 'Vem do Pareto das ordens de serviço do Pós-Vendas.', cuidado: 'Use dados sempre que houver.' },
  temaNota: { titulo: 'Nota', serve: 'Segurança × Impacto × Frequência, de 1 a 27. Calculada sozinha.', exemplo: 'Sapatas: 3 × 3 × 2 = 18.', cuidado: 'Empate de cor: a nota maior vem primeiro no Kanban.' },
  temaTarefas: { titulo: 'Tarefas do tema', serve: 'Quantas tarefas abertas e feitas o tema tem, e o progresso (feitas ÷ total).', exemplo: 'Clique em "abertas" para ver o Kanban só deste tema.', cuidado: 'Substitui a coluna PROGRESSO da planilha, que era estimada à mão.' },
  temaPalavras: { titulo: 'Palavras-chave', serve: 'Palavras que ligam uma tarefa nova ao tema automaticamente.', exemplo: 'Infiltrações: claraboia, calha, estanqueidade.', cuidado: 'Separe por vírgula. Palavra curta demais liga tarefas erradas.' },
  temaAtivo: { titulo: 'Situação', serve: 'Desmarque quando o tema for resolvido. As tarefas dele ficam sem cor, mas o histórico continua.', exemplo: 'Tema resolvido e padronizado.', cuidado: 'Pode reativar a qualquer momento.' },
  ciclosHist: { titulo: 'Ciclos anteriores', serve: 'As notas de cada ciclo, para comparar antes e depois.', exemplo: 'Ciclo 1 · 04/12/2026: Sapatas (18), Gerador (18)...', cuidado: 'Guardado sozinho ao começar um ciclo novo.' },
  tAnotar: { titulo: 'Anotar para depois', serve: 'Joga o texto na caixa de entrada sem decidir quem, prazo ou tema. É o "capturar" do GTD: tirar da cabeça em 5 segundos.', exemplo: 'Na linha, alguém comenta um ruído: anote e siga.', cuidado: 'Esvazie a caixa todo dia: cada item vira tarefa, "Já fiz", "Algum dia" ou é excluído.' },
  caixaEntrada: { titulo: 'Caixa de entrada', serve: 'O que foi anotado e ainda não foi decidido.', exemplo: '"Virar tarefa" leva o texto para o formulário de cima.', cuidado: 'Leva menos de 2 minutos? Faça e clique em "Já fiz": conta no painel.' },
  algumDia: { titulo: 'Algum dia / talvez', serve: 'Ideias que não são para agora. Ficam guardadas sem poluir o Kanban.', exemplo: 'Bancada para testar o sistema elétrico completo.', cuidado: 'Na revisão semanal, veja se alguma já pode virar tarefa. Contam como inovações no painel.' },
  tDepende: { titulo: 'Só começa depois de', serve: 'Liga a tarefa a outra que precisa terminar antes. Enquanto isso, ela fica em "Depois" e não aparece no Kanban.', exemplo: '"Atualizar a instrução de montagem" depois de "Pesar o protótipo".', cuidado: 'Quando a anterior for feita, esta aparece sozinha em "A fazer" e o aviso mostra o responsável.' },
  replanejar: { titulo: 'Replanejar', serve: 'Muda o plano sem apagar a história. Substituir: cancela esta e cria outra no lugar. Dividir: cria a segunda parte, que vem depois. Promover: a tarefa vira projeto com Folha A3. Cancelar: pede o motivo.', exemplo: 'O teste da borracha falhou: substitua por "Testar a borracha de silicone".', cuidado: 'Nada some: tarefa cancelada fica riscada no bloco 5 e no histórico, para as lições aprendidas.' },
  tfDepois: { titulo: 'Depois', serve: 'Mostra só as tarefas que esperam outra terminar (próximas ações do projeto que ainda não estão liberadas).', exemplo: 'Ver o que vem a seguir no 8.9.', cuidado: 'Sem este botão, o Kanban mostra só o que já pode ser feito.' },
  b5_replanejar: { titulo: 'Depende de, replanejar', serve: 'Abre o painel da ação para dizer de qual ação ela depende e para cancelar, substituir ou dividir.', exemplo: 'A ação 2 só começa depois da ação 1.', cuidado: 'Ação em "Depois" aparece com fundo azul claro; cancelada aparece riscada.' },
  b5_progresso: { titulo: 'Progresso do plano', serve: 'Ações feitas ÷ ações do plano, sem contar as canceladas. Calculado sozinho.', exemplo: '3 de 5 ações feitas (60%).', cuidado: 'Não é preciso estimar o progresso à mão.' },
  alertaSemAcao: { titulo: 'Sem próxima ação', serve: 'O projeto está aberto, mas não tem nenhuma tarefa que possa ser feita agora. No GTD, é o sinal de projeto parado.', exemplo: 'Todas as ações estão feitas, mas o G4 ainda não foi aprovado.', cuidado: 'Crie a próxima ação no bloco 5, mesmo que pequena: "Marcar reunião do G4".' },
  painelNumeros: { titulo: 'Números do mês', serve: 'Entregas do mês escolhido e a situação de agora, contadas sozinhas a partir do Kanban e dos projetos.', exemplo: 'Tarefas entregues = tarefas na coluna "Feito" do mês.', cuidado: 'Tarefa feita e não registrada não aparece: use "Já fiz" até para as pequenas.' },
  painelPriorizacao: { titulo: 'Tarefas feitas x Priorização', serve: 'Mostra em que cor foi o esforço do mês: temas vermelhos e laranjas, pedidos especiais (azul) ou rotina (sem cor).', exemplo: '60% em vermelho e laranja = o tempo foi para os problemas escolhidos pelo comitê.', cuidado: 'Rotina é trabalho real e necessário. O número serve para conversar com dados, não para cobrar.' },
  painelPareto: { titulo: 'Pareto dos temas', serve: 'Tarefas feitas em cada tema desde o início do ciclo, ao lado da nota do tema.', exemplo: 'Nota 18 com 0 feitas = tema prioritário parado.', cuidado: 'Conta só tarefas ligadas a temas (direto ou pelo projeto).' },
  painelCarga: { titulo: 'Carga por pessoa', serve: 'Tarefas abertas de cada pessoa que já podem ser feitas. Tarefa com dois responsáveis conta para os dois.', exemplo: 'Quem tem mais de 3 em andamento aparece em vermelho.', cuidado: 'Pela Teoria das Restrições, o gargalo define o ritmo do setor: redistribua antes de cobrar.' },
  painelEntregas: { titulo: 'Entregas por mês', serve: 'Tarefas concluídas em cada um dos últimos 6 meses.', exemplo: 'Mostra a tendência para a Direção.', cuidado: 'Os primeiros 90 dias são linha de base.' },
  painelResultado: { titulo: 'Reclamações e checklist', serve: 'Os indicadores de resultado do Projeto Qualidade de Produto, copiados do Power BI 1 vez por mês.', exemplo: 'Reclamações por carro até 30 dias.', cuidado: 'Escolha o mês no alto da tela antes de digitar.' },
  painelTelaCheia: { titulo: 'Tela cheia', serve: 'Mostra o painel na tela inteira, para TV ou reunião.', exemplo: 'Reunião mensal com a Direção.', cuidado: 'Esc sai da tela cheia.' },
  revisaoSemanal: { titulo: 'Revisão semanal', serve: 'Roteiro de 15 minutos para deixar a lista confiável: esvaziar a caixa de entrada, resolver atrasadas, paradas, sem prazo, cobrar terceiros e dar próxima ação aos projetos.', exemplo: 'Toda sexta antes do almoço, cada um com o seu nome.', cuidado: 'Se passar 7 dias sem revisão, o Kanban mostra uma faixa azul para a pessoa do filtro.' },
  limiteAndamento: { titulo: 'Limite em andamento', serve: 'No máximo 3 tarefas em andamento por pessoa. Menos coisas ao mesmo tempo = mais entregas (Teoria das Restrições).', exemplo: 'Ao arrastar a 4ª tarefa para "Em andamento", aparece um aviso.', cuidado: 'É só um aviso: o aplicativo não bloqueia.' },
  tAlertaPrazo: { titulo: 'Prazo vencido', serve: 'A data do prazo já passou e a tarefa não está feita.', exemplo: 'Prazo 10/12, hoje 16/12.', cuidado: 'Atualize o prazo ou mude o status. Prazo vencido sem explicação some da confiança do quadro.' },
  tAlertaParada: { titulo: 'Tarefa parada', serve: 'Ninguém mexeu na tarefa há mais de 15 dias.', exemplo: 'No Jira, 73 itens estavam parados há mais de 30 dias.', cuidado: 'Ou anda, ou volta para A fazer com prazo novo, ou é excluída.' },
  'tCol-a-fazer': { titulo: 'A fazer', serve: 'Tarefas combinadas que ainda não começaram.', exemplo: 'A tarefa criada agora entra aqui.', cuidado: 'As vermelhas ficam no topo.' },
  'tCol-em-andamento': { titulo: 'Em andamento', serve: 'Tarefas que alguém está fazendo agora.', exemplo: 'Desenho sendo ajustado.', cuidado: 'Muitas tarefas em andamento por pessoa = nada termina.' },
  'tCol-aguardando-terceiros': { titulo: 'Aguardando terceiros', serve: 'Tarefas paradas porque dependem de alguém de fora da Engenharia ou de outra área.', exemplo: 'Amostra do fornecedor, resposta do Comercial, carro na linha.', cuidado: 'Escreva no cartão de quem depende, para saber quem cobrar.' },

  // ---------- Bloco 6 ----------
  b6: { titulo: 'Bloco 6 · Protótipo e testes', serve: 'Protótipo identificado na linha? Tempo extra planejado? Um teste para cada risco alto, com resultado.', exemplo: '"Risco 3 · Ensaio de 5.000 ciclos · rangido voltou após 1.200 ciclos · Não passou".', cuidado: 'Teste que não passou volta ao bloco 5 com ação nova.' },
  b6_identificado: { titulo: 'Protótipo identificado na linha?', serve: 'O carro protótipo tem identificação visível para a produção.', exemplo: 'Placa "PROTÓTIPO PP-2026-001" no para-brisa.', cuidado: 'Sem identificação, a linha pode montar do jeito antigo.' },
  b6_tempo: { titulo: 'Tempo extra planejado?', serve: 'A produção sabe que o protótipo leva mais tempo e planejou isso.', exemplo: '+1 dia na estação de mobiliário.', cuidado: 'Combine com Processos antes de o carro entrar na linha.' },
  b6_riscoN: { titulo: 'Risco nº', serve: 'Qual risco do bloco 4 este teste verifica.', exemplo: 'Risco 3 · Ruído e rangido.', cuidado: 'Todo risco com R 6 ou 9 precisa de pelo menos um teste.' },
  b6_teste: { titulo: 'Teste', serve: 'O que foi feito para testar.', exemplo: '"Rodagem de 2.000 km em estrada de terra."', cuidado: 'Prefira uso real e rodagem a teste de bancada.' },
  b6_resultado: { titulo: 'Resultado', serve: 'O que aconteceu no teste, com números se tiver.', exemplo: '"Sem afrouxamento após 2.000 km."', cuidado: 'Registre também os resultados ruins.' },
  b6_passou: { titulo: 'Passou?', serve: 'Sim · Não · Em teste.', exemplo: 'Não.', cuidado: 'Se não passou: ação nova no bloco 5 e repetir o teste.' },

  // ---------- Bloco 7 ----------
  b7: { titulo: 'Bloco 7 · Industrialização e liberação', serve: '10 itens: Desenhos e programas CNC liberados · Lista de materiais e compras · Gabaritos e dispositivos · Tempos e pessoas por etapa · Instrução de montagem · Treinamento da linha · Alteração registrada e comunicada · Comercial informado (catálogo e preço) · Pós-Vendas informado · Homologação verificada.', exemplo: '"Treinamento da linha: OK".', cuidado: 'G4 só com tudo OK ou Não se aplica.' },
  b7_item: { titulo: 'Item de liberação', serve: 'Marque OK quando estiver pronto, ou Não se aplica.', exemplo: 'Homologação verificada: Não se aplica (não muda dimensões).', cuidado: 'G4 só com tudo OK ou Não se aplica.' },

  // ---------- Bloco 8 ----------
  b8: { titulo: 'Bloco 8 · Acompanhamento e lições', serve: 'Primeiros carros (nº de série), reclamações em 30 e 180 dias, lições aprendidas.', exemplo: '"Carros 0412, 0415 e 0419 · 0 reclamações em 30 dias".', cuidado: 'É este bloco que faz a empresa aprender.' },
  b8_primeiros: { titulo: 'Primeiros carros', serve: 'Números de série dos primeiros carros com a mudança.', exemplo: '0412, 0415, 0419.', cuidado: 'São estes carros que o Pós-Vendas vai acompanhar.' },
  b8_rec30: { titulo: 'Reclamações em 30 dias', serve: 'Quantas reclamações e quais, no primeiro mês.', exemplo: '"0".', cuidado: 'Pergunte ao Pós-Vendas, não espere chegar.' },
  b8_rec180: { titulo: 'Reclamações em 180 dias', serve: 'Quantas reclamações e quais, em 6 meses.', exemplo: '"1: batente solto, trocado na garantia".', cuidado: 'Registre mesmo se for zero.' },
  b8_licoes: { titulo: 'Lições aprendidas', serve: 'O que faríamos diferente da próxima vez.', exemplo: '"Testar o giro com a TV montada antes de liberar o gabarito."', cuidado: 'É este campo que faz a empresa aprender.' },
  b8_riscos: { titulo: 'Riscos atualizados?', serve: 'A lista de riscos sugeridos foi atualizada com o que aprendemos.', exemplo: 'Novo risco: "Batente de borracha solta com vibração".', cuidado: 'Assim o próximo projeto já começa sabendo.' },
  b8_guia: { titulo: 'Guia atualizado?', serve: 'O guia de projeto da Engenharia foi atualizado.', exemplo: 'Nova regra: suporte de TV sempre com trava.', cuidado: 'Só marque depois de atualizar de fato.' },
  b8_encerrado: { titulo: 'Encerrado em', serve: 'Data em que o projeto foi encerrado.', exemplo: '30/11/2026.', cuidado: 'Encerre depois dos 180 dias de acompanhamento.' }
};

// Riscos sugeridos (lista no campo Risco do bloco 4; pode digitar outro)
const RISCOS_SUGERIDOS = [
  'Infiltração', 'Ruído e rangido', 'Vibração e afrouxamento na estrada', 'Peso e distribuição de carga',
  'Elétrica', 'Gás', 'Medidas do corpo e conforto', 'Facilidade de uso pelo cliente',
  'Acesso para manutenção', 'Fabricação com o que a fábrica tem', 'Montagem na linha', 'Custo',
  'Fornecedor', 'Homologação e legislação'
];

// Bloco 7: os 10 itens de industrialização e liberação [chave, texto]
const ITENS_B7 = [
  ['desenhos', 'Desenhos e programas CNC liberados'],
  ['materiais', 'Lista de materiais e compras'],
  ['gabaritos', 'Gabaritos e dispositivos'],
  ['tempos', 'Tempos e pessoas por etapa'],
  ['instrucao', 'Instrução de montagem'],
  ['treinamento', 'Treinamento da linha'],
  ['alteracao', 'Alteração registrada e comunicada'],
  ['comercial', 'Comercial informado (catálogo e preço)'],
  ['posvendas', 'Pós-Vendas informado'],
  ['homologacao', 'Homologação verificada']
];
