Quando o navegador lê o HTML, ele monta uma **árvore de objetos**, o **DOM** (*Document Object Model*). O JavaScript
mexe nessa árvore, e a tela muda junto.

## Achar elementos

```javascript
document.querySelector('#titulo');      // o primeiro que casa com o seletor CSS (ou null)
document.querySelectorAll('li.feito');  // todos (uma NodeList; [...lista] vira array)
```

Os seletores são **os mesmos do CSS**: tudo que você aprendeu nos tópicos de CSS vale aqui.

## Mudar texto, atributos e classes

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>DOM</title>
  <style>.feito { text-decoration: line-through; color: gray; }</style>
</head>
<body>
  <h1 id="titulo">Tarefas</h1>
  <ul id="lista">
    <li>Estudar HTML</li>
    <li>Estudar CSS</li>
  </ul>
  <script>
    const titulo = document.querySelector('#titulo');
    titulo.textContent = 'Minhas tarefas';         // troca o texto

    const itens = document.querySelectorAll('#lista li');
    itens[0].classList.add('feito');               // add, remove, toggle, contains

    const novo = document.createElement('li');     // cria um elemento…
    novo.textContent = 'Estudar JavaScript';
    document.querySelector('#lista').append(novo); // …e coloca na página

    console.log('itens agora:', document.querySelectorAll('#lista li').length);
  </script>
</body>
</html>
```
:::

| Para | Use |
|---|---|
| ler/trocar o texto | `el.textContent` |
| atributos | `el.getAttribute('href')`, `el.setAttribute('href', '#')`, ou direto: `img.src`, `input.value` |
| classes | `el.classList.add/remove/toggle('x')` |
| estilo de um elemento | `el.style.color = 'red'` (prefira trocar classes) |
| criar | `document.createElement('li')` + `pai.append(filho)` |
| remover | `el.remove()` |

:::erro-comum `innerHTML` com texto do usuário
`el.innerHTML = nomeDigitado` interpreta o texto como HTML: se a pessoa digitar `<img src=x onerror=...>`, o código
dela roda na sua página (isso se chama **XSS**). Para texto, use `textContent`, que nunca vira HTML.
:::

:::erro-comum Script antes do HTML
Um `<script>` no `<head>` roda **antes** de o `<body>` existir: o `querySelector` devolve `null` e a próxima linha
dá "Cannot read properties of null". Coloque o script no fim do `<body>` ou use `<script defer src="…">`.
:::

:::quiz
`document.querySelectorAll('.item').textContent = 'x'` muda o texto de todos os `.item`?
- [ ] sim
- [x] não: é preciso percorrer a lista
---
`querySelectorAll` devolve uma lista; atribuir uma propriedade nela não muda os elementos. Use
`for (const el of lista) el.textContent = 'x';` ou `lista.forEach(...)`.
:::

:::nota Gerar a partir de dados
O padrão mais comum é ter os dados num array e gerar os elementos com um laço: é assim que listas de produtos,
comentários e mensagens aparecem nos sites.
:::
