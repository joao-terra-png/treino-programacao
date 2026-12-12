// LiquidCrystal do Linha de Código: o texto vai direto para o LCD 16x2 do simulador (sem os pulsos do HD44780).
// Os pinos do construtor só servem para conferir a ligação na tela.
#pragma once
#include "Arduino.h"

class LiquidCrystal {
  void texto(const char *s, int n) { __lcdTexto(s, n); }
 public:
  LiquidCrystal(int rs, int en, int d4, int d5, int d6, int d7) { __lcd(0, rs, en); (void)d4; (void)d5; (void)d6; (void)d7; }
  void begin(int colunas, int linhas) { __lcd(1, colunas, linhas); }
  void clear() { __lcd(2, 0, 0); }
  void home() { __lcd(3, 0, 0); }
  void setCursor(int coluna, int linha) { __lcd(3, coluna, linha); }
  void cursor() { __lcd(4, 1, 0); }
  void noCursor() { __lcd(4, 0, 0); }
  void blink() { __lcd(5, 1, 0); }
  void noBlink() { __lcd(5, 0, 0); }
  void display() { __lcd(6, 1, 0); }
  void noDisplay() { __lcd(6, 0, 0); }
  size_t write(uint8_t c) { char x = (char)c; texto(&x, 1); return 1; }
  size_t print(const String &s) { texto(s.c_str(), (int)s.length()); return s.length(); }
  size_t print(const char *s) { texto(s, (int)strlen(s)); return strlen(s); }
  size_t print(char c) { texto(&c, 1); return 1; }
  size_t print(int v, int base = DEC) { return print(String(v, base)); }
  size_t print(unsigned int v, int base = DEC) { return print(String(v, base)); }
  size_t print(long v, int base = DEC) { return print(String(v, base)); }
  size_t print(unsigned long v, int base = DEC) { return print(String(v, base)); }
  size_t print(double v, int casas = 2) { return print(String(v, casas)); }
};
