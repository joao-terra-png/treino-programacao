Dá para fazer uma página inteira só com `<div>` e `<span>`, mas aí o navegador, o Google e o leitor de tela não sabem
o que é menu, o que é conteúdo principal e o que é rodapé. **HTML semântico** é escolher a tag pelo **significado**,
não pela aparência.

## As regiões da página

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Blog</title></head>
<body>
  <header>
    <h1>Blog do Café</h1>
    <nav>
      <a href="#posts">Posts</a> · <a href="#sobre">Sobre</a>
    </nav>
  </header>
  <main>
    <article id="posts">
      <h2>Coado ou prensa francesa?</h2>
      <p>Os dois são <strong>ótimos</strong>, mas o coado é <em>bem</em> mais fácil de limpar.</p>
    </article>
    <aside id="sobre">
      <h2>Sobre</h2>
      <p>Um blog sobre café escrito entre uma aula e outra.</p>
    </aside>
  </main>
  <footer>
    <p>© 2026 Blog do Café</p>
  </footer>
</body>
</html>
```
:::

| Tag | Para quê |
|---|---|
| `<header>` | cabeçalho (da página ou de uma seção): logo, título, menu |
| `<nav>` | um grupo de links de navegação |
| `<main>` | o conteúdo principal; **um por página** |
| `<article>` | algo que faz sentido sozinho: post, notícia, comentário, cartão de produto |
| `<section>` | uma parte temática, normalmente com um título |
| `<aside>` | conteúdo lateral, relacionado mas não essencial |
| `<footer>` | rodapé: autoria, direitos, contatos |

## Destaque com significado

- `<strong>`: importância (o navegador mostra em negrito).
- `<em>`: ênfase na fala ("é *bem* mais fácil"), em itálico.
- `<b>` e `<i>` só mudam a aparência, sem dizer nada sobre o texto. Prefira `<strong>` e `<em>`.

:::quiz
Uma lista de cartões de produto numa loja. Cada cartão tem foto, nome, preço e botão de comprar. Qual tag combina
melhor com **cada cartão**?
- [ ] `<section>`
- [x] `<article>`
- [ ] `<aside>`
- [ ] `<div>`
---
Cada cartão faz sentido sozinho (dá até para compartilhar um produto), então é um `<article>`. A lista inteira
poderia ficar numa `<section>` com o título "Produtos".
:::

:::erro-comum Usar o título pelo tamanho
`<h3>` não é "um título menor": é um subtítulo de um `<h2>`. Não pule níveis porque achou o `<h2>` grande demais;
o tamanho se ajusta no CSS. Leitores de tela usam os níveis para montar o índice da página.
:::

:::nota E a `<div>`?
A `<div>` continua útil: quando o agrupamento é só para o CSS (uma caixa, uma coluna) e não tem significado próprio.
:::

:::quiz
Onde fica o menu principal do site?
- [x] Num `<nav>`, normalmente dentro do `<header>`
- [ ] Num `<footer>`
- [ ] Num `<main>`
---
O `<nav>` marca a navegação principal; ele costuma ficar no `<header>`. Links soltos no rodapé (contato, termos)
não precisam de `<nav>`.
:::
