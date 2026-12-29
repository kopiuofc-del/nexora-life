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
- Nivel: 400 XP para sair do nivel 1, mais 200 por nivel seguinte.
- XP salvo antes da escala nova e multiplicado por 4 ao carregar, para preservar o nivel.
- Habito vale XP uma vez por dia e soma sequencia.
- A sequencia do habito e calculada pelo historico de dias cumpridos, nao por um contador solto.

## Estado

- onboarding com perfil (so estudo, so trabalho, os dois), plano manual ou gerado e disponibilidade
- tela de hoje com saudacao, proximo bloco, tempo planejado, tarefas feitas e XP da semana
- agenda dos proximos 7 dias com pausa de 5 min entre blocos
- tarefas com titulo, descricao, minutos, complexidade de 1 a 5, prioridade, prazo e etiquetas
- estados de tarefa: pendente, em andamento, pausada, concluida, cancelada
- editar, duplicar, excluir, concluir e reabrir tarefa
- buscar por texto e filtrar por estado
- tarefas atrasadas com opcao de reorganizar
- metas com categoria, prazo, estado e marcos
- projetos com meta vinculada, prazo, prioridade e estado
- tarefa vinculada a uma meta e a um projeto
- progresso real: tarefas concluidas e marcos marcados, nunca percentual inventado
- aviso de meta com prazo chegando no Hoje
- habitos com frequencia diaria, dias especificos ou semanal
- desfazer habito cumprido, devolvendo o XP
- registro de XP por evento, com o valor exato creditado em cada tarefa
- progresso com grafico de 7, 30 e 90 dias e evolucao das metas
- ajustes de perfil e disponibilidade, backup em JSON
- PWA instalavel com funcionamento offline
- conta com email e senha, sincronizacao entre aparelhos e resolucao de conflito

## Testes

- `tests.html` no navegador: 39 casos do motor, do habito e da migracao
- `python server/app.py --teste`: 10 checagens do back-end

## Estrutura

```
index.html
manifest.webmanifest       instalacao como app
sw.js                      cache offline, versao v4
server/app.py              back-end: API, banco SQLite, sessao
server/nexora.db           banco local, fora do git
run.py                     atalho para subir o servidor
INICIAR.bat / INICIAR.sh   atalho de um clique
css/style.css              identidade visual
css/conta.css              tela de conta e selo de sync
css/metas.css              metas, projetos, marcos e barra de progresso
js/store.js                leitura, escrita, validacao, migracao e backup
js/sync.js                 cliente da API: conta, sync e conflito
js/game.js                 niveis, datas e sequencia de habito
js/app.js                  onboarding, telas e eventos
js/engine/complexity.js    complexidade e conversao em XP
js/engine/scheduler.js     encaixe das tarefas na semana
js/engine/planner.js       gerador de plano por regras
tests.html                 testes do motor
assets/img/brand/          marca e favicon em SVG
docs/                      escopo, produto, estrutura, imagens, execucao e backend
```

## Proximas fases

1. Fase 3: Nexora AI local via Ollama
2. Fase 4: exportacao ICS e calendario
3. Fase 5: producao
