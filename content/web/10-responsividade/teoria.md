Uma página **responsiva** se adapta ao tamanho da tela: do celular de 375px ao monitor de 1920px, com o mesmo HTML.

## O viewport

Sem esta linha no `<head>`, o celular finge ter 980px de largura e mostra a página miniaturizada:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

## Media queries

Uma *media query* aplica regras só quando a condição vale. O jeito mais usado é **mobile first**: o CSS normal é o
do celular, e as media queries com `min-width` acrescentam o que muda nas telas maiores.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Responsivo</title>
  <style>
    .cartoes { display: grid; gap: 8px; }           /* celular: uma coluna */
    .cartoes div { background: #cde; padding: 16px; }

    @media (min-width: 600px) {                     /* tablet: duas colunas */
      .cartoes { grid-template-columns: 1fr 1fr; }
    }
    @media (min-width: 900px) {                     /* computador: quatro */
      .cartoes { grid-template-columns: repeat(4, 1fr); }
    }
  </style>
</head>
<body>
  <p>Troque a largura da prévia (Inteira / 768 / 375) e veja as colunas mudarem.</p>
  <div class="cartoes"><div>1</div><div>2</div><div>3</div><div>4</div></div>
</body>
</html>
```
:::

:::quiz
Com `@media (min-width: 600px) { … }`, as regras de dentro valem numa tela de:
- [ ] até 600px
- [x] 600px ou mais
- [ ] exatamente 600px
---
`min-width: 600px` = "a largura mínima é 600px", ou seja, de 600 para cima. `max-width` faz o contrário.
:::

## Unidades que se adaptam

| Unidade | Relativa a |
|---|---|
| `%` | o tamanho do pai |
| `vw`, `vh` | 1% da largura / altura da janela |
| `rem` | o tamanho da fonte da raiz (normalmente 16px) |
| `em` | o tamanho da fonte do próprio elemento |

- `max-width: 100%` numa imagem impede que ela passe da largura da tela.
- `clamp(1rem, 4vw, 2rem)` dá um tamanho que acompanha a tela, mas nunca sai dos limites.

:::nota Grid que se ajusta sozinho
`grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))` cria quantas colunas de pelo menos 200px couberem,
sem nenhuma media query.
:::

:::erro-comum Largura fixa
`width: 900px` num contêiner faz aparecer a rolagem horizontal no celular. Prefira `max-width: 900px` (no máximo
900, menos se a tela for menor).
:::
