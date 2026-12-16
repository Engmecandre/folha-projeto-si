# Briefing: aplicativo "Folha de Projeto de Produto SI" (demonstração)

Leia este arquivo inteiro antes de começar. Ele descreve um aplicativo web que será **demonstrado amanhã** à Diretoria Industrial da Santo Inácio Motorhomes. O objetivo é vender a ideia; depois a TI fará a versão oficial. Prioridade: funcionar bem e ser bonito e intuitivo, não ser completo.

Idioma de tudo (telas, textos, código comentado): **português do Brasil**.

---

## 1. Contexto em poucas linhas

- A Engenharia de Produto da SI está implantando um método padrão de desenvolvimento de produto, com **6 etapas e 4 gates** (aprovações entre etapas), e uma **Folha de Projeto de Produto** (formato A3) com 8 blocos, incluindo um **FMEA simplificado**.
- Hoje os projetos são acompanhados num Kanban do Jira. A ideia é mostrar que um aplicativo próprio, com o formulário da SI, deixa tudo mais claro para Engenharia, Direção e Comercial.
- Usuários: engenheiros (inclusive de nível técnico), Direção e Comercial (leigos). **Tudo precisa se explicar sozinho**: ao passar o mouse em qualquer campo aparece a explicação, e o aplicativo sugere o próximo campo a preencher.
- O dono do projeto tem visão limitada: **fontes grandes** (mínimo 16 px no corpo) e bom contraste.

## 2. Plano de trabalho (siga nesta ordem)

**Etapa 1 – Aplicativo local (obrigatória para amanhã).**
Aplicativo de página única, HTML + CSS + JavaScript puro, sem framework e sem etapa de build. Os dados ficam no `localStorage`, carregados na primeira vez a partir de `dados-exemplo.js`. Deve funcionar abrindo `index.html` direto no navegador.

**Etapa 2 – Publicar no GitHub Pages.**
Repositório `folha-projeto-si` na conta `engmecandre`. Endereço esperado: `https://engmecandre.github.io/folha-projeto-si/`.

**Etapa 3 – Firebase (se der tempo).**
Login com Google (Firebase Auth) e dados no Firestore, com atualização em tempo real entre computadores. Mantenha o modo local como alternativa: se `firebase-config.js` não estiver preenchido, o aplicativo roda em modo demonstração com `localStorage` e mostra um aviso discreto "Modo demonstração".

Ao fim de cada etapa, pare, me mostre o resultado e espere meu ok antes de seguir.

## 3. Telas

### 3.1 Mural (Kanban)
- Uma coluna por etapa: **0 Ideia · 1 Conceito · 2 Projeto · 3 FMEA e protótipo · 4 Industrialização · 5 Acompanhamento**. Entre as colunas, um marcador redondo laranja com o gate (G1 entre 1 e 2, G2 entre 2 e 3, G3 entre 3 e 4, G4 entre 4 e 5).
- Cada cartão mostra: nº, nome do projeto, tipo (etiqueta colorida), responsável, prazo, barra de progresso de preenchimento da etapa atual e alertas:
  - "Gate pendente" quando a etapa atual está concluída e o gate seguinte não foi aprovado;
  - "Risco alto sem teste" quando há risco R ≥ 6 sem teste no bloco 6;
  - "Prazo vencido".
- Filtros no topo: tipo, responsável, busca por texto. Botão **+ Novo projeto**.
- Arrastar um cartão para a coluna seguinte **só é permitido se o gate entre elas estiver aprovado**. Se não estiver, mostre um aviso explicando o que falta (ver regras na seção 5).
- A coluna "0 Ideia" tem um cadeado: projetos marcados como **sigilosos** só aparecem para a Engenharia.

