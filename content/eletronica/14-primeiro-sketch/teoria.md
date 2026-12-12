O **Arduino Uno** é uma placa com um microcontrolador (o ATmega328P): um computador pequeno, com 32 KB de memória para
o programa e 2 KB de RAM, que lê e escreve nos **pinos**. O programa, chamado **sketch**, é escrito em **C++** com uma
biblioteca que esconde os registradores do chip atrás de funções simples.

Aqui o sketch é compilado de verdade (o mesmo compilador de C++ das outras trilhas) e roda numa **placa simulada**: os
LEDs acendem, os botões podem ser apertados e o monitor serial mostra o que o programa escreve.

## setup e loop

Todo sketch tem duas funções, e **não tem `main`**: quem chama as duas é a biblioteca do Arduino.

- `setup()` roda **uma vez**, quando a placa liga (ou é reiniciada): configura os pinos e a serial;
- `loop()` roda **de novo e de novo**, para sempre, enquanto a placa estiver ligada.

```arduino
void setup() {
  pinMode(13, OUTPUT);     // o pino 13 vira saída
}

void loop() {
  digitalWrite(13, HIGH);  // 5 V no pino: o LED acende
  delay(500);              // espera 500 ms sem fazer nada
  digitalWrite(13, LOW);   // 0 V: apaga
  delay(500);
}
```

- `pinMode(pino, OUTPUT)` diz que o pino vai **mandar** tensão (o padrão é entrada);
- `digitalWrite(pino, HIGH)` põe **5 V** no pino; `LOW` põe **0 V**;
- `delay(ms)` **para** o programa pelo tempo pedido.

O Uno tem um LED ligado ao pino 13 na própria placa (a constante `LED_BUILTIN` vale 13). Rode e veja os dois piscarem
juntos: o da placa e o LED ligado ao pino 13.

:::arduino
Mude os tempos (por exemplo 100 e 900) e rode de novo. **Velocidade** acelera ou desacelera o relógio da placa.
```arduino
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);
}
```
```componentes
led D13 vermelho
```
:::


:::nota O LED de verdade precisa de resistor
Na placa simulada o LED vai direto no pino; na bancada, ponha um resistor em série (220 Ω a 1 kΩ), como na lição
"Resistor para o LED". O pino do Uno aguenta uns 20 mA (40 mA é o máximo absoluto).
:::

## A serial

O Arduino conversa com o computador pela **serial** (o mesmo cabo USB). `Serial.begin(9600)` liga a porta a 9600
bauds; `Serial.print` escreve sem pular linha e `Serial.println` pula. A janela que mostra isso é o **monitor serial**.

:::executar
O bloco abaixo roda 3,5 s simulados e mostra o que saiu na serial. `millis()` é o tempo, em ms, desde que a placa ligou.
```arduino
void setup() {
  Serial.begin(9600);
  Serial.println("Ligou!");
}

void loop() {
  Serial.print("millis = ");
  Serial.println(millis());
  delay(1000);
}
```
```entrada
duracao=3500
```
:::


## C++ do Arduino × C++ das outras trilhas

- Não há `main`, nem `cin`/`cout`, nem `printf` para a tela: a "tela" é a serial.
- Variáveis **globais** guardam valores entre uma volta do `loop` e a próxima (as locais nascem de novo a cada volta).
- No **Uno**, `int` tem **16 bits** (−32 768 a 32 767) e `long` tem 32. O simulador compila para outro processador, onde
  `int` tem 32 bits: `int x = 40000;` funciona aqui e **estoura** no Uno. Use `long` para números grandes (tempo em ms,
  somas) e `unsigned long` para o que vem de `millis()`.
- Como na IDE do Arduino, você pode chamar uma função escrita **mais abaixo** no arquivo: o simulador acrescenta as
  declarações sozinho.

:::quiz
O que acontece com uma variável declarada **dentro** do `loop()`?
- [ ] Guarda o valor da volta anterior.
- [x] É criada de novo a cada volta, com o valor inicial.
- [ ] Só existe no `setup`.
---
Variáveis locais vivem só durante a chamada da função. Para lembrar algo entre as voltas, declare a variável **fora**
das funções (global) ou como `static`.
:::

:::erro-comum Esquecer o pinMode
Sem `pinMode(pino, OUTPUT)` o pino continua **entrada** e o `digitalWrite(pino, HIGH)` só liga o resistor de pull-up
interno: o LED acende fraquinho (ou nem acende). No simulador, um pino de entrada não acende o LED.
:::

## Como os exercícios são corrigidos

Seu sketch e a solução rodam com o **tempo simulado** (5 s de placa levam milissegundos) e a correção compara o que
acontece nos pinos, na serial, no LCD e nos servos, com **2% de folga** no tempo. Os **cenários** dizem o que acontece
nas entradas: `1000 D2=0` aperta o botão do pino 2 em 1 s, `A0=700` põe o potenciômetro em 700, `serial=42` manda
"42" pela serial. "Rodar na placa" abre a placa ao vivo para você experimentar.
