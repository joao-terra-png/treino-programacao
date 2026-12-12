// O "main" que a IDE do Arduino esconde. tick() a cada volta: um loop sem delay também avança o relógio.
#include "Arduino.h"

SerialSimulado Serial;

int main() {
  setup();
  for (;;) {
    loop();
    __tick();
    __talvezCeder();
  }
}

// O simulador chama as rotinas de interrupção por aqui (o ponteiro é um índice da tabela de funções).
extern "C" __attribute__((export_name("chamarInterrupcao"))) void chamarInterrupcao(void (*f)(void)) { f(); }
