# NEXORA LIFE

Plataforma de gestao pessoal gamificada. Identidade preta, roxa e azul neon.

- Escopo v1: [`docs/PLANO.md`](docs/PLANO.md)
- Definicao v2: [`docs/PRODUTO.md`](docs/PRODUTO.md)
- Estrutura: dados, telas, textos e criterios: [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md)
- Mapa de imagens: [`docs/IMAGENS.md`](docs/IMAGENS.md)
- Como rodar online e local: [`docs/EXECUCAO.md`](docs/EXECUCAO.md)
- Back-end, API e seguranca: [`docs/BACKEND.md`](docs/BACKEND.md)

## Rodar

**Com back-end (recomendado):** `python server/app.py`

Serve app e API em `http://localhost:8000` e abre o navegador. Cria `server/nexora.db` na primeira execucao.

**Atalho:** duplo clique em `INICIAR.bat` no Windows, ou `bash INICIAR.sh` no Linux e macOS.

**So front-end, sem back-end:** `python -m http.server 8000`

**Online:** Settings > Pages > Deploy from branch > main > / (root). Pages nao roda Python, entao online nesse modo o app fica sem conta.

## Regras de jogo

- XP da tarefa = minutos x complexidade. 30 min nivel 3 = 90 XP. 60 min nivel 5 = 300 XP.
- Nivel: 400 XP para sair do nivel 1, mais 200 por nivel seguinte. A curva e 4x a anterior.
- XP salvo antes dessa mudanca e multiplicado por 4 ao carregar, para preservar o nivel.
- Habito vale XP uma vez por dia e soma sequencia.

## Estado

- onboarding com perfil (so estudo, so trabalho, os dois), plano manual ou gerado e disponibilidade
- agenda dos proximos 7 dias montada pelo motor de encaixe
- tela de hoje com proximo bloco, blocos do dia e habitos
- tarefas com minutos, complexidade de 1 a 5, prioridade e prazo
- XP, niveis e sequencia de habitos
- progresso com grafico de XP dos ultimos 7 dias
- ajustes de perfil e disponibilidade, backup em JSON
- PWA instalavel com funcionamento offline
- conta com email e senha, sessao por token e sincronizacao entre aparelhos
- selo de sincronizacao no topo: PENDENTE, SINCRONIZANDO, SINCRONIZADO, SEM SYNC ou CONFLITO
- conflito de sincronizacao resolvido pelo usuario, sem sobrescrever em silencio

## Testes

- `tests.html` no navegador: motor de XP, agenda e gerador de plano (25 casos)
- `python server/app.py --teste`: hash, validacao de email e bloqueio de caminho (10 checagens)

## Estrutura

```
index.html
manifest.webmanifest       instalacao como app
sw.js                      cache offline, versao v2
server/app.py              back-end: API, banco SQLite, sessao
server/nexora.db           banco local, fora do git
run.py                     atalho para subir o servidor
INICIAR.bat / INICIAR.sh   atalho de um clique
css/style.css              identidade visual
css/conta.css              tela de conta e selo de sync
js/store.js                leitura, escrita, validacao, migracao e backup
js/sync.js                 cliente da API: conta, sync e conflito
js/game.js                 niveis, datas e formatacao
js/app.js                  onboarding, telas e eventos
js/engine/complexity.js    complexidade e conversao em XP
js/engine/scheduler.js     encaixe das tarefas na semana
js/engine/planner.js       gerador de plano por regras
tests.html                 testes do motor
assets/img/brand/          marca e favicon em SVG
docs/                      escopo, produto, estrutura, imagens, execucao e backend
```

## Proximas fases

1. Fase 1: edicao de tarefa, estados, desfazer habito, registro de XP, metas e projetos
2. Fase 3: Nexora AI local via Ollama
3. Fase 4: exportacao ICS e calendario
4. Fase 5: producao
