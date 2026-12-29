# NEXORA LIFE

Plataforma de gestao pessoal gamificada. Identidade preta, roxa e azul neon.

- Escopo v1: [`docs/PLANO.md`](docs/PLANO.md)
- Definicao v2, com conta e back-end: [`docs/PRODUTO.md`](docs/PRODUTO.md)
- Estrutura: dados, telas, textos e criterios de aceite: [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md)
- Mapa de imagens: [`docs/IMAGENS.md`](docs/IMAGENS.md)

## Estado

Base jogavel: missoes, habitos, XP, niveis, sequencia e backup em JSON.
Motor de complexidade e de agenda prontos, ainda sem tela.
Marca em SVG e favicon.

## Rodar local

Abra `index.html` direto no navegador, ou sirva a pasta:

```bash
python -m http.server 8000
```

E acesse `http://localhost:8000`.

## Testes do motor

Abra `tests.html` no navegador. Ele roda os casos do motor de XP e de agenda e mostra PASS ou FAIL.

## Publicar de graca

Settings > Pages > Deploy from branch > main > / (root).

## Estrutura

```
index.html
css/style.css             identidade visual
js/store.js               leitura, escrita, backup e validacao dos dados
js/game.js                regras de XP e nivel
js/app.js                 interface e eventos
js/engine/complexity.js   complexidade e conversao em XP
js/engine/scheduler.js    encaixe das tarefas na semana
tests.html                testes do motor
assets/img/brand/         marca e favicon em SVG
docs/PLANO.md             escopo v1
docs/PRODUTO.md           definicao v2, com conta e back-end
docs/ESTRUTURA.md         dados, telas, textos, criterios
docs/IMAGENS.md           mapa de imagens
```

## Proximas fases

1. Tela da semana usando o motor de agenda
2. Backend FastAPI, contas e sincronizacao
3. Gerador de plano por regras
4. Deploy e PWA
5. LLM local opcional