### 3.2 Folha do projeto (a tela principal)
Reproduz a Folha A3 de forma interativa (layout parecido com a folha impressa, ver seção 8):
- **Cabeçalho**: Nº (automático, ex.: PP-2026-001), Projeto, Tipo, Origem, Início, Meta/prazo, Responsável, Modelo(s), Equipe (5 especialidades: Estrutura e elétrica, Carroceria e componentes, Mobiliário, Visual, Processos).
- **Barra de etapas e gates** no topo, sempre visível: etapa atual destacada; cores verde (concluída/aprovado), amarelo (em andamento/pendente), cinza (não se aplica), branco (não iniciada). Clicar num gate abre o painel de aprovação.
- **Lado esquerdo**: blocos 1 a 4. **Lado direito**: blocos 5 a 8.
- **Destaque da etapa atual**: os blocos que pertencem à etapa atual ficam com borda laranja e os outros ficam levemente esmaecidos (mas editáveis).
- **Ajuda ao passar o mouse** (e ao focar o campo pelo teclado): balão com a explicação do campo, um exemplo e o erro mais comum. Textos na seção 6.
- **Próximo passo sugerido**: um painel fixo "Próximo passo", com um ícone SVG simples (sem emoji). O painel diz, em uma frase, qual é o próximo campo a preencher na etapa atual e tem um botão "Ir para o campo" que rola e coloca o foco nele.
- **Anexos**: em cada bloco, botão "Anexar link" (nome + URL de pasta compartilhada, ex.: Google Drive/OneDrive). Lista os links com ícone por tipo (imagem, PDF, pasta, outro, deduzido pela extensão).
- **Histórico**: lista do que mudou (quem, quando, o quê) no rodapé da folha.
- Salvamento automático, com indicação "Salvo".

### 3.3 Visão Comercial (somente leitura)
Lista simples de projetos com a barra de etapas e três respostas automáticas, em linguagem leiga:
- **Posso comentar com o cliente?** (Não até G1; "só como novidade em estudo, sem data e sem preço" entre G1 e G3; Sim depois do G3)
- **Posso levar à feira?** (Sim só depois do G3)
- **Posso vender em série?** (Sim só depois do G4)

### 3.4 Impressão A3
Botão "Imprimir A3" que abre uma versão para impressão em A3 paisagem, 1 página, com `@page { size: A3 landscape; }`, parecida com a folha em Excel.

### 3.5 Troca de perfil (só na demonstração)
Um seletor no topo: **Engenharia** (edita tudo), **Aprovador** (aprova gates, edita só comentários), **Comercial** (só leitura, abre na Visão Comercial). Na versão com Firebase o perfil vem do cadastro do usuário.

## 4. Dados de cada projeto

```
projeto {
  id, numero, nome, tipo: "Modelo novo" | "Melhoria" | "Pedido especial",
  origem: "Direção" | "Comercial" | "Pós-Vendas" | "Pedido de cliente" | "Engenharia",
  sigiloso: bool, inicio: data, prazo: data, metaTexto, responsavel, modelos,
  equipe: { estruturaEletrica, carroceriaComponentes, mobiliario, visual, processos },
  etapas: [6 x { status: "Não iniciada"|"Em andamento"|"Concluída"|"Não se aplica", data }],
  gates:  [4 x { status: "Pendente"|"Aprovado"|"Não se aplica", aprovadoPor, data, comentario }],
  b1_porque: texto,
  b2_requisitos: [{ requisito, meta, atingiu: "Sim"|"Não"|"Não se aplica"|"", obs }],
  b3_opcoes: [{ opcao, pros, contras, escolhida: bool }],
  b4_riscos: [{ tipo: "Produto"|"Processo", risco, oQuePodeAcontecer, g: 1..3, c: 1..3,
               comoEvitar, comoTestar, rDepois: 1|2|3|4|6|9|null }],   // R = g*c, calculado
  b5_plano: [{ oQueFazer, quem, prazo, status: "A fazer"|"Em andamento"|"Feito" }],
  b6_prototipo: { identificadoNaLinha: bool, tempoExtraPlanejado: bool,
                  testes: [{ riscoN, teste, resultado, passou: "Sim"|"Não"|"Em teste"|"" }] },
  b7_liberacao: { 10 itens: "OK"|"Pendente"|"Não se aplica" },
  b8_acompanhamento: { primeirosCarros, reclamacoes30, reclamacoes180, licoes,
                       riscosAtualizados: bool, guiaAtualizado: bool, encerradoEm },
  anexos: [{ bloco, nome, url, adicionadoPor, data }],
  historico: [{ quem, quando, oQue }]
}
```

