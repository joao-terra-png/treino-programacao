Um **dicionário** (`dict`) liga **chaves** a **valores**, como uma agenda liga nomes a telefones.
Um **conjunto** (`set`) guarda valores **sem repetição** e sem ordem. Os dois procuram um
elemento em tempo praticamente constante, por mais itens que tenham.

## Dicionários

:::executar
```python
idades = {"Ana": 19, "Bruno": 22}
idades["Carla"] = 20          # cria uma chave nova
idades["Ana"] += 1            # muda um valor
print(idades)
print(idades["Bruno"], len(idades), "Davi" in idades)
for nome, idade in idades.items():
    print(nome, "tem", idade)
```
:::

- `d[chave]` lê (ou escreve) o valor da chave.
- `chave in d` testa se a chave existe.
- `d.keys()`, `d.values()` e `d.items()` percorrem as chaves, os valores e os pares.
- Desde o Python 3.7, o dicionário lembra a **ordem de inserção**.

:::erro-comum `KeyError`
Ler uma chave que não existe dá `KeyError`. Use `d.get(chave, padrao)`, que devolve `padrao`
quando a chave não existe, ou teste antes com `if chave in d`.
:::

## Contando com dicionário

O uso mais comum: contar quantas vezes cada coisa aparece.

:::executar
```python
texto = "banana"
contagem = {}
for letra in texto:
    contagem[letra] = contagem.get(letra, 0) + 1
print(contagem)
```
:::

:::preveja
```python
d = {"a": 1, "b": 2}
d["c"] = d.get("a", 0) + d.get("z", 10)
print(d)
print(sorted(d, key=d.get, reverse=True))
```
```saida
{'a': 1, 'b': 2, 'c': 11}
['c', 'b', 'a']
```
:::

## Conjuntos

:::executar
```python
a = {1, 2, 3, 4}
b = {3, 4, 5}
print(a | b)   # união
print(a & b)   # interseção
print(a - b)   # diferença
print(set("arara"))
vazio = set()  # {} sozinho é um dicionário vazio!
```
:::

:::quiz
Qual é o jeito mais simples de saber quantos valores **diferentes** há em uma lista `v`?
- [ ] `len(v)`
- [x] `len(set(v))`
- [ ] `v.count()`
---
`set(v)` descarta as repetições, então `len(set(v))` conta os valores distintos.
:::

:::lacuna
Complete para contar as palavras de uma frase.
```python
frase = "o rato roeu a roupa do rei o rato"
cont = {}
for p in frase.split():
    cont[p] = cont.[[get]](p, 0) + 1
print(cont["[[rato]]"])
```
```saida
2
```
:::

## O que pode ser chave?

Chaves de dicionário e elementos de conjunto precisam ser **imutáveis**: números, textos,
tuplas. Listas não podem (dá `TypeError: unhashable type: 'list'`); use uma tupla no lugar.

:::comparacao C
C não tem dicionário pronto. Quando as chaves são números pequenos, usa-se um vetor indexado
pela chave (`int contagem[256]` para contar letras); para chaves quaisquer, é preciso implementar
uma **tabela hash** — você vai fazer isso na trilha de AED.
:::
