# NEXORA LIFE — Back-end

## O que é

API HTTP em Python, banco SQLite e autenticação por senha. Roda com a biblioteca padrão: sem pip, sem venv, sem internet.

O mesmo processo serve o front-end e a API, então em modo local não existe CORS nem domínio cruzado.

## Decisão: biblioteca padrão em vez de FastAPI

| | Biblioteca padrão | FastAPI |
|---|---|---|
| Instalar | nada | `pip install fastapi uvicorn` |
| Funciona offline | sim | só depois de instalar |
| Docs automáticas | não | sim |
| Async e validação | manual | de fábrica |

Escolhi padrão porque o seu PC talvez não tenha pip configurado e porque o volume de código aqui é pequeno. Migrar para FastAPI depois é trocar a camada HTTP e manter o banco e as regras.

## Banco

`server/nexora.db`, criado no primeiro start. Três tabelas:

| Tabela | Campos |
|---|---|
| usuarios | id, email único, nome, senha_hash, criado_em |
| sessoes | token_hash, usuario_id, criado_em, expira_em |
| estados | usuario_id, conteudo (JSON do app), atualizado_em, revisao |

`estados` guarda o estado inteiro do app como um JSON por usuário. É a escolha pragmática: sincronizar PC e celular funcionou sem reescrever o domínio. O custo é que o servidor não faz consulta sobre os dados, não dá para gerar relatório em SQL. Quando isso for necessário, quebra em tabelas de verdade.

`revisao` é um contador que sobe a cada gravação. Serve para detectar conflito entre dois aparelhos. Bancos antigos recebem a coluna por `ALTER TABLE` no start.

## Endpoints

| Método | Rota | Corpo | Retorno |
|---|---|---|---|
| GET | /api/health | — | ok, app, versao |
| POST | /api/auth/registrar | email, senha, nome | 201 com token |
| POST | /api/auth/entrar | email, senha | 200 com token |
| POST | /api/auth/sair | — | 200 |
| GET | /api/me | — | usuário da sessão |
| GET | /api/estado | — | estado, revisao, atualizado_em |
| PUT | /api/estado | estado, revisao | 200 com revisao nova, ou 409 |
| DELETE | /api/conta | — | apaga conta e dados |

Autenticação: `Authorization: Bearer <token>`. Token vale 30 dias e é guardado como hash SHA-256 no banco, nunca em texto puro.

### Conflito de sincronização

O cliente envia a revisão que tem. Se ela não bate com a do banco, a resposta é 409 com a revisão atual e o estado remoto. O front mostra dois botões: manter este aparelho ou usar o da conta. Nada é sobrescrito em silêncio.

Cliente antigo que não manda `revisao` continua sobrescrevendo, por compatibilidade.

### Erros

Qualquer exceção não tratada vira 500 com `{"erro": "Erro interno"}` em JSON, nunca HTML. O detalhe só vai para o console do servidor, e só o nome da exceção, sem dados do usuário.

## Segurança

- Senha com PBKDF2-HMAC-SHA256, 200 mil iterações e sal aleatório por usuário.
- Comparação em tempo constante com `hmac.compare_digest`.
- Login e cadastro limitados a 12 tentativas a cada 5 minutos por IP.
- Erro de login é genérico: não revela se o email existe.
- Caminho de arquivo validado: bloqueia `..`, dotfiles e a pasta `server` (onde está o banco).
- Corpo limitado a 512 KB. Estado limitado a 512 KB.
- Nenhum dado de sessão em cookie, então não há CSRF.
- CORS desligado por padrão. Ligado só se `NEXORA_ORIGEM` estiver definida.

## Variáveis de ambiente

| Variável | Efeito | Padrão |
|---|---|---|
| `NEXORA_ORIGEM` | libera CORS para essa origem exata | vazio, CORS desligado |

Nenhum segredo, nenhuma chave, nenhum token no repositório.

## Rodar

```bash
python server/app.py
```

Abre em `http://localhost:8000`, com o app e a API no mesmo endereço.

```bash
python server/app.py --porta 9000          # outra porta
python server/app.py --host 0.0.0.0        # aceita conexao da rede local
NEXORA_ORIGEM=https://kopiuofc-del.github.io python server/app.py
```

Com `--host 0.0.0.0` o servidor mostra o endereço de rede no console. Serve para abrir no celular pela mesma Wi-Fi. Aviso: a porta fica aberta para quem estiver na rede, sem TLS e sem limite de tentativas por conta.

Testar as funções puras:

```bash
python server/app.py --teste
```

## Sincronizar

1. Ajustes > Conta > criar conta ou entrar.
2. Todo salvamento local sobe para a conta 1,5 s depois.
3. Ao entrar em outro aparelho, o app pergunta se quer substituir os dados locais pelos da conta.
4. Sem conta, tudo continua funcionando só no aparelho, como antes.

Estados mostrados no selo do topo:

| Selo | Significado |
|---|---|
| LOCAL | sem conta, nada sai do aparelho |
| PENDENTE | mudou e ainda não enviou |
| SINCRONIZANDO | envio em andamento |
| SINCRONIZADO | conta em dia |
| SEM SYNC | falhou, tenta de novo em 5 s, 10 s, 15 s até 60 s |
| CONFLITO | outro aparelho gravou antes, escolher qual fica |

## O que ainda não tem

- Reset de senha por email. Exige envio de email e domínio verificado.
- Verificação de email no cadastro.
- HTTPS. Em localhost não precisa; publicado, o proxy do host cuida.
- Sessão expirada não renova sozinha: o front pede login de novo.
- Limite de tentativas é em memória: reiniciar o servidor zera. Atrás de proxy, sem `X-Forwarded-For`, todos os usuários compartilham o mesmo IP.
- Banco é um arquivo. Backup é copiar `server/nexora.db` com o app parado.
- Exclusão de conta existe na API e não tem botão na interface.

## Publicar com back-end

GitHub Pages é só arquivo estático, não roda Python. Para o modo online com back-end, o alvo é Render ou Cloud Run, apontando para `server/app.py`. Nesse caso o banco precisa sair do arquivo local e ir para Postgres, porque o disco do container costuma ser efêmero.
