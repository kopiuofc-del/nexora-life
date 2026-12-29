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
- Nada de texto dentro da imagem. Gerador de imagem erra letra, e o app já escreve o texto em HTML.

## Onde imagem paga, por prioridade

| Prioridade | Arquivo | Onde aparece | Tamanho | Texto alternativo | Situação |
|---|---|---|---|---|---|
| P0 | assets/img/brand/favicon.svg | aba do navegador | 64x64 | decorativa | feito |
| P0 | assets/img/brand/mark.svg | topo, marca | 64x64 | decorativa | feito |
| P0 | assets/img/og/cover.png | prévia do link no WhatsApp e no X | 1200x630 | NEXORA LIFE | falta |
| P1 | assets/img/empty/missions.png | estado vazio de missões | 800x640, exibe 200x160 | Nada aqui ainda | falta |
| P1 | assets/img/empty/habits.png | estado vazio de hábitos | 800x640, exibe 200x160 | Nada aqui ainda | falta |
| P1 | assets/img/empty/week.png | estado vazio da semana | 800x640, exibe 200x160 | Nada aqui ainda | falta |
| P1 | assets/img/empty/progress.png | estado vazio do progresso | 800x640, exibe 200x160 | Nada aqui ainda | falta |
| P2 | assets/img/onboarding/estudo.png | onboarding, opção estudo | 512x512, exibe 160x160 | Estudante | falta |
| P2 | assets/img/onboarding/trabalho.png | onboarding, opção trabalho | 512x512, exibe 160x160 | Trabalho | falta |
| P2 | assets/img/onboarding/ambos.png | onboarding, opção os dois | 512x512, exibe 160x160 | Estudo e trabalho | falta |
| P3 | assets/img/pwa/icon-512.png | instalação no celular | 1024x1024, exporta 512 e 192 | decorativa | falta, fase 5 |
| P3 | assets/img/badges/nivel-01.svg até nivel-10.svg | selo de nível no progresso | 96x96 | Nível 4 | falta, escrito em SVG pelo dev |
| P3 | assets/img/icons/complexidade-1.svg até complexidade-5.svg | seletor de complexidade | 24x24 | Muito difícil | falta, escrito em SVG pelo dev |

Selos e ícones de complexidade são geometria simples: o dev escreve em SVG, não precisa de gerador de imagem.

## Briefing de geração

Tudo abaixo é para gerar em PNG. Prompt em inglês porque o gerador responde melhor assim.

### Sufixo de estilo, colar no fim de todo prompt

```
flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, generous negative space, no text, no letters, no numbers, no watermark, no logo
```

### 1. cover.png, 1200x630, P0

O que é: capa que aparece quando o link é compartilhado no WhatsApp, X, LinkedIn e GitHub.

```
Wide horizontal hero banner. A floating holographic weekly calendar grid made of translucent glass panels with thin glowing purple edges, a few rounded task blocks sitting on the grid glowing softly in purple and cyan, a slim horizontal progress bar at the bottom glowing with a purple to cyan gradient, a soft purple aura bloom in the top left corner and a cyan bloom in the bottom right corner, subtle particle dust, slight depth of field. Aspect ratio 1200x630. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 2. missions.png, 800x640, P1

O que é: aparece quando a lista de missões está vazia.

```
Vertical illustration for an empty state. A single large rounded square checkbox outline floating in the center, glowing purple, slightly tilted, a soft cyan halo behind it, three small glowing dots orbiting, minimal particle dust, lots of empty space around. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 3. habits.png, 800x640, P1

O que é: aparece quando a lista de hábitos está vazia.

```
Vertical illustration for an empty state. A circular ring of seven small glowing dots, one dot larger and brighter in cyan, a soft purple aura behind the ring, a faint curved arrow suggesting a repeating cycle, minimal particle dust, lots of empty space around. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 4. week.png, 800x640, P1

O que é: aparece quando a semana ainda não tem nada agendado.

```
Vertical illustration for an empty state. An empty seven column calendar grid floating, translucent glass cells with thin purple edges and nothing inside, one single cell softly highlighted in cyan, subtle glow underneath the grid, lots of empty space around. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 5. progress.png, 800x640, P1

O que é: aparece quando ainda não existe histórico.

```
Vertical illustration for an empty state. A rising stepped bar chart of five translucent glass bars, the tallest bar glowing cyan, a thin purple trend line floating above the bars, subtle glow underneath, lots of empty space around. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 6. estudo.png, 512x512, P2

O que é: cartão da opção só estudo no onboarding.

```
Square onboarding illustration. An abstract stack of three floating books with a softly glowing bookmark ribbon, geometric and simplified, neon edges in purple and cyan, centered. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 7. trabalho.png, 512x512, P2

O que é: cartão da opção só trabalho no onboarding.

```
Square onboarding illustration. An abstract geometric briefcase with a glowing gear beside it, simplified shapes, neon edges in purple and cyan, centered. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 8. ambos.png, 512x512, P2

O que é: cartão da opção estudo e trabalho no onboarding.

```
Square onboarding illustration. Two interlocking geometric shapes, a book on the left and a gear on the right, joined by a single glowing gradient line between them, neon edges in purple and cyan, centered. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, premium futuristic UI aesthetic, centered composition, no text, no letters, no numbers, no watermark, no logo
```

### 9. icon-512.png, 1024x1024, P3

O que é: ícone do app quando instalado no celular.

```
App icon, square. A bold geometric letter N drawn with a single purple to cyan gradient stroke, centered on a near black rounded square background, flat, minimal, high contrast. flat vector illustration, dark background #05050a, purple #a855f7 and cyan #38bdf8 neon accents, soft glow, geometric, minimal, centered composition, no text, no letters, no numbers, no watermark
```

Risco: gerador de imagem erra letra. Se o N sair torto, descartar e usar o SVG que já existe.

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
