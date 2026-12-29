# NEXORA LIFE — como rodar

O mesmo app roda de duas formas. O codigo e o mesmo, muda so onde ele esta hospedado e como os dados ficam guardados.

Os dados vivem no `localStorage` do navegador. Sao por navegador e por aparelho. Para passar de um para o outro, use Exportar e Importar nos Ajustes, ou entre numa conta e deixe sincronizar.

## Modo online

O app roda num endereco publico. E o modo que funciona no celular sem depender de nada ligado na sua casa.

**Publicar no GitHub Pages, gratuito:**

1. Settings do repositorio > Pages
2. Source: Deploy from a branch
3. Branch: `main`, pasta `/ (root)`
4. Salvar e esperar de 1 a 2 minutos

Endereco final: `https://kopiuofc-del.github.io/nexora-life/`

Atencao: Pages so serve arquivo estatico. Nesse modo o app funciona, mas a conta e a sincronizacao ficam desligadas, porque a API Python nao roda la.

**Instalar como app no celular:**

- Android, Chrome: menu > Instalar app, ou o aviso que aparece na barra de endereco
- iPhone, Safari: compartilhar > Adicionar a Tela de Inicio

Depois de instalado abre em tela cheia, sem barra do navegador, e funciona sem internet na segunda abertura em diante.

**Google Cloud Run, se um dia precisar de servidor:**

Pages nao tem back-end. Quando existir conta e sincronizacao publicadas, o back-end Python vai para Cloud Run ou Render. Custa por uso e exige cartao. Nao e necessario agora.

## Modo local

Roda na sua maquina, sem internet. E o unico modo com conta e sincronizacao funcionando.

**Um clique:**

- Windows: duplo clique em `INICIAR.bat`
- Linux e macOS: `bash INICIAR.sh`

No Linux e no macOS o arquivo nao tem permissao de execucao no repositorio, entao `./INICIAR.sh` pode dar "Permission denied". Use `bash INICIAR.sh`, ou rode `chmod +x INICIAR.sh` uma vez.

O script sobe o servidor em `http://localhost:8000` (ou na proxima porta livre) e abre o navegador sozinho.

**Na mao:**

```bash
cd nexora-life
python server/app.py
```

Depois abre `http://localhost:8000`.

Precisa de Python 3 instalado. Nada alem disso. Sem pip, sem venv, sem dependencia.

**Abrir no celular pela rede local:**

```bash
python server/app.py --host 0.0.0.0
```

O console mostra o endereco de rede, tipo `http://192.168.0.10:8000/`. Abra no navegador do celular conectado na mesma Wi-Fi.

Isso abre a porta para a rede local, sem HTTPS. Use so em rede confiavel, e nao deixe rodando em rede publica.

**Outra porta:**

```bash
python server/app.py --porta 9000
```

## Por que nao abrir o index.html direto

Abrir o arquivo com dois cliques usa o protocolo `file://`. Funciona para o basico, mas o service worker nao registra, o app nao fica instalavel e a conta nao funciona. O servidor local existe exatamente para isso.

## Como saber em que modo esta

Selo no topo, ao lado de Ajustes:

- `LOCAL` quando o endereco e localhost
- `ONLINE` quando esta publicado
- `ARQUIVO` quando foi aberto direto do disco

Ao lado dele aparece o selo de sincronizacao, que so existe quando ha conta: `PENDENTE`, `SINCRONIZANDO`, `SINCRONIZADO`, `SEM SYNC` ou `CONFLITO`.
