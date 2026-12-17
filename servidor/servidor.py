#!/usr/bin/env python3
"""servidor.py — Servidor pequeno do piloto: guarda os dados do aplicativo num banco SQLite
e serve as telas. Usa só a biblioteca padrão do Python 3 (nada para instalar).

Uso rápido (no servidor Linux, dentro da pasta do repositório):
    python3 servidor/servidor.py usuario-novo "Nome da Pessoa"         # pede a senha
    python3 servidor/servidor.py                                       # inicia em http://0.0.0.0:8080

Mais detalhes em servidor/LEIAME.md.
"""
import argparse
import getpass
import hashlib
import hmac
import http.server
import json
import os
import secrets
import sqlite3
import sys
import threading
import time
import urllib.parse
from datetime import datetime, timedelta, timezone

PASTA_SERVIDOR = os.path.dirname(os.path.abspath(__file__))
PASTA_APP = os.path.dirname(PASTA_SERVIDOR)
BANCO_PADRAO = os.path.join(PASTA_SERVIDOR, 'dados', 'engenharia.db')
ESQUEMA = os.path.join(PASTA_SERVIDOR, 'esquema.sql')

MARCA = 'folha-projeto-si'           # o aplicativo reconhece o servidor por esta marca
PERFIS = ('Engenharia', 'Aprovador', 'Comercial')
DIAS_SESSAO = 30
COOKIE = 'si_sessao'
LIMITE_CORPO = 20 * 1024 * 1024      # 20 MB por envio
TIPOS_ARQUIVO = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
}

trava = threading.RLock()            # um acesso ao banco por vez (uma conexão SQLite compartilhada)


def agora():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'


# ---------------------------------------------------------------------
# Banco
# ---------------------------------------------------------------------
def abrir_banco(caminho):
    os.makedirs(os.path.dirname(os.path.abspath(caminho)), exist_ok=True)
    con = sqlite3.connect(caminho, timeout=10, check_same_thread=False)
    con.row_factory = sqlite3.Row
    with open(ESQUEMA, encoding='utf-8') as f:
        con.executescript(f.read())
    # Bancos criados antes da etapa 2 não têm a coluna "nota" no histórico
    colunas = [x[1] for x in con.execute('PRAGMA table_info(historico)')]
    if 'nota' not in colunas:
        con.execute('ALTER TABLE historico ADD COLUMN nota INTEGER NOT NULL DEFAULT 0')
        con.commit()
    return con


def simplificar(nome):
    import unicodedata
    sem = unicodedata.normalize('NFD', str(nome or '')).encode('ascii', 'ignore').decode()
    return ' '.join(sem.lower().split())


def hash_senha(senha, iteracoes=240_000):
    sal = secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac('sha256', senha.encode('utf-8'), sal.encode(), iteracoes).hex()
    return f'pbkdf2_sha256${iteracoes}${sal}${h}'


def confere_senha(senha, guardado):
    try:
        _, it, sal, h = guardado.split('$')
        calc = hashlib.pbkdf2_hmac('sha256', senha.encode('utf-8'), sal.encode(), int(it)).hex()
        return hmac.compare_digest(calc, h)
    except (ValueError, AttributeError):
        return False


def proximo_seq(con):
    con.execute("UPDATE contador SET valor = valor + 1 WHERE nome = 'seq'")
    return con.execute("SELECT valor FROM contador WHERE nome = 'seq'").fetchone()[0]


def guardar_historico(con, tipo, id_, dados):
    """Copia para a tabela historico as linhas novas do histórico (só inclusão)."""
    if not isinstance(dados, dict):
        return
    def linhas(entidade, ent_id, proj_id, lista):
        for h in lista if isinstance(lista, list) else []:
            if isinstance(h, dict) and h.get('quando') and h.get('oQue'):
                con.execute('INSERT OR IGNORE INTO historico (entidade, entidade_id, projeto_id, quem, quando, o_que, nota) '
                            'VALUES (?, ?, ?, ?, ?, ?, ?)',
                            (entidade, ent_id, proj_id, str(h.get('quem') or ''), str(h['quando']), str(h['oQue']),
                             1 if h.get('nota') else 0))
    if tipo == 'tarefa':
        linhas('tarefa', id_, None, dados.get('historico'))
    elif tipo == 'projeto':
        linhas('projeto', id_, None, dados.get('historico'))
        for t in dados.get('b5_plano') or []:
            if isinstance(t, dict) and t.get('id'):
                linhas('tarefa', str(t['id']), id_, t.get('historico'))


