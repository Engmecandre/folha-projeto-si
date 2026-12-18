# Modelo de dados do sistema da Engenharia de Produto

Este documento é para o técnico de TI. Ele explica como o aplicativo guarda os dados e como ligar
o aplicativo ao banco SQLite da empresa.

O banco completo está em [`servidor/esquema.sql`](../servidor/esquema.sql). O servidor do piloto,
em [`servidor/servidor.py`](../servidor/servidor.py), usa só a biblioteca padrão do Python 3.

## A ideia em uma frase

O aplicativo trabalha com objetos JSON (projeto, tarefa, coleções). O banco guarda **um registro
por objeto**, com número de versão, e oferece **visões em colunas** (`v_tarefas`, `v_projetos`)
para a TI ler e integrar com os outros setores.

## Tabelas

| Tabela | Para que serve |
| --- | --- |
| `usuarios` | Quem entra no aplicativo: nome, perfil (Engenharia, Aprovador, Comercial) e senha com hash PBKDF2 |
| `sessoes` | Login aberto; o navegador guarda só o token num cookie HttpOnly |
| `registros` | Um registro por projeto, por tarefa de rotina e por coleção. Guarda o JSON inteiro, a versão e quem alterou |
| `contador` | Número global `seq`, que sobe a cada gravação |
| `historico` | Histórico de tarefas e projetos, **só de inclusão**. Base das ocorrências do prontuário do veículo |

### Chaves de `registros`

| Chave | O que é |
| --- | --- |
| `projeto:<id>` | Folha A3 inteira. As tarefas do projeto ficam em `dados.b5_plano` |
| `tarefa:<id>` | Tarefa de rotina ou suporte (sem projeto) |
| `colecao:temas` | Temas de prioridade do Plano de Excelência e suas notas |
| `colecao:config` | Configurações do setor, por exemplo `gestorSetor` |
| `colecao:entrada`, `colecao:algumDia` | Caixa de entrada e ideias do GTD |
| `colecao:ciclos`, `colecao:cicloAtual`, `colecao:indicadores`, `colecao:revisoes`, `colecao:planoImportado` | Demais partes do estado |

## Visões para leitura (não gravar nelas)

| Visão | Colunas principais |
| --- | --- |
| `v_tarefas` | id, projeto_id, o_que_fazer, responsavel, status, prazo, categoria, tema, origem, aguardando, numero_serie, urgente, natureza (Segurança, Qualidade, Entrega, Custo), origem_tipo (setor, qualidade, externo), origem_setor (quem pediu, quando externo), progresso (0 a 100; vazio = não informado), item_plano (item do Plano de Ação da Qualidade), criada_em, atualizada_em, feita_em, cancelada_em |
| `v_projetos` | id, numero, nome, tipo, origem, responsavel, tema, etapa_atual, inicio, prazo, numero_serie |
| `v_config` | chave, valor (ex.: `gestorSetor`) |

`v_tarefas` junta as tarefas de rotina e as tarefas do bloco 5 de cada projeto.
`origem_tipo` vazio = tarefa antiga: o app deduz (pedido especial ou origem "Comercial…" = externo; origem "plano-…" = qualidade; tarefa de projeto com origem Direção/Comercial/Pós-Vendas/Pedido de cliente = externo; o resto = setor). Ver `origemTipoDe` em `tarefas.js`.

## Como o aplicativo conversa com o servidor

Todas as rotas ficam em `/api/` e respondem JSON. O aplicativo descobre sozinho se há servidor:
se `GET /api/eu` responde com `"servidor": "folha-projeto-si"`, ele entra no modo servidor;
se não, trabalha só no navegador (demonstração).

| Rota | O que faz |
| --- | --- |
| `GET /api/eu` | 200 com `{usuario: {nome, perfil}}` ou 401 se ninguém entrou |
| `POST /api/entrar` | `{nome, senha}` abre a sessão (cookie `si_sessao`, 30 dias) |
| `POST /api/sair` | Fecha a sessão |
| `GET /api/usuarios` | Lista nomes e perfis ativos (para escolher o Gestor do setor) |
| `GET /api/dados` | Todos os registros: `{seq, registros: [{chave, versao, dados}]}` |
| `GET /api/mudancas?desde=N` | O que mudou depois de `seq` N, inclusive exclusões (`dados: null`) |
| `POST /api/salvar` | `{mudancas: [{chave, versaoBase, dados}]}`; `dados: null` exclui |

