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
| estados | usuario_id, conteudo (JSON do app), atualizado_em |

`estados` guarda o estado inteiro do app como um JSON por usuário. É a escolha pragmática: sincronizar PC e celular funcionou sem reescrever o domínio. O custo é que o servidor não faz consulta sobre os dados, não dá para gerar relatório em SQL. Quando isso for necessário, quebra em tabelas de verdade.

## Endpoints

| Método | Rota | Corpo | Retorno |
|---|---|---|---|
| GET | /api/health | — | ok, app, versao |
| POST | /api/auth/registrar | email, senha, nome | 201 com token |
| POST | /api/auth/entrar | email, senha | 200 com token |
| POST | /api/auth/sair | — | 200 |
| GET | /api/me | — | usuário da sessão |
| GET | /api/estado | — | estado salvo |
| PUT | /api/estado | estado | 200 |
| DELETE | /api/conta | — | apaga conta e dados |

Autenticação: `Authorization: Bearer <token>`. Token vale 30 dias e é guardado como hash SHA-256 no banco, nunca em texto puro.

## Segurança

- Senha com PBKDF2-HMAC-SHA256, 200 mil iterações e sal aleatório por usuário.
- Comparação em tempo constante com `hmac.compare_digest`.
- Login e cadastro limitados a 12 tentativas a cada 5 minutos por IP.
- Erro de login é genérico: não revela se o email existe.
- Caminho de arquivo validado: bloqueia `..`, dotfiles e a pasta `server` (onde está o banco).
- Corpo limitado a 512 KB. Estado limitado a 512 KB.
- Nenhum dado de sessão em cookie, então não há CSRF.

## O que ainda não tem

- Reset de senha por email. Exige envio de email e domínio verificado.
- Verificação de email no cadastro.
- HTTPS. Em localhost não precisa; publicado, o proxy do host cuida.
- Sessão expirada é rejeitada, mas não há renovação automática: o front pede login de novo.
- Limite de tentativas é em memória: reiniciar o servidor zera.
- Banco é um arquivo. Backup é copiar `server/nexora.db` com o app parado.

## Rodar

```bash
python server/app.py
```

Abre em `http://localhost:8000`, com o app e a API no mesmo endereço.

Testar as funções puras:

```bash
python server/app.py --teste
```

## Sincronizar

1. Ajustes > Conta > criar conta ou entrar.
2. Todo salvamento local sobe para a conta 1,5 s depois.
3. Ao entrar em outro aparelho, o app pergunta se quer substituir os dados locais pelos da conta.
4. Sem conta, tudo continua funcionando só no aparelho, como antes.

## Publicar com back-end

GitHub Pages é só arquivo estático, não roda Python. Para o modo online com back-end, o alvo é Render ou Cloud Run, apontando para `server/app.py`. Nesse caso o banco precisa sair do arquivo local e ir para Postgres, porque o disco do container costuma ser efêmero.
