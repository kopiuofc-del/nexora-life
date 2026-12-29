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

**Atalho:** duplo clique em `INICIAR.bat` no Windows, ou `./INICIAR.sh` no Linux e macOS.

**So front-end, sem back-end:** `python -m http.server 8000`

**Online:** Settings > Pages > Deploy from branch > main > / (root). Fica em `https://kopiuofc-del.github.io/nexora-life/`. Pages nao roda Python, entao online nesse modo o app fica sem conta.

## Estado

- onboarding com perfil (so estudo, so trabalho, os dois), plano manual ou gerado e disponibilidade
- agenda dos proximos 7 dias montada pelo motor de encaixe
- tela de hoje com proximo bloco, blocos do dia e habitos
- tarefas com minutos, complexidade de 1 a 5, prioridade e prazo
- XP = minutos x fator da complexidade, niveis e sequencia de habitos
- progresso com grafico de XP dos ultimos 7 dias
- ajustes de perfil e disponibilidade, backup em JSON
- PWA instalavel com funcionamento offline
- conta com email e senha, sessao por token e sincronizacao entre aparelhos

## Testes

- `tests.html` no navegador: motor de XP, agenda e gerador de plano
- `python server/app.py --teste`: hash, validacao de email e bloqueio de caminho

## Estrutura

```
index.html
manifest.webmanifest       instalacao como app
sw.js                      cache offline
server/app.py              back-end: API, banco SQLite, sessao
server/nexora.db           banco local, fora do git
run.py                     atalho para subir o servidor
INICIAR.bat / INICIAR.sh   atalho de um clique
css/style.css              identidade visual
css/conta.css              tela de conta
js/store.js                leitura, escrita, validacao e backup
js/sync.js                 cliente da API: conta e sincronizacao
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

1. Deploy do back-end em Render ou Cloud Run, com Postgres
2. Exportar a semana em .ics para o calendario
3. Google Calendar via OAuth
4. LLM local opcional