No Firestore: coleção `projetos` (um documento por projeto) e coleção `usuarios` (`email`, `nome`, `perfil`).

## 5. Regras do método (validar no aplicativo)

1. **Etapas**: 0 Ideia → 1 Conceito → **G1** → 2 Projeto → **G2** → 3 FMEA e protótipo → **G3** → 4 Industrialização → **G4** → 5 Acompanhamento.
2. **Quem aprova cada gate** (mostrar no painel do gate):
   - G1 Conceito: Direção e Comercial. **Em Melhoria, a própria Engenharia aprova.** Pergunta: "Vale a pena? É seguro? O visual está aprovado?"
   - G2 Projeto: Eng. de Produto e Processos. Pergunta: "Projeto detalhado? A fábrica consegue fazer?"
   - G3 Validação: Eng. de Produto e Qualidade. Pergunta: "FMEA feito e riscos altos testados em uso real e rodagem?"
   - G4 Liberação: Eng. de Produto, Processos, Produção e Comercial. Pergunta: "Documentos, treinamento e comunicação prontos?"
3. **Bloqueios de gate** (o botão Aprovar fica desabilitado com a explicação do que falta):
   - G1: blocos 1, 2 e 3 preenchidos (pelo menos 1 requisito e 2 opções, 1 escolhida).
   - G2: bloco 5 com pelo menos 1 ação com responsável e prazo.
   - G3: pelo menos 1 risco no bloco 4; **todo risco com R ≥ 6 precisa ter um teste no bloco 6 com "Passou = Sim" e um "R depois" menor que 6**.
   - G4: os 10 itens do bloco 7 em "OK" ou "Não se aplica".
4. **FMEA simplificado**: R = G × C. Valores possíveis 1, 2, 3, 4, 6, 9. 1 a 2 = baixo (verde), 3 a 4 = médio (amarelo), 6 ou 9 = alto (laranja/vermelho), sempre com o texto do nível ao lado da cor.
   - Gravidade: 1 incômodo · 2 reclamação ou retrabalho · 3 segurança ou dano grave.
   - Chance: 1 rara · 2 pode acontecer · 3 vai acontecer.
5. **Tipos de projeto**:
   - Modelo novo: todas as etapas, G1 pela Direção e Comercial.
   - Melhoria: todas as etapas, G1 pela Engenharia.
   - Pedido especial: mostra no topo as 3 perguntas obrigatórias ("Dá para fazer? Qual o risco? Quantas horas?") e um contador "Resposta ao Comercial em até 3 dias úteis" a partir da data de início.
6. **Feira e venda**: protótipo pode ir à feira depois do G3; venda em série só depois do G4.
7. **Próximo passo sugerido**: o primeiro campo vazio, na ordem da folha, entre os campos exigidos pela etapa atual; se a etapa estiver completa, "Peça a aprovação do G_".

## 6. Textos de ajuda (balões ao passar o mouse)

Formato de cada balão: **Para que serve** · **Exemplo** · **Cuidado**.

