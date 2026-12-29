# NEXORA LIFE

Plataforma de gestao pessoal gamificada. Identidade preta, roxa e azul neon.

Escopo completo, arquitetura e fases em [`docs/PLANO.md`](docs/PLANO.md).

## Fase atual

Missoes, habitos, XP, niveis, sequencia e backup.

- **Missoes**: tarefas unicas. Concluiu, ganhou XP. Reabrir desconta o XP.
- **Habitos**: valem XP uma vez por dia. A sequencia sobe se o dia anterior foi cumprido.
- **Nivel**: sair do nivel 1 custa 100 XP, e cada nivel seguinte custa 50 a mais.
- **Backup**: exporta um .json com tudo e importa de volta em qualquer navegador.

## Stack

HTML, CSS e JavaScript puros. Sem build, sem dependencia, sem backend.
Os dados ficam no localStorage do navegador.

## Rodar local

Abra `index.html` direto no navegador, ou sirva a pasta:

```bash
python -m http.server 8000
```

E acesse `http://localhost:8000`.

## Publicar de graca

Settings > Pages > Deploy from branch > main > / (root).

## Estrutura

```
index.html
css/style.css     identidade visual
js/store.js       leitura, escrita, backup e validacao dos dados
js/game.js        regras de XP e nivel
js/app.js         interface e eventos
docs/PLANO.md     escopo, arquitetura e fases
```

## Proximas fases

1. Painel do dia: rotina, foco e fechamento do dia
2. Metas e projetos de longo prazo
3. Financas
4. IA local (Ollama) com backend Python
5. PWA e publicacao
