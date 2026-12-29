# NEXORA LIFE

Plataforma de gestao pessoal gamificada. Identidade preta, roxa e azul neon.

## Fase atual

Missoes, habitos, XP, niveis e sequencia.

- **Missoes**: tarefas unicas. Concluiu, ganhou XP. Reabrir desconta o XP.
- **Habitos**: valem XP uma vez por dia. A sequencia sobe se o dia anterior foi cumprido.
- **Nivel**: sair do nivel 1 custa 100 XP, e cada nivel seguinte custa 50 a mais.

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
js/store.js       leitura e escrita no localStorage
js/game.js        regras de XP e nivel
js/app.js         interface e eventos
```

## Proximas fases

1. Exportar e importar dados em JSON
2. Metas e projetos de longo prazo
3. Painel do dia: rotina, agenda e foco
4. Financas
5. IA local (Ollama) com backend Python
