Strings (`str`) são sequências de caracteres. Valem para elas os índices e as fatias das listas,
mas com uma diferença importante: strings são **imutáveis**.

## Índices, fatias e imutabilidade

:::executar
```python
s = "Python"
print(s[0], s[-1], s[1:4], s[::-1], len(s))
for c in s:
    print(c, end=".")
print()
```
:::

:::executar erro
Strings não mudam: trocar uma letra pelo índice dá erro. Rode e veja.
```python
s = "gato"
s[0] = "p"
```
:::

Para "mudar" uma string, crie outra: `s = "p" + s[1:]` ou `s = s.replace("g", "p")`.

## Métodos mais usados

Todos devolvem uma string **nova** (a original continua igual).

| Método | Exemplo | Resultado |
|---|---|---|
| `upper()`, `lower()` | `"Ana".upper()` | `"ANA"` |
| `strip()` | `"  oi \n".strip()` | `"oi"` |
| `replace(a, b)` | `"a-b-c".replace("-", "")` | `"abc"` |
| `split(sep)` | `"1,2,3".split(",")` | `["1", "2", "3"]` |
| `sep.join(lista)` | `"-".join(["a", "b"])` | `"a-b"` |
| `find(x)` | `"banana".find("na")` | `2` (ou `-1` se não achar) |
| `count(x)` | `"banana".count("a")` | `3` |
| `startswith`, `endswith` | `"aula.py".endswith(".py")` | `True` |
| `isdigit()`, `isalpha()` | `"123".isdigit()` | `True` |

:::preveja
```python
s = "  Ciência da Computação  "
t = s.strip().lower()
print(t)
print(t.split())
print("_".join(t.split()))
print(t.count("c"), "da" in t)
```
```saida
ciência da computação
['ciência', 'da', 'computação']
ciência_da_computação
3 True
```
:::

:::erro-comum Esquecer que os métodos devolvem uma string nova
`nome.upper()` sozinho numa linha não faz nada visível: o resultado se perde.
Escreva `nome = nome.upper()`.
:::

## Montando strings em laço

Somar strings num laço funciona, mas o jeito idiomático é juntar as partes numa lista e usar
`join` no fim — é mais rápido com muitos pedaços.

:::lacuna
Complete para imprimir as iniciais de um nome.
```python
nome = "ada lovelace byron"
iniciais = [p[[[0]]].upper() for p in nome.[[split()]]]
print("[[.]]".join(iniciais))
```
```saida
A.L.B
```
:::

## Caracteres e códigos

`ord(c)` dá o código numérico de um caractere e `chr(n)` faz o contrário. As letras minúsculas
`a`…`z` têm códigos seguidos (97 a 122).

:::executar
```python
print(ord("a"), ord("b"), chr(65))
c = "x"
print(chr((ord(c) - ord("a") + 3) % 26 + ord("a")))  # 3 letras à frente, dando a volta
```
:::

:::quiz
Qual expressão testa se a string `s` é um palíndromo (igual de trás para frente)?
- [ ] `s == s.reverse()`
- [x] `s == s[::-1]`
- [ ] `s.find(s[::-1])`
---
`s[::-1]` é a string invertida. Strings não têm o método `reverse` (listas têm, e ele muda a
lista em vez de devolver uma nova).
:::

:::comparacao C
Em C, uma string é um vetor de `char` terminado por `'\0'`, e pode ser alterada:
```c
char s[] = "gato";
s[0] = 'p';              /* agora é "pato" */
printf("%zu\n", strlen(s));
```
Não há `split` nem `replace` prontos: você percorre o vetor com um laço.
:::
