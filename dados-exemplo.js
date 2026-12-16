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
