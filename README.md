# NEXORA LIFE

Plataforma de gestao pessoal gamificada. Identidade preta, roxa e azul neon.

- Escopo v1: [`docs/PLANO.md`](docs/PLANO.md)
- Definicao v2, com conta e back-end: [`docs/PRODUTO.md`](docs/PRODUTO.md)
- Estrutura: dados, telas, textos e criterios de aceite: [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md)
- Mapa de imagens: [`docs/IMAGENS.md`](docs/IMAGENS.md)

## Estado

App local completo, sem login:

- onboarding com perfil (so estudo, so trabalho, os dois), plano manual ou gerado e disponibilidade
- agenda dos proximos 7 dias montada pelo motor de encaixe
- tela de hoje com proximo bloco, blocos do dia e habitos
- tarefas com minutos, complexidade de 1 a 5, prioridade e prazo
- XP = minutos x fator da complexidade, niveis e sequencia de habitos
- progresso com grafico de XP dos ultimos 7 dias
- ajustes de perfil e disponibilidade, backup em JSON

## Rodar local

Abra `index.html` direto no navegador, ou sirva a pasta:

```bash
python -m http.server 8000
```

E acesse `http://localhost:8000`.

## Testes do motor

Abra `tests.html` no navegador. Ele roda os casos do motor de XP, de agenda e do gerador de plano e mostra PASS ou FAIL.

## Publicar de graca

Settings > Pages > Deploy from branch > main > / (root).

## Estrutura

```
index.html
css/style.css             identidade visual
js/store.js               leitura, escrita, validacao e backup
js/game.js                niveis, datas e formatacao
js/app.js                 onboarding, telas e eventos
js/engine/complexity.js   complexidade e conversao em XP
js/engine/scheduler.js    encaixe das tarefas na semana
js/engine/planner.js      gerador de plano por regras
tests.html                testes do motor
assets/img/brand/         marca e favicon em SVG
docs/                     escopo, produto, estrutura e imagens
```

## Proximas fases

1. Backend FastAPI, contas e sincronizacao
2. Deploy e PWA
3. LLM local opcional
