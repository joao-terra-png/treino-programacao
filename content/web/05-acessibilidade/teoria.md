Acessibilidade é fazer a página funcionar para **todo mundo**: quem usa leitor de tela, quem navega só pelo teclado,
quem enxerga pouco, quem está no sol com o celular. A boa notícia: HTML semântico já resolve a maior parte.

## Texto alternativo

O `alt` descreve a imagem para quem não pode vê-la. Imagem **decorativa** (um enfeite) leva `alt=""`: o leitor de
tela pula. Sem `alt` nenhum, ele lê o nome do arquivo ("img underline dois ponto png").

```html
<img src="grafico-vendas.png" alt="Gráfico: as vendas dobraram de janeiro a março">
<img src="enfeite-onda.svg" alt="">
```

:::quiz
Qual é o melhor `alt` para a foto do professor numa página de contato?
- [ ] `alt="imagem"`
- [ ] `alt="foto.jpg"`
- [x] `alt="Professora Marta sorrindo no laboratório"`
- [ ] nenhum `alt`
---
O `alt` descreve o que importa na imagem naquele contexto. "imagem" e o nome do arquivo não dizem nada.
:::

## Botão é `<button>`, link é `<a>`

Uma `<div>` com clique não recebe foco pelo **Tab**, não funciona com Enter/espaço e o leitor de tela não avisa que é
clicável. O `<button>` faz tudo isso sozinho.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Botões</title></head>
<body>
  <div onclick="this.textContent = 'clicou'" style="background:#ddd; padding:4px; width:fit-content">Div clicável</div>
  <p><button onclick="this.textContent = 'clicou'">Botão de verdade</button></p>
  <p><button aria-label="Fechar">×</button> ← o leitor de tela fala "Fechar, botão", não "vezes".</p>
  <p>Clique na prévia e use a tecla Tab: só o botão recebe o foco.</p>
</body>
</html>
```
:::

- `aria-label` dá nome a um elemento que só tem ícone ou símbolo.
- Regra de ouro do ARIA: se existe uma tag HTML que faz o que você quer, use a tag. ARIA é o último recurso.

## Estrutura que se navega

- `<html lang="pt-BR">`: o leitor de tela escolhe a voz certa.
- **Um `<h1>`** e títulos **sem pular níveis** (h1 → h2 → h3): muita gente navega pulando de título em título.
- Campos com `<label>` (tópico de formulários).
- Links que dizem para onde vão: "Baixe o edital" em vez de "clique aqui".

:::erro-comum Tirar o contorno do foco
`*:focus { outline: none; }` deixa a página bonita no mouse e impossível no teclado: ninguém sabe onde está. Se o
contorno padrão incomoda, troque por outro estilo, não apague.
:::

:::nota Contraste
Texto cinza claro em fundo branco fica ilegível para muita gente. A recomendação (WCAG) é contraste de pelo menos
4,5:1 para texto normal. As ferramentas do navegador (F12) mostram o contraste ao inspecionar um texto.
:::
