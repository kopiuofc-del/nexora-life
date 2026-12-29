# NEXORA LIFE — Mapa de imagens

## Estado atual

Nenhuma imagem no repositório. Antes deste commit a árvore tinha 14 arquivos, todos .html, .css, .js e .md. O visual inteiro era CSS: gradiente, desfoque e sombra.

Depois deste commit existem duas marcas em SVG: `assets/img/brand/favicon.svg` e `assets/img/brand/mark.svg`.

## Por que imagem em vez de CSS na marca

Logo em SVG é nítido em qualquer tamanho, pode virar ícone de app e favicon, e o mesmo arquivo serve para o topo, o PWA e a aba do navegador. A letra em CSS era só o placeholder.

## Regras para qualquer imagem

- Formato primeiro: SVG para ícone, marca e ilustração plana. PNG ou WebP só para captura de tela e foto.
- Paleta puxada do app: preto #05050a, roxo #a855f7, azul #38bdf8. Imagem colorida fora disso destoa.
- Fundo transparente em ícone e badge.
- Peso: SVG até 40 KB, PNG até 200 KB. Tela de celular com internet fraca agradece.
- Nome em kebab-case, minúsculo, sem acento, sem espaço.
- Toda imagem informativa precisa de texto alternativo. Imagem decorativa leva alt vazio.
- Imagem nunca é o único portador de um dado. Complexidade e XP continuam tendo número escrito.

## Onde imagem paga, por prioridade

| Prioridade | Arquivo | Onde aparece | Tamanho | Texto alternativo | Situação |
|---|---|---|---|---|---|
| P0 | assets/img/brand/favicon.svg | aba do navegador | 64x64 | decorativa | feito |
| P0 | assets/img/brand/mark.svg | topo, marca | 64x64 | decorativa | feito |
| P1 | assets/img/og/cover.png | prévia do link no WhatsApp e no X | 1200x630 | NEXORA LIFE | falta, precisa de PNG |
| P1 | assets/img/empty/missions.svg | estado vazio de missões | 200x160 | Nada aqui ainda | falta |
| P1 | assets/img/empty/habits.svg | estado vazio de hábitos | 200x160 | Nada aqui ainda | falta |
| P2 | assets/img/onboarding/estudo.svg | passo 1 do onboarding, opção estudo | 160x160 | Estudante | falta |
| P2 | assets/img/onboarding/trabalho.svg | passo 1, opção trabalho | 160x160 | Trabalho | falta |
| P2 | assets/img/onboarding/ambos.svg | passo 1, opção os dois | 160x160 | Estudo e trabalho | falta |
| P2 | assets/img/badges/nivel-01.svg até nivel-10.svg | selo de nível no progresso | 96x96 | Nível 4 | falta |
| P3 | assets/img/icons/complexidade-1.svg até complexidade-5.svg | seletor de complexidade | 24x24 | Muito difícil | falta |
| P3 | assets/img/pwa/icon-192.png e icon-512.png | instalação no celular | 192 e 512 | decorativa | falta, fase 5 |

## Como inserir

Dois caminhos, e eles não têm o mesmo custo.

**SVG escrito no repo.** Eu escrevo o código do vetor e commito direto. É texto, vai pelo mesmo caminho do HTML. Serve para ícone, marca, selo e ilustração plana.

**PNG, JPG ou WebP.** Aqui eu não consigo transferir o binário da sua imagem para o repo. Eu vejo a imagem anexada e sei descrever, mas não tenho os bytes para mandar pela API do GitHub. O caminho que funciona:

1. Você sobe o arquivo pela página do repositório, em `assets/img/<pasta>/<nome>`, com o nome exato da tabela acima.
2. Eu deixo o código já apontando para esse caminho, e um fallback em CSS enquanto o arquivo não existir.

Para trocar um SVG por PNG não precisa mudar nada além da extensão no código.

## Onde cada marca já está referenciada

- `index.html`, linha do `<link rel='icon'>`: aponta para `assets/img/brand/favicon.svg`.
- `index.html`, dentro de `.brand`: usa `assets/img/brand/mark.svg` em `<img class='mark'>`.
- `css/style.css`, regra `.mark`: define 34x34 e raio de 10 px. Trocar o arquivo não pede mexer no CSS.

## O que eu preciso se você mandar imagem

- O arquivo, no formato original.
- Onde ela entra, ou eu sugiro pela tabela.
- Se é decorativa ou informativa, para eu escrever o texto alternativo.

Com isso eu digo o caminho exato, o nome do arquivo, o tamanho, o texto alternativo e a linha do código que passa a usá-la.