def somar_dias_uteis(d, n):
    while n > 0:
        d += timedelta(days=1)
        if d.weekday() < 5:
            n -= 1
    return d


def montar_tarefa_pedido(ped, gestor, quem):
    """Mesma regra de pedidos.js (montarTarefaPedido): tarefa "Analisar pedido especial" para o Gestor do setor."""
    texto = str(ped.get('pedido') or '').strip()
    serie = str(ped.get('numeroSerie') or '').strip()
    hoje = datetime.now().date()
    prazo = somar_dias_uteis(hoje, 3).isoformat()
    prev = str(ped.get('previsaoProducao') or '')
    if prev and hoje.isoformat() < prev < prazo:
        prazo = prev
    opc = ped.get('opcionais') or []
    if not isinstance(opc, list):
        opc = [x.strip() for x in str(opc).replace(';', ',').replace('\n', ',').split(',') if x.strip()]
    vendedor = str(ped.get('vendedor') or '').strip()
    ts = agora()
    return {
        'id': 't' + format(int(time.time() * 1000), 'x') + secrets.token_hex(3),
        'oQueFazer': f"Analisar pedido especial: {texto[:120]}" + (f" (série {serie})" if serie else ''),
        'quem': gestor, 'prazo': prazo, 'status': 'A fazer', 'categoria': 'Pedido especial', 'prioridade': '', 'tema': '',
        'origem': 'Comercial' + (f': {vendedor}' if vendedor else ''), 'aguardando': '', 'obs': '',
        'dependeDe': '', 'cancelada': '', 'canceladaEm': '', 'numeroSerie': serie,
        'urgente': False, 'natureza': '', 'triagem': {}, 'semana': '',
        'pedidoEspecial': {
            'idPedido': str(ped.get('idPedido') or '').strip(), 'modelo': str(ped.get('modelo') or '').strip(),
            'opcionais': [str(x) for x in opc], 'texto': texto, 'cliente': str(ped.get('cliente') or '').strip(),
            'vendedor': vendedor, 'registradoEm': str(ped.get('registradoEm') or ts), 'previsaoProducao': prev,
            'decisao': '', 'resposta': '', 'decididoPor': '', 'decididoEm': ''},
        'criadaEm': ts, 'atualizadaEm': ts, 'feitaEm': '',
        'historico': [{'quem': quem, 'quando': ts, 'oQue': 'Pedido especial recebido do Comercial'
                       + (f' (vendedor {vendedor})' if vendedor else '') + f"; tarefa criada para {gestor or 'o Gestor do setor (não definido)'}"}],
    }