- **Projeto (nome)**: Nome curto que todos entendam. Ex.: "Suporte de TV giratório sob a beliche". Cuidado: "Projeto novo" não diz nada.
- **Tipo**: Modelo novo (modelo ou layout novo), Melhoria (componente novo ou melhoria), Pedido especial (pedido de um cliente na compra).
- **Origem**: De onde veio a ideia: Direção, Comercial, Pós-Vendas, Pedido de cliente ou Engenharia.
- **Meta/prazo**: Até quando precisa ficar pronto. Ex.: "Expo Motorhome 2026".
- **Equipe**: Um nome por especialidade. Deixe em branco quem não participa.
- **Barra de etapas**: É o termômetro do projeto. Status da etapa e aprovação de cada gate. Cuidado: só aprove o gate depois do "de acordo" de quem aprova.
- **Bloco 1 · Por quê?**: Em 3 a 5 linhas: quem pediu, qual o problema, para quem, com números se tiver. Ex.: "Cliente na feira queria um SI para a família com dois filhos; no 8.5 só a cama traseira fica sempre pronta". Cuidado: descreva o problema, não a solução.
- **Bloco 2 · Requisitos e metas**: O que a solução precisa atender, com meta medível. Ex.: "Comprimento: o menor possível com beliche". Cuidado: "cama de 1,90 m", não "cama confortável". "Atingiu?" se preenche no G3/G4.
- **Bloco 3 · Opções estudadas**: Pelo menos duas opções com prós e contras; marque a escolhida. Cuidado: registre as descartadas, para ninguém repetir o estudo.
- **Bloco 4 · Análise prévia de riscos (FMEA simplificado)**: Feita entre o G2 e o G3. Produto (falha no motorhome) ou Processo (falha na fabricação/montagem); gravidade e chance de 1 a 3; R calculado; como evitar; como testar; R depois da ação. Ex.: "Mola da pia rangendo: G2 × C3 = 6 → teste de ciclos de abrir e fechar". Cuidado: R 6 ou 9 exige ação e teste antes do G3.
- **Bloco 5 · Plano de ação**: O que fazer (comece com verbo), quem, prazo, status. Cuidado: uma ação, um responsável.
- **Bloco 6 · Protótipo e testes**: Protótipo identificado na linha? Tempo extra planejado? Um teste para cada risco alto, com resultado. Cuidado: teste que não passou volta ao bloco 5 com ação nova.
- **Bloco 7 · Industrialização e liberação**: 10 itens: Desenhos e programas CNC liberados · Lista de materiais e compras · Gabaritos e dispositivos · Tempos e pessoas por etapa · Instrução de montagem · Treinamento da linha · Alteração registrada e comunicada · Comercial informado (catálogo e preço) · Pós-Vendas informado · Homologação verificada. Cuidado: G4 só com tudo OK ou Não se aplica.
- **Bloco 8 · Acompanhamento e lições**: Primeiros carros (nº de série), reclamações em 30 e 180 dias, lições aprendidas. Cuidado: é este bloco que faz a empresa aprender.

**Riscos sugeridos** (lista de sugestões no campo Risco, com possibilidade de digitar outro): Infiltração · Ruído e rangido · Vibração e afrouxamento na estrada · Peso e distribuição de carga · Elétrica · Gás · Medidas do corpo e conforto · Facilidade de uso pelo cliente · Acesso para manutenção · Fabricação com o que a fábrica tem · Montagem na linha · Custo · Fornecedor · Homologação e legislação.

## 7. Dados de exemplo (`dados-exemplo.js`)

Crie 5 projetos, marcados na tela como exemplo:

