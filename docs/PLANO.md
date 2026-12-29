# NEXORA LIFE — Definição do projeto

## O que é

App pessoal de gestão de vida. Rotina, hábitos, metas e finanças no mesmo lugar, tudo gamificado em XP e níveis. Privado, roda no navegador, sem login e sem servidor.

É o primeiro produto do portfólio da NEXORA: serve pra você usar de verdade e pra ter algo real pra mostrar.

## O que não é, por enquanto

- Não é SaaS multiusuário: um dono, um dispositivo (ou backup manual).
- Não é app nativo de celular: web responsiva, instalável como PWA na fase 5.
- Não tem IA nas fases 1 a 3: IA entra na fase 4, local.
- Não tem nuvem: nada de login, nada de sincronização automática.

## Princípios

1. Zero dependência: HTML, CSS e JS puro. Sem npm, sem build, sem framework. Abre e roda.
2. Local primeiro: dados no localStorage. Sem conta, sem servidor, sem custo.
3. Regra separada de tela: `game.js` é puro e testável; `app.js` só desenha e escuta eventos.
4. Nada entra sem validação: todo dado lido passa por `normalize()` em `store.js`.
5. Um módulo por vez: nova fase só começa quando a anterior estiver em uso.

## Arquitetura

Um estado único no localStorage:

```
{
  version, xp, missions[], habits[], log[],
  
  // módulos futuros, cada um com sua chave
  goals[], finance[], day[]
}
```

| Arquivo | Papel |
|---|---|
| `js/store.js` | ler, gravar, validar, exportar, importar, apagar |
| `js/game.js` | regras puras: XP, nível, chaves de data, sequência |
| `js/app.js` | render das views e eventos |
| `css/style.css` | identidade preta, roxa e azul neon |

Quando o `app.js` passar de ~800 linhas, quebra em `js/views/<modulo>.js`, um por módulo, carregado no `index.html` antes do `app.js`.

### Regras de jogo atuais

- Missão: tarefa única. Concluiu, ganha XP. Reabrir desconta o mesmo XP.
- Hábito: vale XP uma vez por dia. Sequência sobe se o dia anterior foi cumprido, zera se passar um dia.
- Nível: 100 XP para sair do nível 1, mais 50 por nível seguinte.

## Fases

**Fase 0, base (feita)**
Missões, hábitos, XP, níveis, histórico, exportar e importar backup.

**Fase 1, painel do dia**
Nova aba inicial com: hábitos pendentes de hoje, missões do dia, timer de foco e fechamento do dia.
Critério de aceite: você abre, resolve o dia ali e não precisa visitar as outras abas.

**Fase 2, metas e projetos**
Objetivo com prazo, decomposição em missões e barra de progresso. Ex: "ITA 2030" com marcos de curto prazo.
Critério de aceite: uma meta em andamento com pelo menos 3 missões ligadas a ela.

**Fase 3, finanças**
Lançamento de gasto, categorias, orçamento mensal e total do mês.
Critério de aceite: um mês inteiro lançado.

**Fase 4, IA local**
Backend Python com Ollama. Resumo da semana, sugestão de prioridade por hora, análise de padrão. Nada sai do PC.
Critério de aceite: um relatório gerado pelo modelo local a partir dos dados reais.

**Fase 5, PWA e publicação**
Instalável no S24 Ultra, funciona offline, publicado no GitHub Pages.
Critério de aceite: aberto do ícone na tela inicial, sem internet.

## Decisões travadas

| Data | Decisão | Motivo |
|---|---|---|
| 29/12/2026 | HTML, CSS e JS puro, sem build | Edita e roda na hora, funciona no GitHub Pages sem pipeline |
| 29/12/2026 | Sem login na v1 | Login só faz sentido com servidor; complexidade que não paga agora |
| 29/12/2026 | Regras de XP isoladas em `game.js` | Poder testar sem navegador |
| 29/12/2026 | Backup manual em JSON antes de qualquer nuvem | Resolve o risco de perder tudo sem inventar servidor |
| 29/12/2026 | PWA antes de sincronização em nuvem | Uso no celular vale mais que sincronizar |

## Riscos conhecidos

- **localStorage é frágil**: limpar o navegador apaga tudo. Mitigado pelo backup, não resolvido. Exportar uma vez por semana.
- **Sem testes automatizados**: `game.js` puro permite smoke test simples quando doer.
- **Escopo inflando**: módulo novo só depois de uso real do anterior.
- **App só vale se você usar**: medir isso na prática, não na intenção.
