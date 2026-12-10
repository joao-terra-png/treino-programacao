**JavaScript** é a linguagem que roda dentro do navegador: é ela que faz a página reagir a cliques, buscar dados e
mudar o conteúdo. Neste tópico ela roda **sem página**, como um programa de console: `console.log` escreve na saída e
`prompt()` lê uma linha da entrada (igual ao `input()` do Python).

:::executar
```javascript
const nome = prompt();
const idade = Number(prompt());
console.log(`Olá, ${nome}! Daqui a 10 anos você terá ${idade + 10}.`);
```
```entrada
Ana
19
```
:::

## Variáveis e tipos

- `const` para o que não muda (o mais comum); `let` para o que muda. Evite `var` (regras antigas e confusas).
- Tipos: `number` (inteiros e reais são o mesmo tipo), `string`, `boolean`, `null`, `undefined`, objetos e arrays.
- **Template string** com crase: `` `Total: ${preco * qtd}` `` coloca o valor de qualquer expressão no texto.
- `prompt()` devolve **string**. Para fazer contas, converta: `Number(texto)` ou `parseInt(texto)`.

:::preveja
O que este programa imprime?
```javascript
console.log("2" + 3);
console.log("2" * 3);
console.log(2 == "2", 2 === "2");
```
```saida
23
6
true false
```
:::

O `+` com uma string **concatena**; `*` converte para número. `==` converte os tipos antes de comparar e `===` não:
use sempre `===` e `!==`.

## Decisões, laços e funções

:::executar
```javascript
function classificar(nota) {
  if (nota >= 6) return "aprovado";
  else if (nota >= 4) return "recuperação";
  return "reprovado";
}

const notas = [7.5, 3, 5];
for (const n of notas) {
  console.log(n, classificar(n));
}

const dobro = (x) => x * 2;          // função de seta (arrow function)
let i = 0;
while (i < 3) {
  console.log(dobro(i));
  i++;
}
```
:::

## Arrays e objetos

:::executar
```javascript
const nums = [5, 2, 9, 1];
nums.push(7);                                   // acrescenta no fim
console.log(nums.length, nums[0]);              // 5 5
console.log(nums.map((x) => x * 10));           // transforma cada um
console.log(nums.filter((x) => x > 4));         // só os que passam no teste
console.log(nums.reduce((s, x) => s + x, 0));   // soma
console.log([...nums].sort((a, b) => a - b));   // ordena números (cópia)

const aluno = { nome: "Bia", curso: "BCC", notas: [8, 9] };
aluno.ano = 2;
console.log(aluno.nome, aluno["curso"], Object.keys(aluno));
console.log(JSON.stringify(aluno));
```
:::

:::erro-comum `sort()` sem comparação
`[10, 9, 1].sort()` dá `[1, 10, 9]`: sem função, o `sort` compara como **texto**. Para números, use
`sort((a, b) => a - b)`.
:::

:::lacuna
Complete para imprimir a média do array.
```javascript
const v = [4, 8, 6];
const soma = v.[[reduce]]((s, x) => s + x, 0);
console.log(soma / v.[[length]]);
```
:::

:::comparacao Python
`const`/`let` no lugar da atribuição direta, chaves `{}` no lugar da indentação, `console.log` ≈ `print`,
`prompt()` ≈ `input()`, arrays ≈ listas e objetos ≈ dicionários. `for (const x of lista)` ≈ `for x in lista`.
:::
