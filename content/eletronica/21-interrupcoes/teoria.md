Uma **interrupção** faz o chip parar o que estiver fazendo, rodar uma função curta e voltar, quando um pino muda. No Uno,
os pinos **2** e **3** têm interrupção externa (as interrupções 0 e 1):

```arduino
attachInterrupt(digitalPinToInterrupt(2), funcao, FALLING);
```

O modo diz **quando** chamar: `RISING` (LOW → HIGH), `FALLING` (HIGH → LOW) ou `CHANGE` (as duas).

:::arduino
Aperte o botão várias vezes durante os 2 s: todos os toques são contados.
```arduino
volatile int contagem = 0;

void contar() {
  contagem++;
}

void setup() {
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
  attachInterrupt(digitalPinToInterrupt(2), contar, FALLING);
}

void loop() {
  delay(2000);            // o loop está "ocupado"...
  Serial.print("Toques: ");
  Serial.println(contagem);   // ...mas nenhum toque se perde
}
```
```componentes
botao D2
```
:::


## Regras da rotina de interrupção

- **Curta**: conte, marque uma variável, mude um pino. Nada de `delay` nem de `Serial.print` longo.
- As variáveis que ela muda são **`volatile`**: avisa o compilador que o valor muda "por fora" do código normal
  (senão ele pode guardar a variável num registrador e nunca reler).
- Uma variável de mais de 1 byte (um `int` no Uno) é lida em duas partes: se a interrupção acontecer no meio, a leitura
  sai misturada. Copie com as interrupções desligadas:

```arduino
noInterrupts();
unsigned int n = pulsos;
pulsos = 0;
interrupts();
```

:::nota No simulador
A rotina roda entre duas chamadas da API do Arduino (`digitalRead`, `delay`, `millis`…), no instante da borda. Um laço
sem nenhuma chamada da API (`while (x == 0) {}`) não deixa a interrupção entrar: use `volatile` e chame alguma função
dentro do laço, como no Arduino de verdade, onde o laço sem `volatile` também trava.
:::

:::quiz
Qual modo conta só quando um botão com pull-up é **apertado**?
- [ ] RISING
- [x] FALLING
- [ ] CHANGE
---
Com pull-up, apertar leva o pino de HIGH para LOW: uma borda de descida.
:::
