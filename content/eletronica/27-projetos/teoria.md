Os projetos de robótica juntam as peças das lições anteriores. Antes de programar:

1. liste as **entradas** (sensores, botões, serial) e as **saídas** (LEDs, motores, LCD);
2. desenhe os **estados** (lição "Máquinas de estado");
3. troque `delay` por `millis` onde houver mais de uma coisa acontecendo.

## Jogo de reação

:::arduino
`random(min, max)` sorteia a espera, para não dar para adivinhar.
```arduino
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
  Serial.begin(9600);
  Serial.println("Aperte quando o LED acender!");
}

void loop() {
  delay(1500 + random(0, 2000));
  digitalWrite(8, HIGH);
  unsigned long inicio = millis();
  while (digitalRead(2) == HIGH) {}
  Serial.print("Reacao: ");
  Serial.print(millis() - inicio);
  Serial.println(" ms");
  digitalWrite(8, LOW);
  while (digitalRead(2) == LOW) {}
}
```
```componentes
botao D2
led D8 verde
```
:::


## Estação de medição com o plotter

O **plotter serial** desenha os números de cada linha. Com `nome:valor` separados por espaço, cada série ganha um nome:

:::arduino
Rode, abra a aba **Plotter** e mexa nos dois sensores.
```arduino
float t = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1024;
  int luz = analogRead(A1) * 100L / 1023;
  Serial.print("temp:");
  Serial.print(graus);
  Serial.print(" luz:");
  Serial.println(luz);
  delay(200);
}
```
```componentes
temperatura A0
ldr A1
```
:::


## Da simulação para a bancada

- Grave pela **IDE do Arduino** (o site não grava a placa). A página "Arduino" das Ferramentas tem o monitor serial
  da placa de verdade pelo USB (Chrome e Edge no computador).
- Confira os **tipos**: no Uno `int` tem 16 bits.
- O simulador não conta o tempo de cada instrução, só `delay`, `millis` e as chamadas da API: um cálculo pesado leva
  tempo de verdade na placa (16 MHz).
- Resistores nos LEDs, drivers nos motores e fonte separada para servos e motores, com os terras ligados.

:::quiz
Num robô que desvia de obstáculos e pisca um LED de status, por que evitar `delay(500)` no meio do loop?
- [ ] O compilador não deixa.
- [x] Durante a espera ele não mede a distância e pode bater.
- [ ] O LED queima.
---
O `delay` congela tudo; com `millis` o robô mede o sensor o tempo todo.
:::