# ---------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------
class Atendente(http.server.BaseHTTPRequestHandler):
    server_version = 'FolhaSI/1'
    con = None          # definido em servir()
    https = False

    def log_message(self, fmt, *args):
        sys.stderr.write('%s %s\n' % (self.log_date_time_string(), fmt % args))

    # ---- respostas
    def responder(self, status, corpo, extra=None):
        dados = json.dumps(corpo, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(dados)))
        self.send_header('Cache-Control', 'no-store')
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(dados)

    def ler_json(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > LIMITE_CORPO:
            return None
        try:
            return json.loads(self.rfile.read(n).decode('utf-8'))
        except (ValueError, UnicodeDecodeError):
            return None

    def cookie_sessao(self, token, idade):
        partes = [f'{COOKIE}={token}', 'Path=/', 'HttpOnly', 'SameSite=Strict', f'Max-Age={idade}']
        if self.https or self.headers.get('X-Forwarded-Proto') == 'https':
            partes.append('Secure')
        return '; '.join(partes)

    def usuario_logado(self):
        bruto = self.headers.get('Cookie') or ''
        token = None
        for parte in bruto.split(';'):
            k, _, v = parte.strip().partition('=')
            if k == COOKIE:
                token = v
        if not token:
            return None
        with trava:
            lin = self.con.execute(
            'SELECT u.id, u.nome, u.perfil FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id '
                'WHERE s.token = ? AND s.expira_em > ? AND u.ativo = 1', (token, agora())).fetchone()
        return dict(lin) if lin else None

    # ---- GET
    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        if url.path.startswith('/api/'):
            return self.api_get(url.path[5:], urllib.parse.parse_qs(url.query))
        return self.arquivo(url.path)

    def arquivo(self, caminho):
        nome = urllib.parse.unquote(caminho).lstrip('/') or 'index.html'
        ext = os.path.splitext(nome)[1].lower()
        # Só arquivos da pasta principal do aplicativo, sem subpastas (nada do servidor, do banco ou do .git)
        if '/' in nome or '\\' in nome or nome.startswith('.') or ext not in TIPOS_ARQUIVO:
            return self.responder(404, {'erro': 'não encontrado'})
        alvo = os.path.join(PASTA_APP, nome)
        if not os.path.isfile(alvo):
            return self.responder(404, {'erro': 'não encontrado'})
        with open(alvo, 'rb') as f:
            dados = f.read()
        self.send_response(200)
        self.send_header('Content-Type', TIPOS_ARQUIVO[ext])
        self.send_header('Content-Length', str(len(dados)))
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(dados)

    def api_get(self, rota, consulta):
        with trava:
            return self._api_get(rota, consulta)

    def _api_get(self, rota, consulta):
        u = self.usuario_logado()
        if rota == 'pedidos-especiais' and (u or self.integracao_ok()):
            serie = (consulta.get('numeroSerie') or [''])[0]
            sql = 'SELECT * FROM v_pedidos_especiais' + (' WHERE numero_serie = ?' if serie else '') + ' ORDER BY registrado_em DESC'
            lins = self.con.execute(sql, (serie,) if serie else ()).fetchall()
            return self.responder(200, {'pedidos': [dict(x) for x in lins]})
        if rota == 'eu':
            if not u:
                return self.responder(401, {'servidor': MARCA, 'erro': 'entre com seu nome e senha'})
            return self.responder(200, {'servidor': MARCA, 'usuario': {'nome': u['nome'], 'perfil': u['perfil']}})
        if not u:
            return self.responder(401, {'servidor': MARCA, 'erro': 'sessão expirada'})
        if rota == 'usuarios':
            lins = self.con.execute('SELECT nome, perfil FROM usuarios WHERE ativo = 1 ORDER BY nome').fetchall()
            return self.responder(200, {'usuarios': [dict(x) for x in lins]})
        if rota == 'dados':
            seq = self.con.execute("SELECT valor FROM contador WHERE nome = 'seq'").fetchone()[0]
            lins = self.con.execute('SELECT chave, versao, dados FROM registros WHERE excluido = 0').fetchall()
            return self.responder(200, {'seq': seq, 'registros': [
                {'chave': x['chave'], 'versao': x['versao'], 'dados': json.loads(x['dados'])} for x in lins]})
        if rota == 'mudancas':
            try:
                desde = int((consulta.get('desde') or ['0'])[0])
            except ValueError:
                desde = 0
            seq = self.con.execute("SELECT valor FROM contador WHERE nome = 'seq'").fetchone()[0]
            lins = self.con.execute('SELECT chave, versao, dados, excluido, atualizado_por FROM registros '
                                    'WHERE seq > ? ORDER BY seq', (desde,)).fetchall()
            return self.responder(200, {'seq': seq, 'mudancas': [
                {'chave': x['chave'], 'versao': x['versao'], 'por': x['atualizado_por'],
                 'dados': None if x['excluido'] else json.loads(x['dados'])} for x in lins]})
        return self.responder(404, {'erro': 'rota desconhecida'})

    # ---- POST
    def do_POST(self):
        url = urllib.parse.urlsplit(self.path)
        if not url.path.startswith('/api/'):
            return self.responder(404, {'erro': 'não encontrado'})
        # Proteção simples contra envio a partir de outro site
        origem = self.headers.get('Origin')
        if origem and urllib.parse.urlsplit(origem).netloc != self.headers.get('Host'):
            return self.responder(403, {'erro': 'origem não permitida'})
        rota = url.path[5:]
        corpo = self.ler_json()
        if rota == 'entrar':
            return self.entrar(corpo or {})
        if rota == 'sair':
            u = self.usuario_logado()
            if u:
                with trava, self.con:
                    self.con.execute('DELETE FROM sessoes WHERE usuario_id = ? AND token = ?',
                                     (u['id'], self.token_atual()))
            return self.responder(200, {'ok': True}, {'Set-Cookie': self.cookie_sessao('', 0)})
        u = self.usuario_logado()
        if not u and rota == 'pedido-especial' and self.integracao_ok():
            return self.pedido_especial(corpo, 'Sistema de pedidos')
        if not u:
            return self.responder(401, {'servidor': MARCA, 'erro': 'sessão expirada'})
        if rota == 'pedido-especial':
            return self.pedido_especial(corpo, u['nome'])
        if rota == 'salvar':
            if u['perfil'] == 'Comercial':
                return self.responder(403, {'erro': 'o perfil Comercial é somente leitura'})
            if not isinstance(corpo, dict) or not isinstance(corpo.get('mudancas'), list):
                return self.responder(400, {'erro': 'envio inválido'})
            return self.salvar(u, corpo['mudancas'])
        return self.responder(404, {'erro': 'rota desconhecida'})

    def integracao_ok(self):
        """Sistema de pedidos da TI: cabeçalho Authorization: Bearer <SI_TOKEN_INTEGRACAO>."""
        esperado = os.environ.get('SI_TOKEN_INTEGRACAO', '')
        recebido = (self.headers.get('Authorization') or '').removeprefix('Bearer ').strip()
        return bool(esperado) and hmac.compare_digest(recebido, esperado)

    def pedido_especial(self, ped, quem):
        if not isinstance(ped, dict) or not str(ped.get('pedido') or '').strip():
            return self.responder(400, {'erro': 'falta o texto do pedido especial ("pedido")'})
        with trava, self.con:
            id_pedido = str(ped.get('idPedido') or '').strip()
            if id_pedido:
                ja = self.con.execute("SELECT id FROM registros WHERE tipo = 'tarefa' AND excluido = 0 "
                                      "AND json_extract(dados, '$.pedidoEspecial.idPedido') = ?", (id_pedido,)).fetchone()
                if ja:
                    return self.responder(200, {'ok': True, 'repetido': True, 'id': ja['id']})
            cfg = self.con.execute("SELECT dados FROM registros WHERE chave = 'colecao:config' AND excluido = 0").fetchone()
            gestor = (json.loads(cfg['dados']) or {}).get('gestorSetor', '') if cfg else ''
            t = montar_tarefa_pedido(ped, gestor, quem)
            chave = 'tarefa:' + t['id']
            seq = proximo_seq(self.con)
            self.con.execute('INSERT INTO registros (chave, tipo, id, versao, seq, dados, excluido, atualizado_em, atualizado_por) '
                             'VALUES (?, ?, ?, 1, ?, ?, 0, ?, ?)',
                             (chave, 'tarefa', t['id'], seq, json.dumps(t, ensure_ascii=False), agora(), quem))
            guardar_historico(self.con, 'tarefa', t['id'], t)
        return self.responder(200, {'ok': True, 'id': t['id'], 'quem': t['quem'], 'prazo': t['prazo']})

    def token_atual(self):
        for parte in (self.headers.get('Cookie') or '').split(';'):
            k, _, v = parte.strip().partition('=')
            if k == COOKIE:
                return v
        return ''

    def entrar(self, corpo):
        nome = str(corpo.get('nome') or '').strip()
        senha = str(corpo.get('senha') or '')
        with trava:
            todos = self.con.execute('SELECT id, nome, perfil, senha_hash FROM usuarios WHERE ativo = 1').fetchall()
        # "andre", "André" e "ANDRE" entram do mesmo jeito
        lin = next((x for x in todos if simplificar(x['nome']) == simplificar(nome)), None)
        if not lin or not confere_senha(senha, lin['senha_hash']):
            time.sleep(1.0)  # atrasa tentativas repetidas
            return self.responder(401, {'servidor': MARCA, 'erro': 'Nome ou senha não conferem.'})
        token = secrets.token_urlsafe(32)
        expira = (datetime.now(timezone.utc) + timedelta(days=DIAS_SESSAO)).strftime('%Y-%m-%dT%H:%M:%S.000Z')
        with trava, self.con:
            self.con.execute('DELETE FROM sessoes WHERE expira_em < ?', (agora(),))
            self.con.execute('INSERT INTO sessoes (token, usuario_id, criada_em, expira_em) VALUES (?, ?, ?, ?)',
                             (token, lin['id'], agora(), expira))
        return self.responder(200, {'servidor': MARCA, 'usuario': {'nome': lin['nome'], 'perfil': lin['perfil']}},
                              {'Set-Cookie': self.cookie_sessao(token, DIAS_SESSAO * 86400)})

    def salvar(self, u, mudancas):
        resultados = []
        with trava, self.con:
            for m in mudancas:
                chave = str((m or {}).get('chave') or '')
                tipo, _, id_ = chave.partition(':')
                if tipo not in ('projeto', 'tarefa', 'colecao') or not id_:
                    resultados.append({'chave': chave, 'ok': False, 'erro': 'chave inválida'})
                    continue
                base = int(m.get('versaoBase') or 0)
                dados = m.get('dados')
                atual = self.con.execute('SELECT versao, dados, excluido, atualizado_por FROM registros WHERE chave = ?',
                                         (chave,)).fetchone()
                versao_atual = atual['versao'] if atual else 0
                if versao_atual != base:
                    # Outra pessoa gravou antes: devolve a versão do servidor para o aplicativo decidir
                    resultados.append({'chave': chave, 'ok': False, 'conflito': True, 'versao': versao_atual,
                                       'por': atual['atualizado_por'] if atual else '',
                                       'dados': None if (not atual or atual['excluido']) else json.loads(atual['dados'])})
                    continue
                seq = proximo_seq(self.con)
                nova = versao_atual + 1
                texto = None if dados is None else json.dumps(dados, ensure_ascii=False)
                self.con.execute(
                    'INSERT INTO registros (chave, tipo, id, versao, seq, dados, excluido, atualizado_em, atualizado_por) '
                    'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(chave) DO UPDATE SET versao = excluded.versao, '
                    'seq = excluded.seq, dados = excluded.dados, excluido = excluded.excluido, '
                    'atualizado_em = excluded.atualizado_em, atualizado_por = excluded.atualizado_por',
                    (chave, tipo, id_, nova, seq, texto, 1 if dados is None else 0, agora(), u['nome']))
                guardar_historico(self.con, tipo, id_, dados)
                resultados.append({'chave': chave, 'ok': True, 'versao': nova})
        return self.responder(200, {'resultados': resultados})


def ip_da_rede():
    """Endereço deste computador na rede local (para os colegas abrirem no navegador)."""
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))   # não envia nada; só descobre a placa de rede usada
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return '127.0.0.1'


