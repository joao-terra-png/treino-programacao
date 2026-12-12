A serial vai nos **dois sentidos**: o Arduino escreve com `print`/`println` e lê o que o computador manda.

| Função | O que faz |
| --- | --- |
| `Serial.available()` | quantos caracteres chegaram e ainda não foram lidos |
| `Serial.read()` | lê **um** caractere (−1 se não há nada) |
| `Serial.parseInt()` | lê um número inteiro (espera até 1 s) |
| `Serial.readStringUntil('\n')` | lê até o fim da linha (sem o `\n`) |
| `Serial.write(c)` | escreve o caractere como está |

:::arduino
Rode e mande números pela caixa embaixo do monitor serial (com "nova linha" marcado).
```arduino
void setup() {
  Serial.begin(9600);
  Serial.println("Mande um numero:");
}

void loop() {
  if (Serial.available() > 0) {
    long n = Serial.readStringUntil('\n').toInt();
    Serial.print(n);
    Serial.print(" ao quadrado = ");
    Serial.println(n * n);
  }
}
```
:::


O monitor da IDE manda um `\n` no fim (opção "Nova linha"). `readStringUntil('\n')` usa isso para separar as linhas.

## Comandos de texto

A `String` do Arduino tem `trim()` (tira espaços e `\r`), `indexOf`, `substring`, `toInt()` e comparação com `==`:

:::executar
A entrada é o roteiro: em 0,5 s chega "led 21" e em 1,2 s chega "oi".
```arduino
void setup() {
  Serial.begin(9600);
}

void loop() {
  if (Serial.available() == 0) return;
  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  int espaco = cmd.indexOf(' ');
  if (espaco < 0) { Serial.println("use: nome valor"); return; }
  String nome = cmd.substring(0, espaco);
  int valor = cmd.substring(espaco + 1).toInt();
  Serial.print(nome);
  Serial.print(" vale ");
  Serial.println(valor * 2);
}
```
```entrada
duracao=2s
500 serial="led 21\n"
1200 serial=oi
```
:::


:::erro-comum parseInt e o fim de linha
Depois de `parseInt()` o `\n` continua na fila: na próxima volta `available()` é 1 e outro `parseInt()` espera 1 s e
devolve **0**. Leia a linha inteira com `readStringUntil('\n')` e converta com `toInt()`, ou descarte o resto da linha.
:::

:::nota int no Uno
Somas e produtos passam de 32 767 rápido. No Uno, use `long` (até ±2 bilhões). O simulador tem `int` de 32 bits e não
reclama: confira os limites quando for gravar na placa.
:::
