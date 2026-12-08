Condicionais deixam o programa escolher um caminho. O bloco que depende da condição é marcado
pela **indentação** depois dos dois-pontos.

## `if`, `elif` e `else`

:::executar
```python
nota = float(input())
if nota >= 6:
    print("Aprovado")
elif nota >= 4:
    print("Recuperação")
else:
    print("Reprovado")
print("Fim")  # fora do if: sempre roda
```
```entrada
5.5
```
:::

Só **um** dos ramos roda: o primeiro cuja condição for verdadeira. O `elif` e o `else` são opcionais.

:::erro-comum Esquecer os dois-pontos ou a indentação
`if nota >= 6` sem `:` é erro de sintaxe. E a linha de dentro precisa estar mais à direita
(4 espaços). Se misturar indentações, o Python reclama com `IndentationError`.
:::

## Comparações e operadores lógicos

| Comparação | Significado | | Lógico | Verdadeiro quando |
|---|---|---|---|---|
| `==` | igual | | `and` | as duas condições são verdadeiras |
| `!=` | diferente | | `or` | pelo menos uma é verdadeira |
| `< <= > >=` | ordem | | `not` | a condição é falsa |

Python permite **encadear** comparações, como na matemática: `0 <= x < 10`.

:::preveja
```python
x = 7
print(x > 5 and x < 10)
print(x < 5 or x == 7)
print(not x > 5)
print(1 < x <= 7)
```
```saida
True
True
False
True
```
:::

:::quiz
Qual condição testa se `ano` é bissexto (divisível por 4, mas não por 100, a não ser que seja por 400)?
- [ ] `ano % 4 == 0 or ano % 100 != 0 and ano % 400 == 0`
- [x] `ano % 4 == 0 and ano % 100 != 0 or ano % 400 == 0`
- [ ] `ano % 400 == 0 and ano % 4 == 0`
---
`and` tem precedência maior que `or`, então a segunda opção lê como
`(ano % 4 == 0 and ano % 100 != 0) or ano % 400 == 0` — exatamente a regra. Na dúvida, use parênteses.
:::

## Valores "verdadeiros" e "falsos"

Em um `if`, qualquer valor vale como condição. São **falsos**: `0`, `0.0`, `""` (texto vazio),
`[]`, `None` e `False`. Todo o resto é verdadeiro.

:::executar
```python
nome = ""
if nome:
    print("Oi,", nome)
else:
    print("Nome vazio!")
```
:::

## Expressão condicional

Para escolher entre dois valores numa linha só: `valor_se_verdade if condição else valor_se_falso`.

:::lacuna
Complete para imprimir `par` ou `ímpar`.
```python
n = 7
print("par" [[if]] n % 2 == 0 [[else]] "ímpar")
```
```saida
ímpar
```
:::

:::comparacao C
Em C, a condição vai entre parênteses e o bloco entre chaves; a indentação é só estética:
```c
if (nota >= 6) {
    printf("Aprovado\n");
} else if (nota >= 4) {
    printf("Recuperação\n");
} else {
    printf("Reprovado\n");
}
```
O `x > 5 ? "a" : "b"` do C equivale a `"a" if x > 5 else "b"` em Python.
:::

:::nota `match`
Desde o Python 3.10 existe o `match`/`case`, parecido com o `switch` de C. Para comparar com
alguns valores fixos ele é elegante, mas `if/elif` resolve tudo o que veremos aqui.
:::