def servir(banco, endereco, porta, https):
    Atendente.con = abrir_banco(banco)
    Atendente.https = https
    srv = http.server.ThreadingHTTPServer((endereco, porta), Atendente)
    n = Atendente.con.execute('SELECT COUNT(*) FROM usuarios WHERE ativo = 1').fetchone()[0]
    print('=' * 60)
    print(' Sistema da Engenharia de Produto (SI) - servidor ligado')
    print(f' Neste computador:  http://localhost:{porta}')
    print(f' Para os colegas:   http://{ip_da_rede()}:{porta}')
    print(f' Banco de dados:    {os.path.abspath(banco)}')
    print(f' Pessoas cadastradas: {n}' + ('   (cadastre com: piloto "Nome 1" "Nome 2" ...)' if n == 0 else ''))
    print(' Deixe esta janela aberta. Para desligar: Ctrl+C')
    print('=' * 60)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nServidor parado.')


# ---------------------------------------------------------------------
# Comandos de administração
# ---------------------------------------------------------------------
def pedir_senha():
    s1 = getpass.getpass('Senha (mínimo 4 caracteres; não aparece enquanto digita): ')
    s2 = getpass.getpass('Repita a senha: ')
    if s1 != s2:
        sys.exit('As senhas não conferem.')
    if len(s1) < 4:
        sys.exit('A senha precisa ter pelo menos 4 caracteres.')
    return s1


