#!/usr/bin/env python3
"""Servidor local do NEXORA LIFE.

Uso:  python run.py

Serve a pasta do projeto em http://localhost:8000 e abre o navegador.
Sem instalacao, sem dependencia, so Python 3.
"""

import http.server
import os
import socketserver
import sys
import threading
import webbrowser

PORTA_INICIAL = 8000
TENTATIVAS = 20
RAIZ = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        # Evita o navegador guardar versao velha durante o desenvolvimento.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, format, *args):
        pass


class Servidor(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    servidor = None
    porta = PORTA_INICIAL

    for _ in range(TENTATIVAS):
        try:
            servidor = Servidor(('127.0.0.1', porta), Handler)
            break
        except OSError:
            porta += 1

    if servidor is None:
        print('Nenhuma porta livre entre %d e %d.' % (PORTA_INICIAL, PORTA_INICIAL + TENTATIVAS - 1))
        return 1

    url = 'http://localhost:%d/index.html' % porta

    print('')
    print('  NEXORA LIFE rodando em ' + url)
    print('  Ctrl+C ou feche esta janela para parar.')
    print('')

    threading.Timer(0.7, lambda: webbrowser.open(url)).start()

    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print('\nParado.')
    finally:
        servidor.server_close()

    return 0


if __name__ == '__main__':
    sys.exit(main())