### Regra para uma pessoa não apagar a alteração da outra

1. O aplicativo manda a versão que leu (`versaoBase`).
2. Se a versão no banco for a mesma, grava e devolve a versão nova.
3. Se outra pessoa gravou antes, devolve `conflito: true` com a versão do banco. O aplicativo
   fica com a versão do banco e avisa a pessoa. Em listas com `id` (caixa de entrada, por
   exemplo), o aplicativo junta os itens das duas pessoas.
4. A cada 15 segundos, o aplicativo pede `/api/mudancas` para ver o que os colegas mudaram.

O perfil Comercial não grava (403). Envio de outro site é recusado (cabeçalho `Origin`).

## Pedido especial e prontuário do veículo (próximas etapas)

Já previsto no modelo:

- `numeroSerie` em tarefas e projetos, para ligar ao prontuário do veículo. As visões já têm a
  coluna `numero_serie`.
- `colecao:config.gestorSetor`: o papel que recebe a tarefa "Analisar pedido especial". É um papel,
  não uma pessoa: se mudar de função, troca-se em um só lugar.
- `historico`: cada linha tem quem, quando (data e hora) e o quê. `nota = 1` marca a anotação escrita
  pela pessoa ("Liguei para o fornecedor..."); `nota = 0` é registro automático. Pode virar ocorrência do prontuário.

### Contrato do pedido especial (etapa 5)

**O sistema de pedidos envia** `POST /api/pedido-especial`, com o cabeçalho
`Authorization: Bearer <SI_TOKEN_INTEGRACAO>` (variável de ambiente do servidor) ou com uma sessão aberta:

```json
{
  "idPedido": "PED-2027-0012",
  "numeroSerie": "SI-1234",
  "modelo": "8.9",
  "opcionais": ["Ar-condicionado", "Gerador"],
  "pedido": "Tomada USB extra na cabeceira da cama de casal",
  "cliente": "opcional",
  "vendedor": "Nome do vendedor",
  "registradoEm": "2027-01-12T14:30:00Z",
  "previsaoProducao": "2027-02-10"
}
```

Só `pedido` é obrigatório. O servidor cria a tarefa "Analisar pedido especial" (categoria Pedido especial,
cor azul) para o **Gestor do setor** (`colecao:config.gestorSetor`), com prazo de 3 dias úteis (ou a
previsão de produção, se vier antes). `idPedido` repetido não cria tarefa nova.
Resposta: `{"ok": true, "id": "<tarefa>", "quem": "Arthur", "prazo": "2027-01-15"}`.

**O que volta para o prontuário**: `GET /api/pedidos-especiais?numeroSerie=SI-1234` (mesmo cabeçalho)
ou a visão `v_pedidos_especiais`: responsável, status, `decisao` (`viavel`, `ressalva`, `inviavel` ou vazio =
em análise), `resposta` (frase para o vendedor), `decidido_por`, `decidido_em` e, se virou projeto, `projeto_id`.
O histórico da tarefa (tabela `historico`, `entidade_id` = `tarefa_id`) completa o prontuário.

## Como migrar para o servidor da empresa

Duas formas, escolha da TI:

1. **Manter este esquema**: copiar `esquema.sql` para o banco da empresa e trocar o `servidor.py`
   pelas rotas equivalentes do sistema da TI (mesmos caminhos e formatos acima). O aplicativo não muda.
2. **Tabelas próprias da TI**: ler e gravar pelas mesmas rotas, convertendo para as tabelas da
   empresa. O aplicativo também não muda, desde que as rotas e o JSON sejam os mesmos.

## Avisos (etapa 4)

- O aplicativo é instalável (`manifest.webmanifest`, `sw.js`) no Android e no Windows.
- Hoje os avisos são gerados no próprio navegador, só no expediente (seg. a sex., 8h às 12h e 13h às 17h),
  enquanto o aplicativo está aberto (pode ficar minimizado): resumo do dia, tarefa nova para a pessoa e,
  para o Gestor do setor, tarefas da equipe que passaram a "precisar de ajuda". Regras em `avisos.js` e `meudia.js`.
- Para avisar com o aplicativo **fechado**, o servidor da TI precisa enviar **Web Push** (padrão aberto, gratuito,
  usa o serviço de avisos do próprio navegador). O `sw.js` já recebe a mensagem no formato
  `{"titulo": "...", "corpo": "...", "url": "#/meudia", "tag": "resumo"}`. Exige HTTPS e chaves VAPID no servidor.
