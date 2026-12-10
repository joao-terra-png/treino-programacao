Tabelas servem para **dados em linhas e colunas**: notas, horários, preços. (Para arrumar a página em colunas, o
certo é CSS: flexbox e grid, mais adiante.)

## A estrutura

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Notas</title>
  <style> table, th, td { border: 1px solid #999; border-collapse: collapse; padding: 4px 8px; } </style>
</head>
<body>
  <table>
    <caption>Notas do semestre</caption>
    <thead>
      <tr><th>Disciplina</th><th>P1</th><th>P2</th></tr>
    </thead>
    <tbody>
      <tr><td>Cálculo</td><td>7,5</td><td>8,0</td></tr>
      <tr><td>Programação</td><td>9,0</td><td>9,5</td></tr>
    </tbody>
    <tfoot>
      <tr><td>Média geral</td><td colspan="2">8,5</td></tr>
    </tfoot>
  </table>
</body>
</html>
```
:::

- `<table>` é a tabela; `<tr>` (*table row*) é uma linha.
- Dentro da linha: `<th>` é uma célula de **cabeçalho** (negrito e centralizada) e `<td>` uma célula de dado.
- `<caption>` é o título da tabela (logo depois do `<table>`).
- `<thead>`, `<tbody>` e `<tfoot>` separam cabeçalho, corpo e rodapé. Mesmo sem eles o navegador cria um `<tbody>`
  sozinho, então `table > tr` não acha nada: use `table tr`.

## Juntando células

`colspan="2"` faz a célula ocupar duas **colunas**; `rowspan="2"` faz ocupar duas **linhas**. Ao juntar, a linha
fica com menos `<td>`.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8"><title>Horário</title>
  <style> th, td { border: 1px solid #999; padding: 4px 8px; } table { border-collapse: collapse; } </style>
</head>
<body>
  <table>
    <tr><th></th><th>Segunda</th><th>Terça</th></tr>
    <tr><th>8h</th><td rowspan="2">Cálculo</td><td>Física</td></tr>
    <tr><th>10h</th><td>Programação</td></tr>
    <tr><th>14h</th><td colspan="2">Laboratório</td></tr>
  </table>
</body>
</html>
```
:::

:::quiz
Uma linha com `<td colspan="3">Total</td><td>100</td>` ocupa quantas colunas?
- [ ] 2
- [ ] 3
- [x] 4
---
A primeira célula vale por 3 colunas e a segunda por 1.
:::

:::nota Acessibilidade
`<th scope="col">` (cabeçalho de coluna) e `<th scope="row">` (de linha) ajudam o leitor de tela a dizer
"P1, Cálculo: 7,5" em vez de só "7,5".
:::
