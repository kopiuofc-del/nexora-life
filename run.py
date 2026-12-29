#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Atalho: sobe o servidor do NEXORA LIFE (front-end e back-end juntos)."""

import os
import runpy
import sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
SERVIDOR = os.path.join(RAIZ, 'server', 'app.py')

if not os.path.isfile(SERVIDOR):
    print('Nao encontrei server/app.py em ' + SERVIDOR)
    sys.exit(1)

sys.argv = [SERVIDOR] + sys.argv[1:]
runpy.run_path(SERVIDOR, run_name='__main__')
