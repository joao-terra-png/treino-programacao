Uma página web é um arquivo de texto em **HTML** (HyperText Markup Language). O HTML não é uma linguagem de
programação: ele **marca** o conteúdo, dizendo o que é título, o que é parágrafo, o que é link. Quem desenha a página
é o navegador.

## O esqueleto

Toda página começa igual. Mude o texto abaixo e veja a prévia mudar enquanto você digita:

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Minha primeira página</title>
</head>
<body>
  <h1>Olá, mundo!</h1>
  <p>Este é o meu primeiro parágrafo.</p>
</body>
</html>
```
:::

- `<!DOCTYPE html>` avisa que é HTML moderno (sem ele o navegador entra no "modo de compatibilidade").
- `<html lang="pt-BR">` é a raiz; o `lang` diz o idioma (leitores de tela e tradutores usam).
- `<head>` guarda informações **sobre** a página: o `charset` (para os acentos funcionarem) e o `<title>`, que
  aparece na aba do navegador.
- `<body>` é o que aparece na tela.

## Elementos, tags e atributos

Um **elemento** normalmente tem uma tag de abertura e uma de fechamento: `<p>texto</p>`. Alguns não têm conteúdo e
não fecham, como `<img>`, `<br>` e `<meta>`. **Atributos** ficam na tag de abertura: `<a href="...">`.

:::erro-comum Esquecer de fechar a tag
`<p>Um <strong>destaque</p>` deixa o `<strong>` aberto. O navegador tenta adivinhar o que você quis dizer, e
cada navegador pode adivinhar diferente. Feche as tags na ordem inversa em que abriu: `<p><strong>…</strong></p>`.
:::

## Títulos, parágrafos e listas

Há seis níveis de título, de `<h1>` (o principal, um por página) a `<h6>`. Listas podem ser sem ordem (`<ul>`) ou
numeradas (`<ol>`); cada item é um `<li>`.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Receita</title></head>
<body>
  <h1>Bolo de caneca</h1>
  <h2>Ingredientes</h2>
  <ul>
    <li>4 colheres de farinha</li>
    <li>3 colheres de açúcar</li>
    <li>1 ovo</li>
  </ul>
  <h2>Modo de preparo</h2>
  <ol>
    <li>Misture tudo na caneca.</li>
    <li>Leve ao micro-ondas por 3 minutos.</li>
  </ol>
  <!-- Comentários não aparecem na página. -->
</body>
</html>
```
:::

## Links e imagens

`<a href="endereço">texto</a>` cria um link. `<img src="arquivo" alt="descrição">` mostra uma imagem; o `alt` é o
texto que aparece se a imagem não carregar (e o que o leitor de tela lê).

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Links</title></head>
<body>
  <p>Veja a <a href="https://developer.mozilla.org/pt-BR/">documentação da MDN</a>.</p>
  <p><a href="#fim">Ir para o fim da página</a></p>
  <img src="foto-que-nao-existe.png" alt="Gato dormindo no sofá" width="200">
  <p id="fim">Fim! O link acima pula para cá porque este parágrafo tem id="fim".</p>
</body>
</html>
```
:::

:::nota Links na prévia
Na prévia, links para outros sites não abrem (a página fica isolada do resto do site). Links para `#id`, que andam
dentro da própria página, funcionam.
:::

:::quiz
Qual elemento deveria guardar o texto que aparece na **aba** do navegador?
- [ ] `<h1>`
- [x] `<title>`
- [ ] `<head>`
- [ ] `<meta>`
---
O `<title>` fica dentro do `<head>` e dá nome à aba (e ao resultado nas buscas). O `<h1>` é o título que aparece
**dentro** da página.
:::

:::quiz
Quais elementos não têm tag de fechamento?
- [x] `<img>` e `<br>`
- [ ] `<p>` e `<li>`
- [ ] `<a>` e `<img>`
---
`<img>`, `<br>`, `<meta>`, `<input>` e `<hr>` são **elementos vazios**: não têm conteúdo, então não fecham. Já o
`<a>` envolve o texto do link.
:::

## Como os exercícios são corrigidos

Nos exercícios desta trilha, a sua página roda escondida e um teste confere o resultado, como "existe um `<h1>` com
o texto Olá" ou "a lista tem 3 itens". Antes de enviar, a lista **O que vai ser conferido** mostra cada verificação.
