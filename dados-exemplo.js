// dados-exemplo.js — 5 projetos de exemplo carregados na primeira vez
// (e ao clicar em "Restaurar dados de exemplo").
// Datas relativas a hoje são calculadas na hora, para o contador e o prazo vencido funcionarem.

function criarDadosExemplo() {
  const rel = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); return isoDe(d); };
  const agora = (diasAtras, hora = '10:00') => { const d = new Date(); d.setDate(d.getDate() - diasAtras); const [h, m] = hora.split(':'); d.setHours(+h, +m, 0, 0); return d.toISOString(); };
  const etapas = (atual, concluirAtual = false) => ETAPAS.map((_, i) => ({
    status: i < atual ? 'Concluída' : i === atual ? (concluirAtual ? 'Concluída' : 'Em andamento') : 'Não iniciada',
    data: ''
  }));
  const gate = (status, por = '', data = '', comentario = '') => ({ status, aprovadoPor: por, data, comentario });
  const b7 = (valor) => Object.fromEntries(ITENS_B7.map(([k]) => [k, valor]));
  const novo = (campos) => Object.assign(projetoVazio(), { exemplo: true }, campos);

  // 1 ---------------------------------------------------------------
  const p1 = novo({
    numero: 'PP-2026-001',
    nome: 'Modelo 8.9: versões Beliche e Ampliada',
    tipo: 'Modelo novo', origem: 'Comercial',
    inicio: '2026-03-02', prazo: '2027-04-15', metaTexto: 'Expo Motorhome 2027',
    responsavel: 'André', modelos: 'SI 8.9 Beliche · SI 8.9 Ampliada',
    equipe: { estruturaEletrica: 'André', carroceriaComponentes: 'Marcos', mobiliario: 'Gustavo', visual: 'Arthur', processos: '' },
    etapaAtual: 3, etapas: etapas(3),
    gates: [
      gate('Aprovado', 'Direção e Comercial', '2026-05-20', 'Aprovado na reunião de Direção. Visual do 3D aprovado pelo Comercial.'),
      gate('Aprovado', 'Eng. de Produto e Processos', '2026-09-10', 'Chassi alongado validado com o fabricante.'),
      gate('Pendente'), gate('Pendente')
    ],
    b1_porque: 'Na feira de 2025, um cliente queria um SI para a família, com dois filhos pré-adolescentes. No 8.5 só a cama traseira fica sempre pronta: a alcova pede escada que atrapalha a cabine, e a cama da dinete dá trabalho e bloqueia a sala. O Comercial somou uma demanda antiga: ambientes maiores.',
    b2_requisitos: [
      { requisito: 'Dormir 4 pessoas com camas sempre prontas', meta: '4 camas fixas: casal + 2 beliches', atingiu: '', obs: '' },
      { requisito: 'Comprimento total', meta: 'O menor possível com beliche (máx. 8,9 m)', atingiu: '', obs: '' },
      { requisito: 'Beliche para pré-adolescentes', meta: 'Cama de 1,90 m × 0,70 m', atingiu: '', obs: '' },
      { requisito: 'Peso por eixo', meta: 'Dentro do limite do chassi com tanques cheios', atingiu: '', obs: '' }
    ],
    b3_opcoes: [
      { opcao: 'Beliche dentro do 8.5', pros: 'Sem carroceria nova; custo baixo', contras: 'Beliche de 1,70 m; sala fica apertada', escolhida: false },
      { opcao: 'Carroceria de 8,9 m com beliche', pros: 'Camas sempre prontas; atende a família', contras: 'Chassi alongado; mais peso', escolhida: true },
      { opcao: '8.9 com ambientes ampliados', pros: 'Atende a demanda antiga do Comercial; mesma carroceria', contras: 'Duas versões para industrializar', escolhida: true }
    ],
    b4_riscos: [
      { tipo: 'Produto', risco: 'Vibração e afrouxamento na estrada', oQuePodeAcontecer: 'Cardans alongados vibram e afrouxam na estrada', g: 3, c: 2, comoEvitar: 'Mancal intermediário e balanceamento do cardan', comoTestar: 'Rodagem de 2.000 km com medição de vibração', rDepois: 3 },
      { tipo: 'Produto', risco: 'Peso e distribuição de carga', oQuePodeAcontecer: 'Eixo traseiro acima do limite com tanques cheios e passageiros', g: 3, c: 2, comoEvitar: 'Caixas d\'água à frente do eixo traseiro', comoTestar: 'Pesagem por eixo com tanques cheios', rDepois: 3 },
      { tipo: 'Produto', risco: 'Ruído e rangido', oQuePodeAcontecer: 'Mola da pia rangendo ao abrir e fechar', g: 2, c: 3, comoEvitar: 'Trocar a mola e incluir bucha de nylon', comoTestar: 'Ensaio de ciclos de abrir e fechar (5.000 ciclos)', rDepois: null },
      { tipo: 'Processo', risco: 'Montagem na linha', oQuePodeAcontecer: 'Beliche não passa pela porta; montagem fora de sequência', g: 2, c: 3, comoEvitar: 'Beliche em kit montado dentro do carro, com gabarito', comoTestar: 'Montagem piloto cronometrada no protótipo', rDepois: 2 }
    ],
    b5_plano: [
      { oQueFazer: 'Desenhar os layouts Beliche e Ampliada e o 3D do interior', quem: 'Arthur', prazo: '2026-04-30', status: 'Feito' },
      { oQueFazer: 'Alongar o chassi em 700 mm e validar com o fabricante', quem: 'André', prazo: '2026-07-31', status: 'Feito' },
      { oQueFazer: 'Reposicionar as caixas d\'água à frente do eixo', quem: 'André', prazo: '2026-08-15', status: 'Feito' },
      { oQueFazer: 'Programar os painéis CNC da carroceria', quem: 'Marcos', prazo: '2026-10-30', status: 'Feito' },
      { oQueFazer: 'Projetar o suporte de TV sob a beliche', quem: 'Marcos', prazo: '2026-11-15', status: 'Feito' },
      { oQueFazer: 'Detalhar o mobiliário da beliche e da dinete', quem: 'Gustavo', prazo: '2026-11-30', status: 'Feito' },
      { oQueFazer: 'Corrigir a mola da pia (mola nova + bucha de nylon)', quem: 'André', prazo: rel(10), status: 'Em andamento' }
    ],
    b6_prototipo: {
      identificadoNaLinha: true, tempoExtraPlanejado: true,
      testes: [
        { riscoN: 1, teste: 'Rodagem de 2.000 km com medição de vibração', resultado: 'Sem afrouxamento; vibração dentro do limite', passou: 'Sim' },
        { riscoN: 2, teste: 'Pesagem por eixo com tanques cheios', resultado: 'Eixo traseiro em 92% do limite', passou: 'Sim' },
        { riscoN: 3, teste: 'Ensaio de ciclos de abrir e fechar', resultado: 'O rangido voltou após 1.200 ciclos', passou: 'Não' },
        { riscoN: 4, teste: 'Montagem piloto cronometrada', resultado: 'Kit montado em 3h10, dentro da meta', passou: 'Sim' }
      ]
    },
    anexos: [
      { bloco: 3, nome: 'Layouts 8.9 (pasta)', url: 'https://drive.google.com/drive/folders/exemplo-layouts-89', adicionadoPor: 'Engenharia', data: '2026-04-30' },
      { bloco: 6, nome: 'Relatório de rodagem.pdf', url: 'https://drive.google.com/exemplo/relatorio-rodagem.pdf', adicionadoPor: 'Engenharia', data: '2026-11-20' }
    ],
    historico: [
      { quem: 'Engenharia', quando: agora(1, '15:40'), oQue: 'Registrou o resultado do teste do risco 3: não passou' },
      { quem: 'Engenharia', quando: agora(6, '09:15'), oQue: 'Adicionou ação no bloco 5: corrigir a mola da pia' },
      { quem: 'Aprovador', quando: '2026-09-10T14:00:00', oQue: 'Aprovou o G2' },
      { quem: 'Aprovador', quando: '2026-05-20T16:30:00', oQue: 'Aprovou o G1' },
      { quem: 'Engenharia', quando: '2026-03-02T08:30:00', oQue: 'Criou o projeto' }
    ]
  });

  // 2 ---------------------------------------------------------------
  const p2 = novo({
    numero: 'PP-2026-002',
    nome: 'Pia dobrável sem rangido',
    tipo: 'Melhoria', origem: 'Pós-Vendas',
    inicio: '2026-09-14', prazo: rel(-6), metaTexto: 'Entrar na linha antes das férias coletivas',
    responsavel: 'André', modelos: 'SI 7.5 e SI 8.5',
    equipe: { estruturaEletrica: '', carroceriaComponentes: 'Marcos', mobiliario: 'Gustavo', visual: '', processos: '' },
    etapaAtual: 2, etapas: etapas(2),
    gates: [gate('Aprovado', 'Engenharia de Produto', '2026-10-05', 'Melhoria aprovada pela própria Engenharia.'), gate('Pendente'), gate('Pendente'), gate('Pendente')],
    b1_porque: 'O Pós-Vendas recebeu 9 reclamações em 2026 de pia dobrável rangendo ao abrir e fechar, nos modelos 7.5 e 8.5. O cliente percebe logo na entrega e acha que o carro está mal montado.',
    b2_requisitos: [
      { requisito: 'Sem ruído ao abrir e fechar', meta: 'Nenhum rangido em 5.000 ciclos', atingiu: '', obs: '' },
      { requisito: 'Mesma furação do móvel atual', meta: 'Troca sem refazer o móvel', atingiu: '', obs: '' }
    ],
    b3_opcoes: [
      { opcao: 'Mola nova com bucha de nylon', pros: 'Barata; mesma furação', contras: 'Precisa de teste de durabilidade', escolhida: true },
      { opcao: 'Dobradiça com amortecedor', pros: 'Fecha suave', contras: 'Cara; muda a furação', escolhida: false }
    ],
    b5_plano: [
      { oQueFazer: 'Comprar amostras de mola e bucha', quem: 'Marcos', prazo: '2026-10-20', status: 'Feito' },
      { oQueFazer: 'Desenhar o suporte da mola nova', quem: 'Gustavo', prazo: '', status: 'Em andamento' }
    ],
    historico: [
      { quem: 'Engenharia', quando: '2026-10-05T11:00:00', oQue: 'Aprovou o G1 (Melhoria)' },
      { quem: 'Engenharia', quando: '2026-09-14T09:00:00', oQue: 'Criou o projeto' }
    ]
  });

  // 3 ---------------------------------------------------------------
  const p3 = novo({
    numero: 'PP-2026-003',
    nome: 'Passa-fio estanque para o teto',
    tipo: 'Melhoria', origem: 'Pós-Vendas',
    inicio: '2026-07-01', prazo: '2027-02-26', metaTexto: 'Carros de março de 2027',
    responsavel: 'André', modelos: 'Todos',
    equipe: { estruturaEletrica: 'André', carroceriaComponentes: 'Marcos', mobiliario: '', visual: '', processos: '' },
    etapaAtual: 3, etapas: etapas(3, true),
    gates: [gate('Aprovado', 'Engenharia de Produto', '2026-07-20'), gate('Aprovado', 'Eng. de Produto e Processos', '2026-09-01'), gate('Pendente'), gate('Pendente')],
    b1_porque: 'O Pós-Vendas registrou infiltração pelo furo do cabo do painel solar no teto em 4 carros em 2026. A água escorre pelo forro e mancha o mobiliário.',
    b2_requisitos: [{ requisito: 'Sem infiltração no passa-fio', meta: '0 gota em 30 min de chuva simulada', atingiu: '', obs: '' }],
    b3_opcoes: [
      { opcao: 'Passa-fio com prensa-cabo e vedação PU', pros: 'Estanque; peça de mercado', contras: 'Um furo a mais na chapa', escolhida: true },
      { opcao: 'Só silicone no furo atual', pros: 'Sem peça nova', contras: 'Resseca em 1 a 2 anos', escolhida: false }
    ],
    b4_riscos: [
      { tipo: 'Produto', risco: 'Infiltração', oQuePodeAcontecer: 'Água entra pelo passa-fio e escorre pelo forro', g: 3, c: 2, comoEvitar: 'Prensa-cabo com vedação PU e cobertura', comoTestar: 'Teste de chuva de 30 min + rodagem', rDepois: 2 }
    ],
    b5_plano: [
      { oQueFazer: 'Especificar o prensa-cabo e a vedação', quem: 'André', prazo: '2026-08-20', status: 'Feito' },
      { oQueFazer: 'Montar o protótipo no carro 0405', quem: 'Marcos', prazo: '2026-10-15', status: 'Feito' }
    ],
    b6_prototipo: {
      identificadoNaLinha: true, tempoExtraPlanejado: true,
      testes: [{ riscoN: 1, teste: 'Teste de chuva de 30 min + 500 km de rodagem', resultado: 'Nenhuma gota no forro', passou: 'Sim' }]
    },
    historico: [
      { quem: 'Engenharia', quando: agora(3, '16:10'), oQue: 'Concluiu a etapa 3 · FMEA e protótipo' },
      { quem: 'Engenharia', quando: '2026-09-01T10:00:00', oQue: 'Aprovou o G2' },
      { quem: 'Engenharia', quando: '2026-07-01T08:00:00', oQue: 'Criou o projeto' }
    ]
  });

  // 4 ---------------------------------------------------------------
  const p4 = novo({
    numero: 'PP-2026-004',
    nome: 'Suporte de TV giratório sob a beliche',
    tipo: 'Melhoria', origem: 'Engenharia',
    inicio: '2026-01-12', prazo: '2026-06-30', metaTexto: 'Carros de julho de 2026',
    responsavel: 'Marcos', modelos: 'SI 8.5 Família',
    equipe: { estruturaEletrica: 'André', carroceriaComponentes: 'Marcos', mobiliario: 'Gustavo', visual: '', processos: '' },
    etapaAtual: 5, etapas: etapas(5, true),
    gates: [
      gate('Aprovado', 'Engenharia de Produto', '2026-02-10'),
      gate('Aprovado', 'Eng. de Produto e Processos', '2026-03-20'),
      gate('Aprovado', 'Eng. de Produto e Qualidade', '2026-05-08'),
      gate('Aprovado', 'Eng. de Produto, Processos, Produção e Comercial', '2026-06-25')
    ],
    b1_porque: 'Nos carros com beliche a TV da sala não é vista da cama de baixo. Clientes pediam uma segunda TV, o que soma custo e peso.',
    b2_requisitos: [
      { requisito: 'TV visível da sala e da beliche', meta: 'Giro de 180°', atingiu: 'Sim', obs: '' },
      { requisito: 'Sem ruído na estrada', meta: 'Trava em 0° e 180°', atingiu: 'Sim', obs: 'Batente de borracha incluído' }
    ],
    b3_opcoes: [
      { opcao: 'Suporte giratório com trava', pros: 'Uma TV só', contras: 'Precisa de trava', escolhida: true },
      { opcao: 'Segunda TV na beliche', pros: 'Simples', contras: 'Custo e peso', escolhida: false }
    ],
    b4_riscos: [
      { tipo: 'Produto', risco: 'Vibração e afrouxamento na estrada', oQuePodeAcontecer: 'Suporte gira sozinho e bate na beliche', g: 2, c: 2, comoEvitar: 'Trava nas duas posições + batente', comoTestar: 'Rodagem de 1.000 km', rDepois: 1 }
    ],
    b5_plano: [{ oQueFazer: 'Projetar o suporte com trava', quem: 'Marcos', prazo: '2026-03-10', status: 'Feito' }],
    b6_prototipo: { identificadoNaLinha: true, tempoExtraPlanejado: true, testes: [{ riscoN: 1, teste: 'Rodagem de 1.000 km', resultado: 'Sem folga nem ruído', passou: 'Sim' }] },
    b7_liberacao: Object.assign(b7('OK'), { homologacao: 'Não se aplica' }),
    b8_acompanhamento: {
      primeirosCarros: '0388, 0391, 0397', reclamacoes30: '0', reclamacoes180: '1: batente solto, trocado na garantia',
      licoes: 'Testar o giro com a TV montada antes de liberar o gabarito. O batente de borracha precisa de cola, não só encaixe.',
      riscosAtualizados: true, guiaAtualizado: true, encerradoEm: '2026-11-30'
    },
    historico: [
      { quem: 'Engenharia', quando: '2026-11-30T17:00:00', oQue: 'Encerrou o projeto' },
      { quem: 'Aprovador', quando: '2026-06-25T15:00:00', oQue: 'Aprovou o G4' }
    ]
  });

  // 5 ---------------------------------------------------------------
  const p5 = novo({
    numero: 'PP-2026-005',
    nome: 'Tomada extra na garagem (cliente)',
    tipo: 'Pedido especial', origem: 'Pedido de cliente',
    inicio: rel(-2), prazo: '2027-02-15', metaTexto: 'Entrega do carro do cliente',
    responsavel: 'Gustavo', modelos: 'SI 8.5 (carro do cliente)',
    equipe: { estruturaEletrica: 'André', carroceriaComponentes: '', mobiliario: 'Gustavo', visual: '', processos: '' },
    etapaAtual: 1, etapas: etapas(1),
    gates: [gate('Pendente'), gate('Pendente'), gate('Pendente'), gate('Pendente')],
    pedidoEspecial: { daParaFazer: 'Sim, usando o circuito da garagem.', qualRisco: '', quantasHoras: '' },
    b1_porque: 'Cliente pediu na compra uma tomada 220 V na garagem para ligar a bicicleta elétrica.',
    b2_requisitos: [{ requisito: 'Tomada 220 V na garagem', meta: '10 A, protegida contra respingos', atingiu: '', obs: '' }],
    b3_opcoes: [{ opcao: 'Derivar do circuito da garagem', pros: 'Fiação curta', contras: 'Precisa conferir a carga do circuito', escolhida: false }],
    historico: [{ quem: 'Engenharia', quando: agora(2, '09:00'), oQue: 'Criou o projeto' }]
  });

  return [p1, p2, p3, p4, p5];
}

