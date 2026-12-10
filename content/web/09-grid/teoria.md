O **grid** arruma itens em **linhas e colunas ao mesmo tempo**. Flexbox pensa numa direção; grid pensa na grade
inteira. Ele é ótimo para o layout da página (cabeçalho, lateral, conteúdo, rodapé) e para galerias.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Grid</title>
  <style>
    .galeria {
      display: grid;
      grid-template-columns: repeat(3, 1fr);  /* 3 colunas iguais */
      gap: 10px;
    }
    .galeria div { background: #cde; padding: 20px; text-align: center; }
    .grande { grid-column: span 2; background: #fc9 !important; }
  </style>
</head>
<body>
  <div class="galeria">
    <div class="grande">1 (ocupa 2 colunas)</div><div>2</div><div>3</div><div>4</div><div>5</div>
  </div>
</body>
</html>
```
:::

## Colunas e linhas

- `grid-template-columns: 200px 1fr 1fr` → uma coluna fixa e duas que dividem o resto.
- `fr` é uma **fração do espaço livre**. `repeat(4, 1fr)` = quatro colunas iguais.
- `grid-template-rows` faz o mesmo para as linhas (sem ele, cada linha tem a altura do conteúdo).
- `gap` é o espaço entre as células.

## Ocupando várias células

```css
.destaque { grid-column: span 2; }   /* ocupa 2 colunas */
.lateral  { grid-row: 1 / 3; }       /* da linha 1 até a 3 (ocupa 2 linhas) */
```

As **linhas da grade** são numeradas a partir de 1: numa grade de 3 colunas, há 4 linhas verticais (1, 2, 3, 4).
`grid-column: 1 / -1` vai da primeira à última, ocupando a largura toda.

## Áreas com nome

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Layout</title>
  <style>
    body { margin: 0; }
    .pagina {
      display: grid;
      grid-template-columns: 160px 1fr;
      grid-template-rows: auto 1fr auto;
      grid-template-areas:
        "topo   topo"
        "lado   conteudo"
        "rodape rodape";
      min-height: 240px;
      gap: 4px;
    }
    header { grid-area: topo; background: #9bd; }
    aside  { grid-area: lado; background: #cde; }
    main   { grid-area: conteudo; background: #eef; }
    footer { grid-area: rodape; background: #9bd; }
  </style>
</head>
<body>
  <div class="pagina">
    <header>topo</header><aside>lado</aside><main>conteúdo</main><footer>rodapé</footer>
  </div>
</body>
</html>
```
:::

:::quiz
`grid-template-columns: 100px 1fr 2fr` num contêiner de 400px (sem gap). Qual a largura da última coluna?
- [ ] 100px
- [ ] 150px
- [x] 200px
- [ ] 300px
---
Sobram 400 − 100 = 300px para as frações. São 3 frações (1 + 2): cada uma vale 100px, então a última (2fr) tem
200px e a do meio 100px.
:::

:::comparacao Flexbox
Use **flexbox** quando o conteúdo manda (uma barra, itens que fluem numa direção) e **grid** quando a estrutura
manda (colunas que precisam alinhar de cima a baixo). Os dois se misturam: um item do grid pode ser flex por dentro.
:::
