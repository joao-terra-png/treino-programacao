Uma `string` é uma sequência de caracteres (`char`). Em C#, strings são **imutáveis**: todo método que
"muda" uma string na verdade devolve uma **nova**.

## Índices, tamanho e caracteres

:::executar
```csharp
string s = "Programação";
Console.WriteLine(s.Length);       // 11
Console.WriteLine(s[0]);           // 'P' (um char)
Console.WriteLine(s[s.Length - 1]);
foreach (char c in "abc")
{
    Console.WriteLine($"{c} -> código {(int)c}");
}
```
:::

:::erro-comum `s[0] = 'p'` não compila
Como a string é imutável, não dá para trocar um caractere no lugar. Crie outra string
(`"p" + s.Substring(1)`), ou trabalhe com um `char[]` / `StringBuilder` e converta no fim.
:::

## Métodos mais usados

:::executar
```csharp
string frase = "  Olá, Mundo do C#!  ";
string t = frase.Trim();                    // tira espaços das pontas
Console.WriteLine($"[{t}]");
Console.WriteLine(t.ToUpper());
Console.WriteLine(t.ToLower());
Console.WriteLine(t.Contains("Mundo"));     // True
Console.WriteLine(t.StartsWith("Olá"));     // True
Console.WriteLine(t.IndexOf("do"));         // primeira posição de "do"
Console.WriteLine(t.Substring(5, 5));       // a partir da posição 5, 5 caracteres
Console.WriteLine(t.Replace("C#", "Python"));
```
:::

:::preveja
```csharp
string s = "banana";
Console.WriteLine(s.IndexOf('n'));
Console.WriteLine(s.LastIndexOf('a'));
Console.WriteLine(s.Substring(2));
Console.WriteLine(s.Replace("an", "AN"));
Console.WriteLine(s);
```
```saida
2
5
nana
bANANa
banana
```
:::

A última linha mostra a imutabilidade: `Replace` devolveu uma string nova e `s` continuou `banana`.

## `Split` e `Join`

:::executar
```csharp
string csv = "Ana;19;Computação";
string[] campos = csv.Split(';');
Console.WriteLine(campos[2]);

string[] palavras = "o rato roeu a roupa".Split(' ');
Array.Reverse(palavras);
Console.WriteLine(string.Join(" ", palavras));
```
:::

## O tipo `char`

`char` é um caractere; por trás, é um número (o código Unicode). A classe `char` tem testes úteis:

:::executar
```csharp
string texto = "C# 12 é Legal!";
int letras = 0, digitos = 0, maiusculas = 0;
foreach (char c in texto)
{
    if (char.IsLetter(c)) letras++;
    if (char.IsDigit(c)) digitos++;
    if (char.IsUpper(c)) maiusculas++;
}
Console.WriteLine($"{letras} letras, {digitos} dígitos, {maiusculas} maiúsculas");

char proxima = (char)('a' + 1);
Console.WriteLine(proxima);                 // b
Console.WriteLine('7' - '0');               // 7: dígito -> número
Console.WriteLine(char.ToUpper('q'));
```
:::

:::lacuna
Complete para contar quantas vezes a letra `a` (maiúscula ou minúscula) aparece.
```csharp
string s = "Abracadabra";
int cont = 0;
foreach ([[char]] c in s)
{
    if (char.[[ToLower]](c) == 'a') cont++;
}
Console.WriteLine(cont);
```
```saida
5
```
:::

## Comparando strings

:::executar
```csharp
string a = "maçã", b = "MAÇÃ";
Console.WriteLine(a == b);                                              // False
Console.WriteLine(string.Equals(a, b, StringComparison.OrdinalIgnoreCase));
Console.WriteLine(string.Compare("abacaxi", "banana") < 0);             // vem antes?
Console.WriteLine(string.IsNullOrWhiteSpace("   "));
```
:::

## Construindo strings grandes: `StringBuilder`

Como cada `+` cria uma string nova, concatenar dentro de um laço muito longo fica lento. O
`StringBuilder` monta o texto num buffer que cresce:

:::executar
```csharp
var sb = new StringBuilder();
for (int i = 1; i <= 5; i++)
{
    sb.Append(i);
    if (i < 5) sb.Append('-');
}
sb.AppendLine();
sb.Append("fim");
Console.WriteLine(sb.ToString());
```
:::

## Strings especiais

:::executar
```csharp
Console.WriteLine("linha 1\nlinha 2\tcom tab");   // sequências de escape
Console.WriteLine("aspas: \" e barra: \\");
Console.WriteLine(@"C:\pasta\arquivo.txt");         // verbatim: \ é literal
string nome = "Ana";
Console.WriteLine($"Olá, {nome}! Você tem {nome.Length} letras no nome.");
```
:::

:::comparacao Python
Python tem fatias (`s[1:4]`, `s[::-1]`); C# usa `Substring` e, nas versões novas, *ranges*:
```csharp
string s = "Programação";
Console.WriteLine(s[1..4]);      // "rog" — como s[1:4] em Python
Console.WriteLine(s[^1]);        // último caractere — como s[-1]
```
Para inverter: `new string(s.Reverse().ToArray())`, ou um `char[]` com `Array.Reverse`.
:::

:::quiz
Qual expressão devolve `"ABC"` a partir de `string s = "abc";`?
- [ ] `s.ToUpper` (sem parênteses)
- [x] `s.ToUpper()`
- [ ] `s.Upper()`
---
`ToUpper` é um **método**: precisa dos parênteses para ser chamado. E ele não altera `s`: devolve uma
string nova, que você precisa guardar ou usar.
:::

:::comparacao C
Em C, uma string é um vetor de `char` terminado em `'\0'`, e você compara com `strcmp`, copia com `strcpy`
etc. Em C#, a `string` é um objeto que sabe o próprio tamanho e é comparada com `==`.
:::