// ---------------------------------------------------------------------
// Tarefas de exemplo do Kanban. Títulos e categorias inspirados no que a
// Engenharia registra hoje no Jira (levantamento de 16/12/2026), com foco
// na Qualidade de Produto. Nomes de clientes foram trocados por modelo/carro.
// Devolve as tarefas de Rotina/Suporte e liga as de projeto ao bloco 5
// dos projetos de exemplo que existirem na lista recebida.
// ---------------------------------------------------------------------
function criarTarefasExemplo(projetos) {
  const rel = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); return isoDe(d); };
  const atras = (dias, hora = '09:30') => { const d = new Date(); d.setDate(d.getDate() - dias); const [h, m] = hora.split(':'); d.setHours(+h, +m, 0, 0); return d.toISOString(); };
  // t(texto, quem, status, { prazo, categoria, prioridade, aguardando, obs, criada, mexida, feita })
  const t = (oQueFazer, quem, status, o = {}) => {
    const criada = atras(o.criada ?? 5);
    const mexida = o.mexida === undefined ? criada : atras(o.mexida, '14:00');
    return Object.assign(tarefaVazia(), {
      oQueFazer, quem, status,
      prazo: o.prazo === undefined ? '' : rel(o.prazo),
      categoria: o.categoria || '', prioridade: o.prioridade || '', tema: o.tema || '',
      aguardando: o.aguardando || '', obs: o.obs || '',
      criadaEm: criada, atualizadaEm: status === 'Feito' ? atras(o.feita ?? 0, '08:30') : mexida,
      feitaEm: status === 'Feito' ? atras(o.feita ?? 0, '08:30') : '',
      historico: [{ quem: 'Engenharia', quando: criada, oQue: 'Criou a tarefa' }]
    });
  };

  const rotina = [
    t('Analisar reclamação de infiltração na claraboia da van 7.3', 'André', 'Em andamento',
      { prazo: 2, categoria: 'Qualidade e reclamação', tema: 'infiltracoes', criada: 4, mexida: 1, obs: 'Veio do Pós-Vendas (Rafael). Tema do Plano de Qualidade: Infiltrações.' }),
    t('Verificar parafusos maiores para a roda de liga Iveco', 'André', 'A fazer',
      { prazo: -4, categoria: 'Qualidade e reclamação', prioridade: 'laranja', criada: 20, mexida: 11, obs: 'Cor laranja dada à mão: não há tema para rodas.' }),
    t('Investigar o empenamento das portas dos móveis', 'Gustavo', 'Em andamento',
      { prazo: 6, categoria: 'Qualidade e reclamação', tema: 'portas-moveis', criada: 40, mexida: 21, obs: 'Causa raiz ainda não achada. Se crescer, virar projeto (tema Portas).' }),
    t('Revisar a vedação das portas dos bagageiros com o fornecedor da borracha', 'Arthur', 'Aguardando terceiros',
      { prazo: 9, categoria: 'Fornecedor e compras', tema: 'portas-externas', aguardando: 'Fornecedor da borracha: amostra do perfil novo', criada: 12, mexida: 6 }),
    t('Pedir ao fornecedor de fibra o perfil novo da porta de correr', 'Marcos', 'Aguardando terceiros',
      { prazo: -2, categoria: 'Fornecedor e compras', tema: 'portas-correr', aguardando: 'Fornecedor de fibra: orçamento e prazo', criada: 25, mexida: 18 }),
    t('Rever o latão segmentado do banco Mercedes', 'Marcos', 'A fazer',
      { categoria: 'Melhoria', criada: 44, mexida: 40 }),
    t('Testar a câmera 360 da importadora', 'André', 'Aguardando terceiros',
      { prazo: 12, categoria: 'P&D e testes', aguardando: 'Importadora: entrega da amostra', criada: 8, mexida: 3 }),
    t('Ajustar o recorte da janela da cúpula do 7.5M', 'Gustavo', 'Em andamento',
      { prazo: 3, categoria: 'Desenho e ajuste', criada: 3, mexida: 0 }),
    t('Cadastrar a lingueta das portas dos bagageiros na estrutura', 'Gustavo', 'A fazer',
      { prazo: 5, categoria: 'Cadastro e estrutura', criada: 2 }),
    t('Pedido especial 73M02: tampa rebaixada do gerador para caber cervejeira', 'Gustavo', 'A fazer',
      { prazo: 1, categoria: 'Pedido especial', criada: 1 }),
    t('Responder a dúvida da linha B sobre a fixação do quebra-vento', 'Gustavo', 'Feito',
      { prazo: 0, categoria: 'Suporte à linha', criada: 1, feita: 1 }),
    t('Imprimir os desenhos dos tanques para o setor de solda', 'Gustavo', 'Feito',
      { prazo: 0, categoria: 'Suporte à linha', criada: 0, feita: 0 }),
    t('Atualizar a IT do sensor de nível da caixa d\'água da van 7.3', 'Gustavo', 'Feito',
      { prazo: -2, categoria: 'Instrução de trabalho', criada: 9, feita: 3 }),
    t('Detalhar o desenho da caixa rebaixada para a metalúrgica', 'André', 'Feito',
      { prazo: -6, categoria: 'Desenho e ajuste', criada: 15, feita: 6 }),
    t('Preparar a reunião semanal de priorização do Plano de Qualidade', 'André', 'A fazer',
      { prazo: 2, categoria: 'Reunião e rotina', criada: 2 }),
    // Concluídas em meses anteriores: aparecem nas colunas "Feito" de cada mês e na caixa "parecidas já concluídas"
    t('Pedido especial 7.3: suporte para galão de água mineral na tulha do gerador', 'Marcos', 'Feito',
      { prazo: -55, categoria: 'Pedido especial', criada: 58, feita: 56, obs: 'Chapa dobrada de 1,5 mm presa com 4 rebites na tulha. Desenho na pasta Pedidos especiais/2026/galão.' }),
    t('Pedido especial 7.5: corrediça para freezer na tulha do gerador', 'Marcos', 'Feito',
      { prazo: -33, categoria: 'Pedido especial', criada: 36, feita: 34, obs: 'Corrediça telescópica de 45 kg. Conferir a altura da tampa da tulha antes de liberar.' }),
    t('Pedido especial 8.5: suportes para fixar 2 cadeiras no bagageiro', 'Marcos', 'Feito',
      { prazo: -80, categoria: 'Pedido especial', criada: 85, feita: 82, obs: 'Dois suportes em tubo 20 x 20 com velcro. Foto na pasta do carro.' }),
    t('Pedido especial 7.3: adega no móvel de entrada', 'Gustavo', 'Feito',
      { prazo: -40, categoria: 'Pedido especial', criada: 47, feita: 41, obs: 'Respondido ao Comercial em 2 dias úteis: 6 h de marcenaria + adega de 8 garrafas. Ver projeto de mobiliário da van.' }),
    t('Ajustar a altura da porta de correr dos 7.5M (estava cortando na linha)', 'Gustavo', 'Feito',
      { prazo: -30, categoria: 'Desenho e ajuste', tema: 'portas-correr', criada: 36, feita: 31 }),
    t('Desenvolver exaustor novo para o sistema Victron e as baterias', 'Gustavo', 'Feito',
      { prazo: -35, categoria: 'Melhoria', tema: 'ventilacao', criada: 41, feita: 36, obs: 'Copiado o perfil da lata da van.' })
  ];

  // Tarefas ligadas aos projetos de exemplo (entram no bloco 5)
  // Próximas ações (GTD): a 2ª tarefa só aparece no Kanban quando a 1ª for feita
  const pesar = t('Pesar o protótipo por eixo com os tanques cheios', 'André', 'A fazer', { prazo: 8, categoria: 'P&D e testes', criada: 3 });
  const instrucao = t('Atualizar a instrução de montagem do 8.9 com o peso por eixo', 'Marcos', 'A fazer', { prazo: 15, categoria: 'Instrução de trabalho', criada: 3 });
  instrucao.dependeDe = pesar.id;
  const ensaio = t('Repetir o ensaio de 5.000 ciclos com a bucha de nylon', 'Marcos', 'Aguardando terceiros',
    { prazo: 5, categoria: 'P&D e testes', prioridade: 'laranja', aguardando: 'Fornecedor: buchas de nylon da amostra 2', criada: 7, mexida: 4 });
  const importada = t('Comprar a mola importada da Itália para comparar', 'Marcos', 'A fazer', { prazo: 10, categoria: 'Fornecedor e compras', criada: 9 });
  importada.cancelada = 'O fornecedor nacional entregou a mola com a mesma força; não precisa importar';
  importada.canceladaEm = atras(2, '10:00');
  const doProjeto = {
    'PP-2026-001': [pesar, instrucao],
    'PP-2026-002': [ensaio, importada],
    'PP-2026-003': [
      t('Pedir ao Pós-Vendas a lista de carros com infiltração no passa-fio', 'André', 'Feito', { prazo: -5, categoria: 'Qualidade e reclamação', criada: 12, feita: 5 })
    ],
    'PP-2026-005': [
      t('Conferir a carga do circuito da garagem do 8.5', 'André', 'Em andamento', { prazo: 1, categoria: 'Pedido especial', criada: 2, mexida: 0 })
    ]
  };
  (projetos || []).forEach(p => {
    if (!p.exemplo) return;
    // Ações antigas do exemplo: ganham data de atualização para o alerta de "parada" funcionar
    p.b5_plano.forEach(a => {
      completarTarefa(a);
      if (vazio(a.atualizadaEm)) a.atualizadaEm = atras(a.status === 'Feito' ? 30 : 4);
      if (a.status === 'Feito' && vazio(a.feitaEm)) a.feitaEm = vazio(a.prazo) ? atras(30) : a.prazo + 'T17:00:00';
    });
    (doProjeto[p.numero] || []).forEach(x => p.b5_plano.push(x));
  });
  return rotina;
}