def main():
    ap = argparse.ArgumentParser(description='Servidor do piloto da Engenharia de Produto (SI).')
    ap.add_argument('--banco', default=os.environ.get('SI_BANCO', BANCO_PADRAO), help='arquivo SQLite')
    sub = ap.add_subparsers(dest='comando')
    s = sub.add_parser('servir', help='inicia o servidor (padrão)')
    s.add_argument('--endereco', default=os.environ.get('SI_ENDERECO', '0.0.0.0'))
    s.add_argument('--porta', type=int, default=int(os.environ.get('SI_PORTA', '8080')))
    s.add_argument('--https', action='store_true', help='marca o cookie como Secure (use atrás de um proxy HTTPS)')
    n = sub.add_parser('usuario-novo', help='cadastra uma pessoa')
    n.add_argument('nome')
    n.add_argument('--perfil', choices=PERFIS, default='Engenharia')
    pl = sub.add_parser('piloto', help='cadastra várias pessoas de uma vez, com a mesma senha inicial')
    pl.add_argument('nomes', nargs='+')
    pl.add_argument('--perfil', choices=PERFIS, default='Engenharia')
    t = sub.add_parser('usuario-senha', help='troca a senha de uma pessoa')
    t.add_argument('nome')
    d = sub.add_parser('usuario-desativar', help='impede a pessoa de entrar (mantém o histórico)')
    d.add_argument('nome')
    sub.add_parser('usuarios', help='lista as pessoas cadastradas')
    a = ap.parse_args()

    if a.comando in (None, 'servir'):
        if a.comando is None:
            a.endereco, a.porta, a.https = os.environ.get('SI_ENDERECO', '0.0.0.0'), int(os.environ.get('SI_PORTA', '8080')), False
        return servir(a.banco, a.endereco, a.porta, a.https)

    con = abrir_banco(a.banco)
    if a.comando == 'usuarios':
        for x in con.execute('SELECT nome, perfil, ativo FROM usuarios ORDER BY nome'):
            print(f"{x['nome']:<30} {x['perfil']:<12} {'ativo' if x['ativo'] else 'desativado'}")
        return
    if a.comando == 'piloto':
        print('Senha inicial, igual para todos (cada um pode pedir para trocar depois).')
        senha = pedir_senha()
        with con:
            for nome in a.nomes:
                nome = nome.strip()
                if not nome:
                    continue
                if con.execute('SELECT 1 FROM usuarios WHERE nome = ?', (nome,)).fetchone():
                    print(f'{nome}: já cadastrado(a), mantido.')
                    continue
                con.execute('INSERT INTO usuarios (nome, perfil, senha_hash, criado_em) VALUES (?, ?, ?, ?)',
                            (nome, a.perfil, hash_senha(senha), agora()))
                print(f'{nome}: cadastrado(a) com o perfil {a.perfil}.')
        return
    if a.comando == 'usuario-novo':
        if con.execute('SELECT 1 FROM usuarios WHERE nome = ?', (a.nome,)).fetchone():
            sys.exit(f'Já existe uma pessoa chamada {a.nome}.')
        senha = pedir_senha()
        with con:
            con.execute('INSERT INTO usuarios (nome, perfil, senha_hash, criado_em) VALUES (?, ?, ?, ?)',
                        (a.nome, a.perfil, hash_senha(senha), agora()))
        print(f'{a.nome} cadastrado(a) com o perfil {a.perfil}.')
        return
    lin = con.execute('SELECT id FROM usuarios WHERE nome = ?', (a.nome,)).fetchone()
    if not lin:
        sys.exit(f'Não encontrei {a.nome}. Veja a lista com: usuarios')
    with con:
        if a.comando == 'usuario-senha':
            con.execute('UPDATE usuarios SET senha_hash = ? WHERE id = ?', (hash_senha(pedir_senha()), lin['id']))
            con.execute('DELETE FROM sessoes WHERE usuario_id = ?', (lin['id'],))
            print('Senha trocada. As sessões abertas foram encerradas.')
        elif a.comando == 'usuario-desativar':
            con.execute('UPDATE usuarios SET ativo = 0 WHERE id = ?', (lin['id'],))
            con.execute('DELETE FROM sessoes WHERE usuario_id = ?', (lin['id'],))
            print(f'{a.nome} não consegue mais entrar. O histórico foi mantido.')


if __name__ == '__main__':
    main()
