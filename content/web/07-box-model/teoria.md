Para o navegador, **todo elemento é uma caixa**. Por dentro para fora:

1. **content**: o conteúdo (texto, imagem), com `width` e `height`;
2. **padding**: o espaço interno, entre o conteúdo e a borda (pega a cor de fundo);
3. **border**: a borda;
4. **margin**: o espaço externo, que afasta a caixa das vizinhas (sempre transparente).

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Caixas</title>
  <style>
    .caixa {
      width: 200px;
      padding: 20px;
      border: 5px solid steelblue;
      margin: 30px;
      background: lightblue;
    }
  </style>
</head>
<body>
  <div class="caixa">Conteúdo com 200px de largura.</div>
  <div class="caixa">Ocupa 200 + 2×20 + 2×5 = 250px na tela.</div>
</body>
</html>
```
:::

Repare: as duas caixas ficaram a **30px** uma da outra, não a 60px. Margens verticais vizinhas se **sobrepõem**
(*margin collapsing*): vale a maior.

## Atalhos de quatro lados

```css
padding: 10px;                 /* os quatro lados */
padding: 10px 20px;            /* cima/baixo 10, esquerda/direita 20 */
padding: 5px 10px 15px 20px;   /* cima, direita, baixo, esquerda (sentido horário) */
margin: 0 auto;                /* centraliza na horizontal um bloco com width */
border: 2px dashed red;        /* largura, estilo, cor */
border-radius: 8px;            /* cantos arredondados */
```

## `box-sizing: border-box`

Por padrão, `width` é só o conteúdo, e o padding e a borda **somam**. Com `border-box`, a `width` passa a incluir
padding e borda: uma caixa de `width: 200px` ocupa 200px, e pronto. Quase todo site começa com:

```css
*, *::before, *::after { box-sizing: border-box; }
```

:::quiz
Com `box-sizing: content-box` (o padrão), `width: 100px; padding: 10px; border: 2px solid;` ocupa quantos px de
largura?
- [ ] 100
- [ ] 112
- [x] 124
- [ ] 120
---
100 de conteúdo + 10 de padding de cada lado + 2 de borda de cada lado = 124. Com `border-box` seriam 100.
:::

## Bloco e em linha

- Elementos de **bloco** (`div`, `p`, `h1`, `section`…) começam numa linha nova e ocupam a largura toda.
- Elementos **em linha** (`span`, `a`, `strong`…) ficam no meio do texto; `width`, `height` e margens verticais não
  funcionam neles.
- `display: inline-block` mistura os dois: fica na linha, mas aceita largura e altura.

:::nota Ver a caixa
No navegador, aperte F12, escolha um elemento e veja o desenho do box model na aba **Computado**. É a forma mais
rápida de descobrir "de onde vem esse espaço".
:::