// Estado completo de exemplo: 5 projetos + tarefas + temas do 1º ciclo + ações do Plano de Ação da Qualidade
function criarEstadoExemplo() {
  const projetos = criarDadosExemplo().map(completarProjeto);
  const p3 = projetos.find(p => p.numero === 'PP-2026-003');
  if (p3) p3.tema = 'infiltracoes';   // passa-fio estanque = tema Infiltrações
  return {
    projetos, tarefas: criarTarefasExemplo(projetos).concat(criarTarefasPlano()),
    temas: criarTemasExemplo(), ciclos: [], cicloAtual: Object.assign({}, CICLO_1), planoImportado: true,
    // Caixa de entrada e "Algum dia / talvez" (GTD)
    entrada: [
      { id: 'e1', texto: 'Rafael comentou ruído no slide-out do carro 1220', quem: 'André', criadaEm: new Date(Date.now() - 3 * 3600e3).toISOString() },
      { id: 'e2', texto: 'Ligar para o fornecedor de borracha sobre a amostra de silicone', quem: 'Marcos', criadaEm: new Date(Date.now() - 26 * 3600e3).toISOString() }
    ],
    algumDia: [
      { id: 'i1', texto: 'Estudar portas de correr com chapa sanduíche pronta (fornecedor da China)', quem: 'André', criadaEm: '2026-11-20T10:00:00' },
      { id: 'i2', texto: 'Bancada para testar o sistema elétrico completo antes de montar no carro', quem: 'André', criadaEm: '2026-12-02T15:00:00' }
    ]
  };
}
