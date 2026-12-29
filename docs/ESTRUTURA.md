# NEXORA LIFE — Estrutura do produto

Complementa `docs/PRODUTO.md`. Aqui fica o que define a construção: dados, telas, textos, regras e critérios de aceite.

## 1. Decisões fechadas

- Perfil é escolha fechada em três: `estudo`, `trabalho` ou `ambos`. Sem campo livre aqui.
- Ocupação e nível de estudo são texto livre e servem só ao gerador de plano.
- Toda duração é guardada em minutos. A tela converte para horas.
- XP não é moeda. Não existe loja, compra, ranking público nem punição por dia vazio.
- Plano gerado é sugestão. O usuário aceita, edita ou descarta. Nada entra na agenda sem confirmação.
- Nada sai do dispositivo antes da fase 2. Na fase 1 tudo vive no localStorage.

## 2. Modelo de dados

| Entidade | Campo | Tipo | Regra |
|---|---|---|---|
| user | id | uuid | gerado no cadastro |
| user | email | texto | único, sempre minúsculo |
| user | senha_hash | texto | argon2id, nunca a senha |
| user | criado_em | data ISO | automático |
| user | excluido_em | data ISO ou nulo | marca exclusão em vez de apagar |
| profile | user_id | uuid | um perfil por usuário |
| profile | perfil | enum | estudo, trabalho, ambos |
| profile | ocupacao | texto 60 | livre |
| profile | nivel_estudo | texto 60 | livre |
| profile | objetivo | texto 120 | opcional |
| availability | id | uuid | |
| availability | dia | 0 a 6 | 0 é domingo |
| availability | inicio e fim | HH:MM | fim maior que inicio |
| task | id | uuid | |
| task | titulo | texto 80 | obrigatório |
| task | minutos | inteiro | estimativa, mínimo 5 |
| task | complexidade | 1 a 5 | padrão 3 |
| task | prioridade | 1 a 3 | 3 é alta, padrão 2 |
| task | prazo | data ou nulo | nunca no passado |
| task | feito | booleano | |
| task | origem | enum | manual, plano, meta |
| block | id | uuid | |
| block | task_id | uuid | |
| block | data, inicio, fim | data, HH:MM | |
| block | minutos | inteiro | derivado de inicio e fim |
| xp_event | id | uuid | |
| xp_event | tipo | enum | conclusao, reabertura, bonus |
| xp_event | valor | inteiro | positivo ou negativo |
| xp_event | ref_id | uuid | tarefa ou hábito que originou |

Regras de integridade:

- Apagar tarefa apaga os blocos dela.
- `xp_event` nunca é apagado nem recalculado: o histórico mostra o que aconteceu de fato.
- `task.minutos` é a estimativa; `block.minutos` é o tempo que coube. O XP sai do que foi concluído.
- Bloco no passado não é reagendado automaticamente. Vira pendência.

## 3. Telas

### 3.1 Entrar

Campo de email, senha, botão Entrar, link Criar conta.
Erro genérico: "Email ou senha errados." Nunca dizer qual dos dois.

### 3.2 Criar conta

Email, senha, repetir senha, aceite de termos.
Requisito de senha: 8 caracteres no mínimo.
Erro de email em uso: "Esse email já tem conta. Tenta entrar."

### 3.3 Onboarding

Passo 1, perfil. Três botões grandes: Só estudo, Só trabalho, Estudo e trabalho.

Passo 2, como o plano nasce. Duas opções:

- "Eu monto meu plano": o usuário digita os afazeres da semana.
- "Monta pra mim": o usuário informa ocupação ou nível de estudo e o sistema gera uma rota.

Passo 3a, manual. Campo texto mais duração mais complexidade para cada afazer. Pode pular e preencher depois.

Passo 3b, guiado. Ocupação, nível de estudo, objetivo com prazo opcional.

Passo 4, disponibilidade. Por dia da semana, um ou mais blocos de horário. Exemplo: segunda 19:00 às 22:00, sábado 08:00 às 12:00. Pode copiar o mesmo horário para os dias úteis.

Passo 5, prévia. Mostra a semana montada, quantas tarefas couberam e quantas ficaram de fora. Botão "Aceitar semana" e "Ajustar".

Regra: dá para atravessar os passos pulando. Sem disponibilidade o app funciona, só não sugere horário.

### 3.4 Semana

Grade de sete dias. Em cada dia, os blocos com horário, título, complexidade e cor por nível.
Tarefas fora da grade ficam numa faixa "Não caberam nesta semana".
Ação principal: marcar bloco como feito.
Ação secundária: mover tarefa de dia.
Vazio: "Semana livre. Adiciona afazeres ou deixa o plano montar."

### 3.5 Hoje

É a tela de uso diário. Mostra:

- próximo bloco, com horário e contagem regressiva;
- tarefas de hoje, em ordem;
- hábitos pendentes;
- XP do dia.

Vazio: "Nada marcado para hoje. Aproveita ou adianta de amanhã."

### 3.6 Progresso

XP total, nível, tarefas concluídas, melhor sequência, gráfico simples de XP por dia na última semana, histórico.

### 3.7 Ajustes

Editar perfil, disponibilidade, exportar backup, importar backup, sair, excluir conta.

