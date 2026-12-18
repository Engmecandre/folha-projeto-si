-- esquema.sql — Banco de dados SQLite do sistema da Engenharia de Produto (SI).
-- O servidor.py cria estas tabelas sozinho na primeira vez. Explicação em docs/MODELO_DE_DADOS.md.

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- Pessoas que entram no aplicativo.
-- perfil: Engenharia (edita tudo), Aprovador (aprova gates e comenta), Comercial (somente leitura).
CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT NOT NULL UNIQUE COLLATE NOCASE,
  perfil      TEXT NOT NULL DEFAULT 'Engenharia' CHECK (perfil IN ('Engenharia', 'Aprovador', 'Comercial')),
  senha_hash  TEXT NOT NULL,             -- pbkdf2_sha256$iteracoes$sal$hash
  ativo       INTEGER NOT NULL DEFAULT 1,
  criado_em   TEXT NOT NULL
);

-- Sessões abertas pelo login (o cookie guarda só o token).
CREATE TABLE IF NOT EXISTS sessoes (
  token       TEXT PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criada_em   TEXT NOT NULL,
  expira_em   TEXT NOT NULL
);

-- Registros do aplicativo, um por projeto, por tarefa de rotina e por coleção (temas, caixa de entrada etc.).
-- chave: 'projeto:<id>', 'tarefa:<id>' ou 'colecao:<nome>'.
-- dados: o objeto JSON completo, como o aplicativo usa (as tarefas de um projeto ficam em dados.b5_plano).
-- versao: sobe 1 a cada gravação; o aplicativo manda a versão que leu para não apagar a alteração de outra pessoa.
-- seq: número global crescente; o aplicativo pede "o que mudou desde seq N" para ver as alterações dos colegas.
CREATE TABLE IF NOT EXISTS registros (
  chave           TEXT PRIMARY KEY,
  tipo            TEXT NOT NULL CHECK (tipo IN ('projeto', 'tarefa', 'colecao')),
  id              TEXT NOT NULL,
  versao          INTEGER NOT NULL,
  seq             INTEGER NOT NULL,
  dados           TEXT,                  -- NULL quando excluido = 1
  excluido        INTEGER NOT NULL DEFAULT 0,
  atualizado_em   TEXT NOT NULL,
  atualizado_por  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS registros_seq ON registros(seq);

-- Contador global de seq.
CREATE TABLE IF NOT EXISTS contador (
  nome   TEXT PRIMARY KEY,
  valor  INTEGER NOT NULL
);
INSERT OR IGNORE INTO contador (nome, valor) VALUES ('seq', 0);

-- Histórico de cada tarefa e de cada projeto, só de inclusão (nunca se apaga nem se altera).
-- É a base das "ocorrências" do futuro prontuário do veículo.
CREATE TABLE IF NOT EXISTS historico (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  entidade     TEXT NOT NULL CHECK (entidade IN ('projeto', 'tarefa')),
  entidade_id  TEXT NOT NULL,
  projeto_id   TEXT,                     -- preenchido quando a tarefa é de um projeto
  quem         TEXT NOT NULL,
  quando       TEXT NOT NULL,            -- data e hora ISO 8601 (UTC)
  o_que        TEXT NOT NULL,
  nota         INTEGER NOT NULL DEFAULT 0, -- 1 = anotação escrita pela pessoa; 0 = registro automático
  UNIQUE (entidade, entidade_id, quando, o_que)
);
CREATE INDEX IF NOT EXISTS historico_entidade ON historico(entidade, entidade_id);

-- ---------------------------------------------------------------------
-- Visões de leitura para a TI e para relatórios (não gravar nelas).
-- ---------------------------------------------------------------------
DROP VIEW IF EXISTS v_projetos;
CREATE VIEW v_projetos AS
SELECT
  r.id                                      AS id,
  json_extract(r.dados, '$.numero')         AS numero,
  json_extract(r.dados, '$.nome')           AS nome,
  json_extract(r.dados, '$.tipo')           AS tipo,
  json_extract(r.dados, '$.origem')         AS origem,
  json_extract(r.dados, '$.responsavel')    AS responsavel,
  json_extract(r.dados, '$.tema')           AS tema,
  json_extract(r.dados, '$.etapaAtual')     AS etapa_atual,
  json_extract(r.dados, '$.inicio')         AS inicio,
  json_extract(r.dados, '$.prazo')          AS prazo,
  json_extract(r.dados, '$.numeroSerie')    AS numero_serie,
  r.atualizado_em, r.atualizado_por
FROM registros r
WHERE r.tipo = 'projeto' AND r.excluido = 0;

-- Todas as tarefas: as de rotina/suporte e as do bloco 5 de cada projeto.
DROP VIEW IF EXISTS v_tarefas;
CREATE VIEW v_tarefas AS
SELECT
  r.id                                      AS id,
  NULL                                      AS projeto_id,
  json_extract(r.dados, '$.oQueFazer')      AS o_que_fazer,
  json_extract(r.dados, '$.quem')           AS responsavel,
  json_extract(r.dados, '$.status')         AS status,
  json_extract(r.dados, '$.prazo')          AS prazo,
  json_extract(r.dados, '$.categoria')      AS categoria,
  json_extract(r.dados, '$.tema')           AS tema,
  json_extract(r.dados, '$.origem')         AS origem,
  json_extract(r.dados, '$.aguardando')     AS aguardando,
  json_extract(r.dados, '$.numeroSerie')    AS numero_serie,
  json_extract(r.dados, '$.urgente')        AS urgente,
  json_extract(r.dados, '$.natureza')       AS natureza,
  json_extract(r.dados, '$.origemTipo')     AS origem_tipo,
  json_extract(r.dados, '$.origemSetor')    AS origem_setor,
  json_extract(r.dados, '$.progresso')      AS progresso,
  json_extract(r.dados, '$.itemPlano')      AS item_plano,
  json_extract(r.dados, '$.criadaEm')       AS criada_em,
  json_extract(r.dados, '$.atualizadaEm')   AS atualizada_em,
  json_extract(r.dados, '$.feitaEm')        AS feita_em,
  json_extract(r.dados, '$.canceladaEm')    AS cancelada_em
FROM registros r
WHERE r.tipo = 'tarefa' AND r.excluido = 0
UNION ALL
SELECT
  json_extract(j.value, '$.id'),
  r.id,
  json_extract(j.value, '$.oQueFazer'),
  json_extract(j.value, '$.quem'),
  json_extract(j.value, '$.status'),
  json_extract(j.value, '$.prazo'),
  json_extract(j.value, '$.categoria'),
  COALESCE(NULLIF(json_extract(j.value, '$.tema'), ''), json_extract(r.dados, '$.tema')),
  json_extract(j.value, '$.origem'),
  json_extract(j.value, '$.aguardando'),
  COALESCE(json_extract(j.value, '$.numeroSerie'), json_extract(r.dados, '$.numeroSerie')),
  json_extract(j.value, '$.urgente'),
  json_extract(j.value, '$.natureza'),
  json_extract(j.value, '$.origemTipo'),
  json_extract(j.value, '$.origemSetor'),
  json_extract(j.value, '$.progresso'),
  json_extract(j.value, '$.itemPlano'),
  json_extract(j.value, '$.criadaEm'),
  json_extract(j.value, '$.atualizadaEm'),
  json_extract(j.value, '$.feitaEm'),
  json_extract(j.value, '$.canceladaEm')
FROM registros r, json_each(r.dados, '$.b5_plano') j
WHERE r.tipo = 'projeto' AND r.excluido = 0;

-- Configurações do setor (ex.: quem é o Gestor do setor).
DROP VIEW IF EXISTS v_config;
CREATE VIEW v_config AS
SELECT j.key AS chave, j.value AS valor
FROM registros r, json_each(r.dados) j
WHERE r.chave = 'colecao:config' AND r.excluido = 0;

-- Pedidos especiais e a resposta da Engenharia (para o prontuário do veículo).
DROP VIEW IF EXISTS v_pedidos_especiais;
CREATE VIEW v_pedidos_especiais AS
SELECT
  t.id                                                   AS tarefa_id,
  t.projeto_id                                           AS projeto_id,
  json_extract(t.pe, '$.idPedido')                       AS id_pedido,
  t.numero_serie                                         AS numero_serie,
  json_extract(t.pe, '$.modelo')                         AS modelo,
  json_extract(t.pe, '$.opcionais')                      AS opcionais,
  json_extract(t.pe, '$.texto')                          AS pedido,
  json_extract(t.pe, '$.vendedor')                       AS vendedor,
  json_extract(t.pe, '$.registradoEm')                   AS registrado_em,
  json_extract(t.pe, '$.previsaoProducao')               AS previsao_producao,
  t.responsavel                                          AS responsavel,
  t.status                                               AS status,
  NULLIF(json_extract(t.pe, '$.decisao'), '')            AS decisao,
  json_extract(t.pe, '$.resposta')                       AS resposta,
  json_extract(t.pe, '$.decididoPor')                    AS decidido_por,
  json_extract(t.pe, '$.decididoEm')                     AS decidido_em
FROM (
  SELECT r.id, NULL AS projeto_id, json_extract(r.dados, '$.numeroSerie') AS numero_serie,
         json_extract(r.dados, '$.quem') AS responsavel, json_extract(r.dados, '$.status') AS status,
         json_extract(r.dados, '$.pedidoEspecial') AS pe
  FROM registros r WHERE r.tipo = 'tarefa' AND r.excluido = 0
  UNION ALL
  SELECT json_extract(j.value, '$.id'), r.id, json_extract(j.value, '$.numeroSerie'),
         json_extract(j.value, '$.quem'), json_extract(j.value, '$.status'), json_extract(j.value, '$.pedidoEspecial')
  FROM registros r, json_each(r.dados, '$.b5_plano') j WHERE r.tipo = 'projeto' AND r.excluido = 0
) t
WHERE t.pe IS NOT NULL;
