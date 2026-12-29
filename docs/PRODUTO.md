# NEXORA LIFE — Produto v2

Definição de 29/12/2026. Substitui a decisão anterior de "sem login na v1".

## O que mudou

Antes: app pessoal, um usuário, dados no navegador.
Agora: produto com conta, vários usuários, front + back + banco.

Custo real da mudança: servidor rodando, autenticação, banco de dados e responsabilidade sobre dados de outras pessoas. Não é só "adicionar login".

## Fluxo do usuário

1. Cria conta com email e senha.
2. Escolhe o perfil: só estudo, só trabalho, ou estudo e trabalho.
3. Escolhe como o plano nasce: manual (digita os afazeres da semana) ou guiado (informa profissão ou nível de estudo e o sistema monta a rota).
4. Informa a disponibilidade: dias e horários livres.
5. O sistema distribui as tarefas na semana e mostra a próxima missão com horário.
6. Ao concluir, ganha XP proporcional à duração e à complexidade.

## Complexidade e XP

A complexidade é escolhida pelo usuário numa escala de 1 a 5. O app não tenta adivinhar: sem contexto de área, "amputação" e "septoplastia" são só texto, e fingir que entende é pior do que perguntar.

| Nível | Nome | Fator |
|---|---|---|
| 1 | Trivial | 0.3 |
| 2 | Simples | 0.5 |
| 3 | Médio | 0.8 |
| 4 | Difícil | 1.2 |
| 5 | Muito difícil | 2.0 |

XP = minutos × fator, arredondado, mínimo 1.

Exemplos: 60 min nível 4 = 72 XP. 90 min nível 5 = 180 XP. 15 min nível 1 = 5 XP.

## Motor de agenda

Entrada: tarefas, disponibilidade, data de hoje.

1. Tarefa com prazo vem antes, ordenada por prazo. Empate resolve por prioridade.
2. Encaixa no primeiro espaço livre, do dia mais próximo para o mais distante.
3. Nunca agenda depois do prazo.
4. Tarefa maior que o bloco é dividida em vários blocos.
5. Sobra menor que 15 min não é usada para tarefa grande.
6. Teto de 8 h agendadas por dia.

Saída: blocos com data, início e fim, mais a lista de tarefas que não couberam.

## Gerador de plano

Etapa 1, regras e não modelo: perfil mais ocupação geram tarefas modelo com duração e complexidade estimadas. Determinístico, gratuito, funciona offline.

Etapa 2, opcional: LLM local via Ollama para ajustar o plano, sem mandar dado para fora.

Por que não LLM agora: custo por chamada, chave de API e resultado imprevisível. Agenda precisa ser previsível para o usuário confiar.

## Arquitetura

- Front: HTML, CSS e JS puro. Continua sem build.
- Back: Python com FastAPI. SQLite em desenvolvimento, Postgres em produção.
- Auth: email e senha, hash com argon2 ou bcrypt, sessão por token.
- Motor de XP e de agenda: funções puras no front. O back guarda dado, não recalcula.
- Alternativa mais rápida: Supabase, com auth e banco prontos. Menos código, mais dependência de terceiro.

## Fases

1. Motor e tela da semana, ainda local, sem conta. Valida a lógica com seus dados reais.
2. Backend FastAPI, contas e sincronização.
3. Gerador de plano por regras.
4. Deploy e PWA.
5. LLM local opcional.

Ordem proposital: a conta não prova nada, o motor prova. Se a agenda não funcionar com seus dados, login não salva.

## Riscos

- Dados de terceiros: abrir cadastro transforma você em controlador de dados pessoais (LGPD). Precisa de política de privacidade, exclusão de conta e cuidado com cadastro de menores. Com 14 anos, isso envolve um responsável antes de abrir para o público.
- Servidor gratuito dorme e tem limite. Custo mensal aparece quando cresce.
- Escopo: auth, agenda, XP e plano de uma vez é o caminho mais rápido para não terminar nenhum.
