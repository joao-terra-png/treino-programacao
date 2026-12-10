**Variáveis CSS** (o nome oficial é *custom properties*) guardam um valor para usar em vários lugares. Mudou a cor
da marca? Muda num lugar só.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Variáveis</title>
  <style>
    :root {
      --cor-marca: #2a6;
      --espaco: 12px;
      --raio: 8px;
    }
    .botao {
      background: var(--cor-marca);
      color: white;
      padding: var(--espaco);
      border: none;
      border-radius: var(--raio);
    }
    .cartao {
      border: 2px solid var(--cor-marca);
      padding: var(--espaco);
      border-radius: var(--raio);
      margin-top: var(--espaco);
    }
    .perigo { --cor-marca: crimson; }   /* redefine só aqui dentro */
  </style>
</head>
<body>
  <button class="botao">Salvar</button>
  <div class="cartao">Cartão com a cor da marca.</div>
  <div class="perigo">
    <button class="botao">Apagar</button>
    <div class="cartao">Dentro de .perigo a variável vale crimson.</div>
  </div>
</body>
</html>
```
:::

- O nome começa com **dois hífens**: `--cor-marca`. Para ler, `var(--cor-marca)`.
- `:root` é o elemento `<html>`: definir ali deixa a variável valendo na página inteira.
- Variáveis **herdam**: um elemento pode redefinir e todos os filhos dele passam a ver o novo valor (é assim que se
  faz um "tema" para uma parte da página).
- `var(--cor, gray)`: o segundo valor é a **reserva**, usada se a variável não existir.

:::quiz
```css
:root { --tam: 16px; }
.grande { --tam: 24px; }
p { font-size: var(--tam); }
```
Qual o tamanho de um `<p>` dentro de `<div class="grande">`?
- [ ] 16px
- [x] 24px
- [ ] nenhum: `var` não funciona em font-size
---
O `<p>` herda `--tam` do ancestral mais próximo que a define: a `.grande`, com 24px.
:::

## Tema escuro

Combinando variáveis com a media query `prefers-color-scheme`, a página segue o tema do sistema trocando só as
variáveis:

```css
:root { --fundo: white; --texto: #222; }
@media (prefers-color-scheme: dark) {
  :root { --fundo: #111; --texto: #eee; }
}
body { background: var(--fundo); color: var(--texto); }
```

:::nota Este site faz isso
Os temas Aero, Aero Noite e Aero Básico do Linha de Código são, quase inteiros, um conjunto de variáveis CSS
redefinidas a cada tema.
:::

:::erro-comum Esquecer o `var()`
`color: --cor-marca;` não funciona: o navegador ignora a declaração. É sempre `color: var(--cor-marca);`.
:::
