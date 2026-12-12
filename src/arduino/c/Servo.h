// Servo do Linha de Código: o ângulo vai direto para o simulador (sem gerar o pulso de 1–2 ms).
#pragma once
#include "Arduino.h"

class Servo {
  int pino = -1, angulo = 90;
 public:
  uint8_t attach(int p, int = 544, int = 2400) { pino = p; __servo(pino, angulo); return 1; }
  void detach() { pino = -1; }
  void write(int a) { angulo = constrain(a, 0, 180); if (pino >= 0) __servo(pino, angulo); }
  void writeMicroseconds(int us) { write(map(constrain(us, 544, 2400), 544, 2400, 0, 180)); }
  int read() { return angulo; }
  bool attached() { return pino >= 0; }
};
