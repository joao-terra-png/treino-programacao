Texto também é número: cada caractere tem um **código**, e o código é guardado em bytes. E números maiores que
um byte ocupam vários bytes, guardados numa **ordem** que depende do processador.

## ASCII

A tabela **ASCII** (1963) usa 7 bits: códigos de 0 a 127. Alguns que vale conhecer:

| caractere | código | hexa |
|---|---|---|
| `'0'`–`'9'` | 48–57 | 0x30–0x39 |
| `'A'`–`'Z'` | 65–90 | 0x41–0x5A |
| `'a'`–`'z'` | 97–122 | 0x61–0x7A |
| espaço | 32 | 0x20 |
| `'\n'` (nova linha) | 10 | 0x0A |
| `'\0'` (fim de string em C) | 0 | 0x00 |

Repare nos truques: o dígito `c` vale `c − '0'`; maiúscula e minúscula diferem só no bit 5 (`0x20`): `'a' − 32 =
'A'`, e `c ^ 0x20` troca de uma para a outra.

:::executar
```c
#include <stdio.h>

int main(void) {
    char s[] = "Ola, AOC!";
    for (int i = 0; s[i] != '\0'; i++) printf("%c=%d ", s[i], s[i]);
    printf("\n'7' - '0' = %d, 'a' ^ 0x20 = %c\n", '7' - '0', 'a' ^ 0x20);
    return 0;
}
```
:::

## Unicode e UTF-8

ASCII não tem `ã`, `ç`, `€` nem emojis. O **Unicode** dá um número (o *code point*, escrito `U+00E7`) para
cada caractere de todas as escritas. O **UTF-8** é o jeito mais usado de guardar esses números em bytes:

| code point | bytes | formato |
|---|---|---|
| até U+007F | 1 | `0xxxxxxx` (igual ao ASCII) |
| até U+07FF | 2 | `110xxxxx 10xxxxxx` |
| até U+FFFF | 3 | `1110xxxx 10xxxxxx 10xxxxxx` |
| até U+10FFFF | 4 | `11110xxx 10xxxxxx 10xxxxxx 10xxxxxx` |

Os `x` são os bits do code point, do mais significativo para o menos. Exemplo: `é = U+00E9 = 000 1110 1001` →
`110 00011` `10 101001` = `C3 A9`.

:::bytes Olá, AOC €
Digite um texto e veja os bytes de cada caractere. Em C, `strlen("Olá")` dá **4**, não 3: conta bytes.
:::

:::quiz
Quantos bytes tem a string `"ação"` em UTF-8 (sem o `\0`)?
- [ ] 4
- [x] 6
- [ ] 8
---
`a` e `o` têm 1 byte cada; `ç` (U+00E7) e `ã` (U+00E3) têm 2 cada: 1 + 2 + 2 + 1 = 6.
:::

## Endianness: a ordem dos bytes

A memória é endereçada **byte a byte**, mas um `int` tem 4 bytes. Em que ordem eles ficam?

- **little-endian**: o byte **menos** significativo no endereço menor. É o do RISC-V, do x86 e do ARM
  (na prática, quase todo computador de hoje).
- **big-endian**: o byte **mais** significativo primeiro, a ordem "de leitura". É a ordem dos protocolos de
  rede.

```
0x12345678 no endereço 0x200:
                 0x200 0x201 0x202 0x203
little-endian:    78    56    34    12
big-endian:       12    34    56    78
```

:::bytes
Mude a palavra de 32 bits e compare as duas ordens. No simulador RISC-V, a aba Memória mostra as palavras já
montadas, mas a coluna de texto (ASCII) mostra os bytes na ordem dos endereços.
:::

:::preveja
O que este programa imprime num computador little-endian?
```c
#include <stdio.h>

int main(void) {
    unsigned int x = 0x41424344;
    unsigned char *p = (unsigned char *)&x;
    printf("%c%c%c%c\n", p[0], p[1], p[2], p[3]);
    return 0;
}
```
```saida
DCBA
```
:::

`0x44` é `'D'` e fica no primeiro endereço. Endianness só aparece quando olhamos os bytes de um número um por um
(ao gravar arquivos binários, mandar pela rede ou depurar a memória).
