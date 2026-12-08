Quando algo dá errado durante a execução (dividir por zero, converter `"abc"` para `int`, abrir
um arquivo que não existe), o Python **lança uma exceção**. Se ninguém tratar, o programa para e
mostra o *traceback*. Com `try/except`, você decide o que fazer.

## Lendo um traceback

:::executar erro
Leia a mensagem de baixo para cima: a última linha diz **o que** aconteceu; as de cima, **onde**.
```python
def media(v):
    return sum(v) / len(v)

print(media([8, 9]))
print(media([]))
```
:::

## `try` e `except`

:::executar
Troque a entrada por `abc` e depois por `0`.
```python
try:
    n = int(input())
    print(100 / n)
except ValueError:
    print("Isso não é um número inteiro.")
except ZeroDivisionError:
    print("Não dá para dividir por zero.")
print("o programa continua")
```
```entrada
8
```
:::

O Python testa os `except` em ordem e roda o primeiro que combina com o tipo da exceção.

| Exceção | Quando acontece |
|---|---|
| `ValueError` | valor do tipo certo, mas inválido (`int("abc")`) |
| `TypeError` | tipo errado (`"a" + 1`) |
| `ZeroDivisionError` | divisão por zero |
| `IndexError`, `KeyError` | índice ou chave que não existe |
| `FileNotFoundError` | arquivo inexistente |

:::erro-comum `except:` sozinho
Um `except:` (ou `except Exception:`) genérico esconde **todos** os erros — inclusive os bugs
do seu código, como um nome de variável errado. Capture só as exceções que você espera e sabe tratar.
:::

## `else` e `finally`

- `else`: roda se o `try` terminou **sem** exceção;
- `finally`: roda **sempre**, com ou sem exceção (ótimo para liberar recursos).

:::preveja
```python
def teste(x):
    try:
        r = 10 // x
    except ZeroDivisionError:
        print("erro")
    else:
        print("ok", r)
    finally:
        print("fim")

teste(5)
teste(0)
```
```saida
ok 2
fim
erro
fim
```
:::

## Lançando exceções: `raise`

Suas funções também podem lançar exceções quando recebem algo inválido. Com `as e`, você acessa
a mensagem.

:::executar
```python
def sacar(saldo, valor):
    if valor <= 0:
        raise ValueError("o valor precisa ser positivo")
    if valor > saldo:
        raise ValueError(f"saldo insuficiente: faltam {valor - saldo}")
    return saldo - valor

for v in [30, -5, 500]:
    try:
        print("novo saldo:", sacar(100, v))
    except ValueError as e:
        print("erro:", e)
```
:::

## Exceções próprias

Crie uma classe que herda de `Exception` para dar nome aos erros do seu domínio:

:::lacuna
```python
class NotaInvalida([[Exception]]):
    pass

def validar(nota):
    if not 0 <= nota <= 10:
        [[raise]] NotaInvalida(f"nota fora da faixa: {nota}")
    return nota

try:
    validar(11)
except NotaInvalida as e:
    print(e)
```
```saida
nota fora da faixa: 11
```
:::

:::quiz
Em qual situação o bloco `finally` **não** roda?
- [ ] Quando o `try` levanta uma exceção que nenhum `except` captura
- [ ] Quando há um `return` dentro do `try`
- [x] Ele sempre roda (enquanto o programa não for encerrado à força)
---
O `finally` roda até quando a exceção "escapa" ou quando o `try` tem `return`: ele executa antes
de a função de fato retornar.
:::

:::comparacao C
C não tem exceções: as funções sinalizam erro pelo valor de retorno, e quem chama precisa conferir:
```c
FILE *f = fopen("dados.txt", "r");
if (f == NULL) {
    perror("fopen");
    return 1;
}
```
Esquecer de conferir faz o erro passar em silêncio — em Python, uma exceção não tratada para o programa.
:::
