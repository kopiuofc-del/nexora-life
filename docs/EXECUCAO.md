# NEXORA LIFE — como rodar

O mesmo app roda de duas formas. O codigo e o mesmo, muda so onde ele esta hospedado e como os dados ficam guardados.

Os dados vivem no `localStorage` do navegador. Sao por navegador e por aparelho: o que voce faz no online nao aparece no local automaticamente. Para passar de um para o outro, use Exportar e Importar nos Ajustes.

## Modo online

O app roda num endereco publico. E o modo que funciona no celular sem depender de nada ligado na sua casa.

**Publicar no GitHub Pages, gratuito:**

1. Settings do repositorio > Pages
2. Source: Deploy from a branch
3. Branch: `main`, pasta `/ (root)`
4. Salvar e esperar de 1 a 2 minutos

Endereco final: `https://kopiuofc-del.github.io/nexora-life/`

**Instalar como app no celular:**

- Android, Chrome: menu > Instalar app, ou o aviso que aparece na barra de endereco
- iPhone, Safari: compartilhar > Adicionar a Tela de Inicio

Depois de instalado abre em tela cheia, sem barra do navegador, e funciona sem internet na segunda abertura em diante.

**Google Cloud Run, se um dia precisar de servidor:**

Pages nao tem back-end. Quando existir conta e sincronizacao, ai sim o back-end Python vai para Cloud Run ou Render. Custa por uso e exige cartao. Nao e necessario agora.

## Modo local

Roda na sua maquina, sem internet. Bom para desenvolver e para quem nao quer depender de servico externo.

**Um clique:**

- Windows: duplo clique em `INICIAR.bat`
- Linux e macOS: `./INICIAR.sh` no terminal

O script sobe o servidor em `http://localhost:8000` (ou na proxima porta livre) e abre o navegador sozinho.

**Na mao:**

```bash
cd nexora-life
python run.py
```

ou

```bash
python -m http.server 8000
```

Depois abre `http://localhost:8000`.

Precisa de Python 3 instalado. Nada alem disso. Sem pip, sem venv, sem dependencia.

## Por que nao abrir o index.html direto

Abrir o arquivo com dois cliques usa o protocolo `file://`. Funciona para o basico, mas o service worker nao registra e o app nao fica instalavel. O servidor local existe exatamente para isso.

## Como saber em que modo esta

O selo no topo, ao lado de Ajustes:

- `LOCAL` quando o endereco e localhost
- `ONLINE` quando esta publicado
- `ARQUIVO` quando foi aberto direto do disco
