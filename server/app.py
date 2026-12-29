#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NEXORA LIFE - back-end.

Somente biblioteca padrao: sem pip, sem venv, sem internet.
Banco SQLite em server/nexora.db. Tambem serve o front-end da raiz.

    python server/app.py
    python server/app.py --porta 9000 --host 0.0.0.0
    python server/app.py --teste

Variavel de ambiente opcional:
    NEXORA_ORIGEM  origem liberada para CORS, ex: https://kopiuofc-del.github.io
                   vazio por padrao, sem CORS
"""

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import socket
import sqlite3
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AQUI = os.path.dirname(os.path.abspath(__file__))
BANCO = os.path.join(AQUI, 'nexora.db')

PORTA_PADRAO = 8000
HOST_PADRAO = '127.0.0.1'
ORIGEM_CORS = os.environ.get('NEXORA_ORIGEM', '').strip()

ITERACOES = 200000
DIAS_SESSAO = 30
LIMITE_CORPO = 512 * 1024
LIMITE_ESTADO = 512 * 1024
LIMITE_TENTATIVAS = 12
JANELA_TENTATIVAS = 300

PASTAS_BLOQUEADAS = {'.git', '.github', 'server'}

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')

mimetypes.add_type('application/manifest+json', '.webmanifest')
mimetypes.add_type('image/svg+xml', '.svg')

_tentativas = {}
_trava = threading.Lock()


# --------------------------------------------------------------- utilidades

def agora_iso():
    return time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())


def iso_futuro(dias):
    return time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + dias * 86400))


# ------------------------------------------------------------------- senhas

def gerar_hash(senha):
    sal = secrets.token_bytes(16)
    chave = hashlib.pbkdf2_hmac('sha256', senha.encode('utf-8'), sal, ITERACOES)
    return 'pbkdf2_sha256$%d$%s$%s' % (
        ITERACOES,
        base64.b64encode(sal).decode('ascii'),
        base64.b64encode(chave).decode('ascii'),
    )


def conferir_senha(senha, guardado):
    try:
        algoritmo, iteracoes, sal_b64, chave_b64 = guardado.split('$')
    except (ValueError, AttributeError):
        return False

    if algoritmo != 'pbkdf2_sha256':
        return False

    try:
        sal = base64.b64decode(sal_b64)
        esperado = base64.b64decode(chave_b64)
        calculado = hashlib.pbkdf2_hmac('sha256', senha.encode('utf-8'), sal, int(iteracoes))
    except (ValueError, TypeError):
        return False

    return hmac.compare_digest(esperado, calculado)


def hash_token(token):
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def normalizar_email(valor):
    if not isinstance(valor, str):
        return None
    texto = valor.strip().lower()
    if len(texto) > 120 or not EMAIL_RE.match(texto):
        return None
    return texto


# -------------------------------------------------------------------- banco

def conectar():
    con = sqlite3.connect(BANCO, timeout=5)
    con.row_factory = sqlite3.Row
    con.execute('PRAGMA foreign_keys = ON')
    return con


def criar_banco():
    con = conectar()
    try:
        con.execute('PRAGMA journal_mode = WAL')
        con.executescript(
            'CREATE TABLE IF NOT EXISTS usuarios ('
            '  id TEXT PRIMARY KEY,'
            '  email TEXT UNIQUE NOT NULL,'
            '  nome TEXT NOT NULL DEFAULT \'\','
            '  senha_hash TEXT NOT NULL,'
            '  criado_em TEXT NOT NULL'
            ');'
            'CREATE TABLE IF NOT EXISTS sessoes ('
            '  token_hash TEXT PRIMARY KEY,'
            '  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,'
            '  criado_em TEXT NOT NULL,'
            '  expira_em TEXT NOT NULL'
            ');'
            'CREATE TABLE IF NOT EXISTS estados ('
            '  usuario_id TEXT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,'
            '  conteudo TEXT NOT NULL,'
            '  atualizado_em TEXT NOT NULL,'
            '  revisao INTEGER NOT NULL DEFAULT 0'
            ');'
        )

        # Bancos antigos nao tem a coluna revisao.
        colunas = [linha[1] for linha in con.execute('PRAGMA table_info(estados)')]
        if 'revisao' not in colunas:
            con.execute('ALTER TABLE estados ADD COLUMN revisao INTEGER NOT NULL DEFAULT 0')

        con.commit()
    finally:
        con.close()


def abrir_sessao(con, usuario_id):
    token = secrets.token_urlsafe(32)
    con.execute(
        'INSERT INTO sessoes (token_hash, usuario_id, criado_em, expira_em) VALUES (?, ?, ?, ?)',
        (hash_token(token), usuario_id, agora_iso(), iso_futuro(DIAS_SESSAO)),
    )
    return token


def usuario_por_token(token):
    con = conectar()
    try:
        linha = con.execute(
            'SELECT u.id, u.email, u.nome FROM sessoes s '
            'JOIN usuarios u ON u.id = s.usuario_id '
            'WHERE s.token_hash = ? AND s.expira_em > ?',
            (hash_token(token), agora_iso()),
        ).fetchone()
        return dict(linha) if linha else None
    finally:
        con.close()


# -------------------------------------------------------------- limite de ip

def permitido(ip):
    agora = time.time()
    with _trava:
        fila = [t for t in _tentativas.get(ip, []) if agora - t < JANELA_TENTATIVAS]
        if len(fila) >= LIMITE_TENTATIVAS:
            _tentativas[ip] = fila
            return False
        fila.append(agora)
        _tentativas[ip] = fila
        return True


# ------------------------------------------------------------- arquivo estatico

def partes_do_caminho(caminho):
    limpo = unquote(caminho or '/')
    if limpo in ('', '/'):
        limpo = '/index.html'
    relativo = limpo.lstrip('/').replace('\\', '/')
    return [p for p in relativo.split('/') if p not in ('', '.')]


def caminho_seguro(caminho):
    partes = partes_do_caminho(caminho)

    if any(p == '..' for p in partes):
        return None
    if any(p.startswith('.') for p in partes):
        return None
    if partes and partes[0] in PASTAS_BLOQUEADAS:
        return None

    return os.path.join(RAIZ, *partes)


# ------------------------------------------------------------------ servidor

class Handler(BaseHTTPRequestHandler):
    server_version = 'NexoraLife/2.1'
    protocol_version = 'HTTP/1.1'

    # -------- respostas --------

    def cors(self):
        if ORIGEM_CORS:
            self.send_header('Access-Control-Allow-Origin', ORIGEM_CORS)
            self.send_header('Vary', 'Origin')

    def responder(self, codigo, dados):
        corpo = json.dumps(dados, ensure_ascii=False).encode('utf-8')
        self.send_response(codigo)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corpo)))
        self.send_header('Cache-Control', 'no-store')
        self.cors()
        self.end_headers()
        try:
            self.wfile.write(corpo)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def falha_interna(self, erro):
        # Nunca revela detalhe interno para o cliente.
        print('[NEXORA] erro interno em %s: %s' % (self.command, type(erro).__name__))
        try:
            self.responder(500, {'erro': 'Erro interno'})
        except Exception:
            pass

    def ler_json(self):
        try:
            tamanho = int(self.headers.get('Content-Length') or 0)
        except (TypeError, ValueError):
            return None

        if tamanho <= 0 or tamanho > LIMITE_CORPO:
            return None

        bruto = self.rfile.read(tamanho)

        try:
            dados = json.loads(bruto.decode('utf-8'))
        except (UnicodeDecodeError, ValueError):
            return None

        return dados if isinstance(dados, dict) else None

    def token_do_pedido(self):
        cabecalho = self.headers.get('Authorization') or ''
        if not cabecalho.lower().startswith('bearer '):
            return None
        token = cabecalho[7:].strip()
        return token or None

    def usuario_da_sessao(self):
        token = self.token_do_pedido()
        if not token:
            return None
        return usuario_por_token(token)

    # -------- entrada --------

    def do_GET(self):
        try:
            self.rota_get()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as erro:
            self.falha_interna(erro)

    def do_POST(self):
        try:
            self.rota_post()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as erro:
            self.falha_interna(erro)

    def do_PUT(self):
        try:
            self.rota_put()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as erro:
            self.falha_interna(erro)

    def do_DELETE(self):
        try:
            self.rota_delete()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as erro:
            self.falha_interna(erro)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Allow', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type')
        self.send_header('Content-Length', '0')
        self.cors()
        self.end_headers()

    # -------- rotas --------

    def rota_get(self):
        caminho = urlparse(self.path).path

        if caminho == '/api/health':
            return self.responder(200, {'ok': True, 'app': 'NEXORA LIFE', 'versao': 2})

        if caminho == '/api/me':
            usuario = self.usuario_da_sessao()
            if not usuario:
                return self.responder(401, {'erro': 'Sessao expirada'})
            return self.responder(200, {'usuario': usuario})

        if caminho == '/api/estado':
            return self.rota_ler_estado()

        if caminho.startswith('/api/'):
            return self.responder(404, {'erro': 'Rota desconhecida'})

        return self.servir_arquivo(caminho)

    def rota_post(self):
        caminho = urlparse(self.path).path

        if caminho == '/api/auth/registrar':
            return self.rota_registrar()

        if caminho == '/api/auth/entrar':
            return self.rota_entrar()

        if caminho == '/api/auth/sair':
            return self.rota_sair()

        return self.responder(404, {'erro': 'Rota desconhecida'})

    def rota_put(self):
        caminho = urlparse(self.path).path

        if caminho == '/api/estado':
            return self.rota_salvar_estado()

        return self.responder(404, {'erro': 'Rota desconhecida'})

    def rota_delete(self):
        caminho = urlparse(self.path).path

        if caminho == '/api/conta':
            return self.rota_excluir_conta()

        return self.responder(404, {'erro': 'Rota desconhecida'})

    # -------- auth --------

    def rota_registrar(self):
        if not permitido(self.client_address[0]):
            return self.responder(429, {'erro': 'Muitas tentativas. Espere alguns minutos.'})

        dados = self.ler_json()
        if dados is None:
            return self.responder(400, {'erro': 'Corpo invalido'})

        email = normalizar_email(dados.get('email'))
        senha = dados.get('senha') if isinstance(dados.get('senha'), str) else ''
        nome = dados.get('nome').strip()[:40] if isinstance(dados.get('nome'), str) else ''

        if not email:
            return self.responder(400, {'erro': 'Email invalido'})

        if len(senha) < 8:
            return self.responder(400, {'erro': 'A senha precisa de 8 caracteres'})

        con = conectar()
        try:
            existe = con.execute('SELECT 1 FROM usuarios WHERE email = ?', (email,)).fetchone()
            if existe:
                return self.responder(409, {'erro': 'Esse email ja tem conta. Tenta entrar.'})

            usuario_id = secrets.token_hex(8)
            con.execute(
                'INSERT INTO usuarios (id, email, nome, senha_hash, criado_em) VALUES (?, ?, ?, ?, ?)',
                (usuario_id, email, nome, gerar_hash(senha), agora_iso()),
            )
            token = abrir_sessao(con, usuario_id)
            con.commit()
        except sqlite3.IntegrityError:
            return self.responder(409, {'erro': 'Esse email ja tem conta. Tenta entrar.'})
        finally:
            con.close()

        return self.responder(201, {
            'token': token,
            'usuario': {'id': usuario_id, 'email': email, 'nome': nome},
        })

    def rota_entrar(self):
        if not permitido(self.client_address[0]):
            return self.responder(429, {'erro': 'Muitas tentativas. Espere alguns minutos.'})

        dados = self.ler_json()
        if dados is None:
            return self.responder(400, {'erro': 'Corpo invalido'})

        email = normalizar_email(dados.get('email'))
        senha = dados.get('senha') if isinstance(dados.get('senha'), str) else ''

        if not email or not senha:
            return self.responder(400, {'erro': 'Email ou senha errados.'})

        con = conectar()
        try:
            linha = con.execute(
                'SELECT id, email, nome, senha_hash FROM usuarios WHERE email = ?',
                (email,),
            ).fetchone()

            if not linha or not conferir_senha(senha, linha['senha_hash']):
                return self.responder(401, {'erro': 'Email ou senha errados.'})

            token = abrir_sessao(con, linha['id'])
            con.commit()
        finally:
            con.close()

        return self.responder(200, {
            'token': token,
            'usuario': {'id': linha['id'], 'email': linha['email'], 'nome': linha['nome']},
        })

    def rota_sair(self):
        token = self.token_do_pedido()
        if not token:
            return self.responder(400, {'erro': 'Sem token'})

        con = conectar()
        try:
            con.execute('DELETE FROM sessoes WHERE token_hash = ?', (hash_token(token),))
            con.commit()
        finally:
            con.close()

        return self.responder(200, {'ok': True})

    # -------- estado --------

    def rota_ler_estado(self):
        usuario = self.usuario_da_sessao()
        if not usuario:
            return self.responder(401, {'erro': 'Sessao expirada'})

        con = conectar()
        try:
            linha = con.execute(
                'SELECT conteudo, atualizado_em, revisao FROM estados WHERE usuario_id = ?',
                (usuario['id'],),
            ).fetchone()
        finally:
            con.close()

        if not linha:
            return self.responder(200, {
                'usuario': usuario,
                'estado': None,
                'atualizado_em': None,
                'revisao': 0,
            })

        try:
            estado = json.loads(linha['conteudo'])
        except ValueError:
            estado = None

        return self.responder(200, {
            'usuario': usuario,
            'estado': estado,
            'atualizado_em': linha['atualizado_em'],
            'revisao': linha['revisao'],
        })

    def rota_salvar_estado(self):
        usuario = self.usuario_da_sessao()
        if not usuario:
            return self.responder(401, {'erro': 'Sessao expirada'})

        dados = self.ler_json()
        if dados is None:
            return self.responder(400, {'erro': 'Corpo invalido'})

        estado = dados.get('estado')
        if not isinstance(estado, dict):
            return self.responder(400, {'erro': 'Estado invalido'})

        conteudo = json.dumps(estado, ensure_ascii=False)
        if len(conteudo) > LIMITE_ESTADO:
            return self.responder(413, {'erro': 'Estado grande demais'})

        revisao_informada = dados.get('revisao')
        try:
            revisao_informada = int(revisao_informada) if revisao_informada is not None else None
        except (TypeError, ValueError):
            return self.responder(400, {'erro': 'Revisao invalida'})

        agora = agora_iso()
        con = conectar()
        try:
            atual = con.execute(
                'SELECT revisao, conteudo, atualizado_em FROM estados WHERE usuario_id = ?',
                (usuario['id'],),
            ).fetchone()

            if atual is None:
                nova = 1
                con.execute(
                    'INSERT INTO estados (usuario_id, conteudo, atualizado_em, revisao) VALUES (?, ?, ?, ?)',
                    (usuario['id'], conteudo, agora, nova),
                )
            else:
                # Cliente antigo, sem revisao, sobrescreve como antes.
                if revisao_informada is not None and revisao_informada != atual['revisao']:
                    remoto = None
                    try:
                        remoto = json.loads(atual['conteudo'])
                    except ValueError:
                        remoto = None

                    return self.responder(409, {
                        'erro': 'Conflito',
                        'revisao': atual['revisao'],
                        'atualizado_em': atual['atualizado_em'],
                        'estado': remoto,
                    })

                nova = atual['revisao'] + 1
                con.execute(
                    'UPDATE estados SET conteudo = ?, atualizado_em = ?, revisao = ? WHERE usuario_id = ?',
                    (conteudo, agora, nova, usuario['id']),
                )

            con.commit()
        finally:
            con.close()

        return self.responder(200, {'ok': True, 'atualizado_em': agora, 'revisao': nova})

    def rota_excluir_conta(self):
        usuario = self.usuario_da_sessao()
        if not usuario:
            return self.responder(401, {'erro': 'Sessao expirada'})

        con = conectar()
        try:
            con.execute('DELETE FROM usuarios WHERE id = ?', (usuario['id'],))
            con.commit()
        finally:
            con.close()

        return self.responder(200, {'ok': True})

    # -------- arquivo --------

    def servir_arquivo(self, caminho):
        alvo = caminho_seguro(caminho)

        if not alvo or not os.path.isfile(alvo):
            return self.responder(404, {'erro': 'Nao encontrado'})

        tipo = mimetypes.guess_type(alvo)[0] or 'application/octet-stream'

        try:
            with open(alvo, 'rb') as arquivo:
                corpo = arquivo.read()
        except OSError:
            return self.responder(500, {'erro': 'Falha ao ler o arquivo'})

        self.send_response(200)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(corpo)))
        self.send_header('Cache-Control', 'no-store')
        self.cors()
        self.end_headers()

        try:
            self.wfile.write(corpo)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, format, *args):
        pass


# ------------------------------------------------------------------ autoteste

def autoteste():
    falhas = []

    guardado = gerar_hash('senha-de-teste')
    if not conferir_senha('senha-de-teste', guardado):
        falhas.append('hash nao confere com a senha certa')
    if conferir_senha('outra-senha', guardado):
        falhas.append('hash aceitou senha errada')
    if normalizar_email('Yago@Exemplo.com ') != 'yago@exemplo.com':
        falhas.append('email nao foi normalizado')
    if normalizar_email('sem-arroba') is not None:
        falhas.append('email invalido foi aceito')
    if len(hash_token('abc')) != 64:
        falhas.append('hash de token com tamanho errado')
    if caminho_seguro('/css/style.css') is None:
        falhas.append('caminho valido foi bloqueado')
    if caminho_seguro('/server/nexora.db') is not None:
        falhas.append('caminho bloqueado foi liberado')
    if caminho_seguro('/../etc/passwd') is not None:
        falhas.append('travessia de diretorio foi liberada')
    if caminho_seguro('/') is None:
        falhas.append('raiz deveria virar index.html')
    if caminho_seguro('/.git/config') is not None:
        falhas.append('dotfile foi liberado')

    if falhas:
        print('FALHAS:')
        for f in falhas:
            print(' - ' + f)
        return 1

    print('Autoteste do back-end: 10 de 10 passaram.')
    return 0


def ip_local():
    try:
        return socket.gethostbyname(socket.gethostname())
    except OSError:
        return None


def main():
    if '--teste' in sys.argv:
        return autoteste()

    porta = PORTA_PADRAO
    if '--porta' in sys.argv:
        try:
            porta = int(sys.argv[sys.argv.index('--porta') + 1])
        except (IndexError, ValueError):
            print('Porta invalida.')
            return 1

    host = HOST_PADRAO
    if '--host' in sys.argv:
        try:
            host = sys.argv[sys.argv.index('--host') + 1]
        except IndexError:
            print('Host invalido.')
            return 1

    criar_banco()

    servidor = None
    for _ in range(20):
        try:
            servidor = ThreadingHTTPServer((host, porta), Handler)
            break
        except OSError:
            porta += 1

    if servidor is None:
        print('Nenhuma porta livre a partir da escolhida.')
        return 1

    endereco = 'http://localhost:%d/' % porta

    print('')
    print('  NEXORA LIFE rodando em ' + endereco)
    print('  Back-end ativo: contas e sincronizacao')
    print('  Banco: ' + BANCO)

    if host == '0.0.0.0':
        ip = ip_local()
        if ip:
            print('  Na rede local: http://%s:%d/' % (ip, porta))
        print('  Atencao: a porta esta aberta para a rede local.')

    if ORIGEM_CORS:
        print('  CORS liberado para: ' + ORIGEM_CORS)

    print('  Ctrl+C ou feche esta janela para parar.')
    print('')

    threading.Timer(0.8, lambda: webbrowser.open(endereco)).start()

    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print('\nParado.')
    finally:
        servidor.server_close()

    return 0


if __name__ == '__main__':
    sys.exit(main())
