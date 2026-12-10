**Flexbox** arruma itens numa **direção** (uma linha ou uma coluna): menus, barras, cartões lado a lado, centralizar
alguma coisa. A regra vai no **pai** (o contêiner); os filhos viram itens flexíveis.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Flex</title>
  <style>
    .barra {
      display: flex;
      justify-content: space-between;  /* no eixo principal (a linha) */
      align-items: center;             /* no eixo cruzado (a altura) */
      gap: 12px;
      background: #223;
      color: white;
      padding: 8px 16px;
    }
    .barra nav { display: flex; gap: 12px; }
    .barra a { color: #9cf; }
  </style>
</head>
<body>
  <header class="barra">
    <strong>Logo</strong>
    <nav><a href="#">Início</a><a href="#">Cursos</a><a href="#">Contato</a></nav>
  </header>
</body>
</html>
```
:::

## No contêiner

| Propriedade | O que faz | Valores comuns |
|---|---|---|
| `flex-direction` | a direção do eixo principal | `row` (padrão), `column` |
| `justify-content` | distribui no eixo **principal** | `flex-start`, `center`, `flex-end`, `space-between`, `space-around` |
| `align-items` | alinha no eixo **cruzado** | `stretch` (padrão), `center`, `flex-start`, `flex-end` |
| `gap` | espaço entre os itens | `12px` |
| `flex-wrap` | deixa quebrar em várias linhas | `nowrap` (padrão), `wrap` |

:::erro-comum Trocar os eixos
Com `flex-direction: column`, o eixo principal vira o **vertical**: aí `justify-content` mexe na altura e
`align-items` na largura. Quando "o center não funcionou", confira a direção.
:::

## Nos itens

- `flex: 1` faz o item **crescer** para ocupar o espaço que sobra (dois itens com `flex: 1` dividem meio a meio;
  `flex: 2` pega o dobro).
- `flex-shrink: 0` impede o item de encolher.
- `align-self` muda o alinhamento de um item só; `order` muda a ordem visual (cuidado: o leitor de tela segue o HTML).

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Centro</title>
  <style>
    .tela { display: flex; justify-content: center; align-items: center; height: 180px; background: #eef; }
    .linha { display: flex; gap: 8px; margin-top: 8px; }
    .linha div { background: #cde; padding: 8px; }
    .cresce { flex: 1; }
  </style>
</head>
<body>
  <div class="tela"><p>Centralizado nos dois eixos 🎯</p></div>
  <div class="linha"><div>fixo</div><div class="cresce">flex: 1 (ocupa o resto)</div><div>fixo</div></div>
</body>
</html>
```
:::

:::quiz
Um contêiner tem `display: flex; flex-direction: column; align-items: center;`. Os itens ficam:
- [ ] em linha, centralizados na vertical
- [x] empilhados, centralizados na horizontal
- [ ] empilhados, centralizados na vertical
---
Em `column` o eixo principal é o vertical (empilha) e o cruzado é o horizontal: `align-items: center` centraliza
na largura.
:::