1. **Modelo 8.9: versões Beliche e Ampliada** · Modelo novo · Origem Comercial · Responsável André · Equipe: André, Marcos, Gustavo, Arthur, Processos vazio · Etapa atual 3 · G1 e G2 aprovados, G3 pendente.
   - Por quê: "Na feira de 2025, um cliente queria um SI para a família, com dois filhos pré-adolescentes. No 8.5 só a cama traseira fica sempre pronta: a alcova pede escada que atrapalha a cabine, e a cama da dinete dá trabalho e bloqueia a sala. O Comercial somou uma demanda antiga: ambientes maiores."
   - Opções: "Beliche dentro do 8.5" (não), "Carroceria de 8,9 m com beliche" (sim), "8.9 com ambientes ampliados" (sim).
   - Riscos:
     - Produto · Vibração na estrada · cardans alongados · 3×2;
     - Produto · Peso por eixo · 3×2;
     - Produto · Ruído e rangido · mola da pia · 2×3, com teste "ciclos" que **não passou** (para o alerta aparecer);
     - Processo · Montagem na linha · 2×3.
   - Plano: 7 ações (Arthur: layouts e 3D; André: chassi 700 mm e caixas d'água; Marcos: painéis CNC e suporte de TV; Gustavo: mobiliário; André: mola da pia em andamento).
2. **Pia dobrável sem rangido** · Melhoria · Origem Pós-Vendas · André · Etapa 2.
3. **Passa-fio estanque para o teto** · Melhoria · Origem Pós-Vendas · André · Etapa 3, com o FMEA preenchido (Produto · Infiltração · 3×2).
4. **Suporte de TV giratório sob a beliche** · Melhoria · Origem Engenharia · Marcos · Etapa 5 (concluído, com lições).
5. **Tomada extra na garagem (cliente)** · Pedido especial · Origem Pedido de cliente · Gustavo · Etapa 1, iniciado há 2 dias (para mostrar o contador dos 3 dias úteis).

## 8. Identidade visual

- Cores: azul-marinho `#1F3864` (dominante), laranja `#C55A11` (gates e destaques), azul-claro `#DEEAF6` (fundos de tabela), cinza `#F2F2F2`. Status: verde `#C6EFCE`, amarelo `#FFEB9C`, cinza `#D9D9D9`.
- Fonte: Inter (Google Fonts), com Arial de reserva. Corpo 16–17 px, títulos 28–40 px.
- Logo: `logo-si.png` (vou colocar na pasta). Cabeçalho azul-marinho com o logo em fundo branco arredondado.
- Visual limpo, sem emojis, ícones SVG simples. Funciona bem num monitor de 1366 px e num celular (Kanban com rolagem lateral no celular).
- Rodapé: "Folha de Projeto de Produto · FR-ENG-001 · Rev. 0 · Demonstração".

## 9. Firebase (etapa 3)

- Arquivo `firebase-config.js` com a configuração (eu colo os dados do console).
- Firebase Auth com Google. Firestore em tempo real (`onSnapshot`).
- Regras do Firestore: só usuários autenticados cujo e-mail esteja na coleção `usuarios`; Comercial só lê; Aprovador escreve apenas nos campos `gates`; Engenharia escreve tudo. Me entregue as regras num arquivo `firestore.rules` com instruções de onde colar.
- Na primeira entrada de um e-mail novo, mostrar "Aguardando liberação" até eu cadastrar o perfil.
- Não usar Firebase Storage (anexos são links).

## 10. Critérios de aceite para a demonstração

- [ ] Abro o mural e vejo os 5 projetos nas colunas certas, com alertas.
- [ ] Clico no 8.9 e vejo a folha com a etapa 3 destacada e o painel "Próximo passo".
- [ ] Passo o mouse em qualquer campo e aparece a explicação.
- [ ] Mudo a gravidade de um risco e o R e a cor mudam na hora.
- [ ] Tento aprovar o G3 do 8.9 e o aplicativo explica que o teste da mola não passou.
- [ ] Troco para o perfil Comercial e vejo só leitura, com as respostas "Posso vender?".
- [ ] Anexo um link e ele aparece no bloco.
- [ ] Imprimo em A3 paisagem numa página.
- [ ] Publicado no GitHub Pages e abrindo no celular.

## 11. Roteiro da apresentação (5 minutos), para eu ensaiar

1. Mural: "Aqui estão todos os projetos da Engenharia de Produto, por etapa. Os alertas mostram onde precisamos de atenção."
2. Folha do 8.9: "Cada projeto tem a sua folha. A etapa atual fica destacada e o aplicativo diz qual é o próximo passo."
3. Passar o mouse: "Ninguém precisa de manual: cada campo se explica."
4. FMEA: "A análise de riscos calcula sozinha. Risco alto obriga um teste."
5. Gate G3: "O método não deixa pular etapa: o G3 não aprova porque a mola da pia ainda range."
6. Perfil Comercial: "O Comercial vê, em linguagem simples, se pode mostrar na feira e se pode vender."
7. Fechamento: "É uma demonstração na minha conta. Se aprovarmos, a TI faz a versão oficial."