## 4. Textos do sistema

| Situação | Texto |
|---|---|
| vazio de missões | Nenhuma missão ainda. Missão é tarefa única: concluiu, ganhou XP. |
| vazio de hábitos | Nenhum hábito ainda. Hábito vale XP uma vez por dia e soma sequência. |
| vazio de histórico | Sem atividade ainda. |
| vazio de semana | Semana livre. Adiciona afazeres ou deixa o plano montar. |
| tarefa não coube | Não caberam nesta semana: aumente a disponibilidade ou reduza a duração. |
| XP recebido | +72 XP |
| subiu de nível | Nível 4 desbloqueado |
| importou backup | Backup importado |
| importou arquivo inválido | Formato não reconhecido |
| confirmou exclusão | Excluir a missão: estudar física? |
| confirmou apagar tudo | Apagar XP, missões, hábitos e histórico? Não dá para desfazer. |

Tom: frase curta, verbo no presente, sem ponto de exclamação, sem elogio automático. O app não parabeniza, informa.

## 5. Gerador de plano por regras

Entrada: perfil, ocupação ou nível de estudo, objetivo, disponibilidade.

Passos:

1. Escolhe a semente de tarefas da ocupação na tabela abaixo.
2. Multiplica a quantidade pelo tempo livre real da semana.
3. Distribui com o motor de agenda.
4. Mostra a prévia e espera confirmação.

| Ocupação | Tarefas modelo | Duração típica | Complexidade |
|---|---|---|---|
| Ensino médio | Bloco de estudo da matéria do dia, lista de exercícios, revisão dos erros da semana | 40 a 60 min | 3 |
| Pré-vestibular, ITA | Teoria e treino por matéria, simulado de seção, revisão espaçada, redação | 50 a 90 min | 4 |
| Desenvolvimento de software | Implementar feature, corrigir bug, revisar PR, escrever teste | 60 a 120 min | 3 a 4 |
| Medicina | Consulta, cirurgia eletiva, estudo de caso, fechamento de prontuário | 60 a 180 min | 3 a 5 |
| Engenharia | Projeto, análise de falha, relatório técnico, trabalho de campo | 60 a 180 min | 3 a 4 |
| Administrativo | Responder pendências, relatório do dia, reunião | 30 a 60 min | 2 |

A tabela é semente, não base científica. Tudo gerado é editável e apagável.

Limites do gerador:

1. Só gera se existir disponibilidade.
2. No máximo 6 tarefas por dia e 8 h por dia.
3. No máximo 3 tarefas de complexidade 4 ou 5 por semana.
4. Tarefa com prazo hoje não recebe duração acima do que sobra de hoje.
5. O que não cabe vira "fora da semana", não estouro de agenda.
6. Determinístico: mesma entrada, mesma saída.

## 6. Complexidade e XP, referência rápida

| Nível | Nome | Fator | 60 minutos valem |
|---|---|---|---|
| 1 | Trivial | 0.3 | 18 XP |
| 2 | Simples | 0.5 | 30 XP |
| 3 | Médio | 0.8 | 48 XP |
| 4 | Difícil | 1.2 | 72 XP |
| 5 | Muito difícil | 2.0 | 120 XP |

Reabrir tarefa desconta exatamente o que entrou. Sem penalidade extra por dia vazio.

## 7. Acessibilidade e celular

- Alvo de toque mínimo de 44 px. Corrigido no botão de hábito e no excluir.
- Campo de texto com 16 px para o navegador do celular não dar zoom ao focar. Corrigido.
- Foco de teclado visível. Adicionado no CSS.
- Botão de excluir tem rótulo acessível, já que o símbolo sozinho não diz nada a leitor de tela.
- Contraste nunca só por cor: complexidade e XP sempre têm número além da cor.
- Área segura do iPhone e do Android respeitada no rodapé.

## 8. Critérios de aceite

Fase 1, tela da semana:

- uma tarefa com prazo aparece antes das sem prazo;
- tarefa maior que o bloco aparece dividida, sem perder minuto;
- o que não cabe aparece em "não caberam", sem travar a tela;
- recarregar a página mantém a semana igual.

Fase 2, contas e back-end:

- criar conta, sair e entrar de novo recupera os mesmos dados;
- dois aparelhos veem a mesma semana;
- senha nunca aparece em texto puro no banco;
- excluir conta apaga de fato.

Fase 3, gerador:

- com perfil de estudante e 3 h livres por dia, gera semana útil sem estourar o limite;
- toda tarefa gerada pode ser editada e apagada;
- mesma entrada gera o mesmo plano.

## 9. Fora da v1

Notificação push, tema claro, ranking público, integração com Google Calendar, multi-idioma, loja de itens, IA generativa.

## 10. Glossário

- Missão: tarefa única com começo e fim.
- Hábito: tarefa que repete todo dia e vale XP uma vez por dia.
- Bloco: pedaço de tarefa agendado num horário.
- Complexidade: nota de 1 a 5 dada pelo usuário.
- XP: pontos por minuto trabalhado vezes o fator da complexidade.
- Disponibilidade: janelas de horário livre informadas pelo usuário.
- Expediente: a janela de disponibilidade de um dia.
