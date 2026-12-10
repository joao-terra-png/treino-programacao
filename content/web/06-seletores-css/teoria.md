O HTML diz **o que** é cada coisa; o **CSS** (Cascading Style Sheets) diz **como** ela aparece: cores, fontes,
tamanhos, espaços e posição.

## Uma regra

```css
h1 {
  color: navy;
  font-size: 32px;
}
```

`h1` é o **seletor** (quem a regra pega); dentro das chaves vêm as **declarações**, cada uma `propriedade: valor;`.

O CSS pode ficar num arquivo separado (`<link rel="stylesheet" href="estilo.css">`, o mais comum em sites de
verdade), num `<style>` no `<head>` (como nos exercícios aqui) ou no atributo `style` de um elemento (evite: mistura
tudo).

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>CSS</title>
  <style>
    body { font-family: sans-serif; }
    h1 { color: navy; }
    p { color: #555; line-height: 1.5; }
    .destaque { background: yellow; }
    #rodape { font-size: 12px; color: gray; }
    nav a { color: green; }
    li:first-child { font-weight: bold; }
    a:hover { text-decoration: none; }
  </style>
</head>
<body>
  <nav><a href="#">Início</a> <a href="#">Blog</a></nav>
  <h1>Seletores</h1>
  <p>Um parágrafo comum e um <span class="destaque">trecho destacado</span>.</p>
  <ul><li>Primeiro (negrito por causa do :first-child)</li><li>Segundo</li></ul>
  <p><a href="#">Link fora do nav</a> (não fica verde).</p>
  <p id="rodape">Rodapé pequeno.</p>
</body>
</html>
```
:::

## Seletores

| Seletor | Pega |
|---|---|
| `p` | todos os `<p>` |
| `.destaque` | elementos com `class="destaque"` (vários podem ter; um elemento pode ter várias classes) |
| `#rodape` | o elemento com `id="rodape"` (único na página) |
| `nav a` | `<a>` em qualquer lugar **dentro** de um `<nav>` (descendente) |
| `ul > li` | `<li>` que é **filho direto** de `<ul>` |
| `h1, h2` | os dois (grupo) |
| `a:hover` | o link com o mouse em cima (pseudo-classe) |
| `li:nth-child(2n)` | os `<li>` pares |

## Cores

`red`, `#ff0000`, `#f00`, `rgb(255, 0, 0)` e `hsl(0, 100%, 50%)` são o mesmo vermelho. Os exercícios conferem a cor
como o navegador calcula, sempre em `rgb(…)`: qualquer forma de escrever serve.

## Cascata e especificidade

Quando duas regras dão valores diferentes para a mesma propriedade, ganha a **mais específica**: `id` > classe >
tag. Empatou? Ganha a que vem **por último**.

:::quiz
```css
#menu a { color: blue; }
.ativo { color: red; }
```
Qual a cor de `<a class="ativo">` dentro de `<nav id="menu">`?
- [x] azul
- [ ] vermelho
---
`#menu a` tem um id e uma tag; `.ativo` tem só uma classe. O id pesa mais, então o link fica azul mesmo com a
outra regra vindo depois. Para o vermelho ganhar: `#menu a.ativo { … }`.
:::

:::erro-comum `!important` para "resolver"
`color: red !important` passa por cima de tudo e cria uma briga que só outro `!important` vence. Quase sempre o
certo é escrever um seletor um pouco mais específico.
:::

:::nota Herança
Algumas propriedades **herdam** do pai: `color`, `font-family`, `font-size`, `line-height`. Por isso uma regra no
`body` muda o texto da página inteira. `margin`, `padding`, `border` e `background` não herdam.
:::
