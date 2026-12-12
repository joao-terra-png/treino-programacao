// Arduino.h do Linha de Código: a API do Arduino Uno sobre um simulador (src/arduino/placa.ts).
// Cada função da placa é um import do WebAssembly (módulo "arduino"). Diferença importante para o Uno:
// aqui int tem 32 bits (no Uno, 16); long e unsigned long têm 32 bits nos dois.
#pragma once
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>
#include <math.h>
#include <ctype.h>

#define IMPORTA(nome) __attribute__((import_module("arduino"), import_name(#nome)))

#define HIGH 0x1
#define LOW 0x0
#define INPUT 0x0
#define OUTPUT 0x1
#define INPUT_PULLUP 0x2
#define LED_BUILTIN 13
#define A0 14
#define A1 15
#define A2 16
#define A3 17
#define A4 18
#define A5 19
#define CHANGE 1
#define FALLING 2
#define RISING 3
#define LSBFIRST 0
#define MSBFIRST 1
#define DEC 10
#define HEX 16
#define OCT 8
#define BIN 2
#define PI 3.1415926535897932384626433832795
#define HALF_PI 1.5707963267948966192313216916398
#define TWO_PI 6.283185307179586476925286766559
#define DEG_TO_RAD 0.017453292519943295769236907684886
#define RAD_TO_DEG 57.295779513082320876798154814105
#define F(texto) (texto)
#define PROGMEM
#define bitRead(valor, bit) (((valor) >> (bit)) & 0x01)
#define bitSet(valor, bit) ((valor) |= (1UL << (bit)))
#define bitClear(valor, bit) ((valor) &= ~(1UL << (bit)))
#define bitWrite(valor, bit, b) ((b) ? bitSet(valor, bit) : bitClear(valor, bit))
#define bit(b) (1UL << (b))
#define lowByte(w) ((uint8_t)((w) & 0xff))
#define highByte(w) ((uint8_t)((w) >> 8))
#define sq(x) ((x) * (x))
#define interrupts()
#define noInterrupts()

typedef uint8_t byte;
typedef bool boolean;
typedef unsigned int word;

extern "C" {
IMPORTA(pinMode) void __pinMode(int pino, int modo);
IMPORTA(digitalWrite) void __digitalWrite(int pino, int valor);
IMPORTA(digitalRead) int __digitalRead(int pino);
IMPORTA(analogWrite) void __analogWrite(int pino, int valor);
IMPORTA(analogRead) int __analogRead(int pino);
IMPORTA(delay) void __delay(unsigned long ms);
IMPORTA(delayMicroseconds) void __delayMicroseconds(unsigned long us);
IMPORTA(millis) unsigned long __millis(void);
IMPORTA(micros) unsigned long __micros(void);
IMPORTA(tone) void __tone(int pino, unsigned int freq, unsigned long duracao);
IMPORTA(noTone) void __noTone(int pino);
IMPORTA(pulseIn) unsigned long __pulseIn(int pino, int nivel, unsigned long limite);
IMPORTA(attachInterrupt) void __attachInterrupt(int interrupcao, void (*f)(void), int modo);
IMPORTA(detachInterrupt) void __detachInterrupt(int interrupcao);
IMPORTA(serialWrite) void __serialWrite(const char *s, int n);
IMPORTA(serialAvailable) int __serialAvailable(void);
IMPORTA(serialRead) int __serialRead(void);
IMPORTA(serialPeek) int __serialPeek(void);
IMPORTA(servo) void __servo(int pino, int angulo);
IMPORTA(lcd) void __lcd(int op, int a, int b);
IMPORTA(lcdTexto) void __lcdTexto(const char *s, int n);
IMPORTA(tick) void __tick(void);
// Modo ao vivo: o simulador pede para ceder a vez quando o tempo simulado passou do tempo real.
IMPORTA(deveCeder) int __deveCeder(void);
IMPORTA(ceder) void __ceder(void);
}

inline void __talvezCeder() { if (__deveCeder()) __ceder(); }

inline void pinMode(int pino, int modo) { __pinMode(pino, modo); }
inline void digitalWrite(int pino, int valor) { __digitalWrite(pino, valor); __talvezCeder(); }
inline int digitalRead(int pino) { int v = __digitalRead(pino); __talvezCeder(); return v; }
inline void analogWrite(int pino, int valor) { __analogWrite(pino, valor); __talvezCeder(); }
inline int analogRead(int pino) { int v = __analogRead(pino); __talvezCeder(); return v; }
inline void delay(unsigned long ms) { __delay(ms); __talvezCeder(); }
inline void delayMicroseconds(unsigned int us) { __delayMicroseconds(us); __talvezCeder(); }
inline unsigned long millis() { unsigned long t = __millis(); __talvezCeder(); return t; }
inline unsigned long micros() { unsigned long t = __micros(); __talvezCeder(); return t; }
inline void tone(int pino, unsigned int freq, unsigned long duracao = 0) { __tone(pino, freq, duracao); }
inline void noTone(int pino) { __noTone(pino); }
inline unsigned long pulseIn(int pino, int nivel, unsigned long limite = 1000000UL) { unsigned long d = __pulseIn(pino, nivel, limite); __talvezCeder(); return d; }
inline int digitalPinToInterrupt(int pino) { return pino == 2 ? 0 : pino == 3 ? 1 : -1; }
inline void attachInterrupt(int interrupcao, void (*f)(void), int modo) { __attachInterrupt(interrupcao, f, modo); }
inline void detachInterrupt(int interrupcao) { __detachInterrupt(interrupcao); }

inline long map(long x, long deMin, long deMax, long paraMin, long paraMax) {
  return (x - deMin) * (paraMax - paraMin) / (deMax - deMin) + paraMin;
}
template <class T, class L, class H> inline T constrain(T x, L baixo, H alto) { return x < baixo ? (T)baixo : x > alto ? (T)alto : x; }
template <class A, class B> inline auto min(A a, B b) -> decltype(a + b) { return a < b ? a : b; }
template <class A, class B> inline auto max(A a, B b) -> decltype(a + b) { return a > b ? a : b; }
inline long random(long limite) { return limite <= 0 ? 0 : rand() % limite; }
inline long random(long minimo, long limite) { return minimo >= limite ? minimo : minimo + rand() % (limite - minimo); }
inline void randomSeed(unsigned long semente) { srand((unsigned)semente); }

// ---------------------------------------------------------------- String (o essencial da classe do Arduino)
// Sem <string> da biblioteca padrão: ela deixa cada compilação uns 3 s mais lenta.
class String {
  char *d = nullptr;
  unsigned int n = 0, cap = 0;
  void reservar(unsigned int m) { if (m + 1 > cap) { cap = (m + 1) * 2; d = (char *)realloc(d, cap); } }
  void copiar(const char *c, unsigned int m) { reservar(m); if (m) memcpy(d, c, m); n = m; d[n] = 0; }
  void anexar(const char *c, unsigned int m) { reservar(n + m); if (m) memcpy(d + n, c, m); n += m; d[n] = 0; }
  static void num(char *b, unsigned long u, int base, bool neg) {
    char t[34]; int k = 0;
    do { t[k++] = "0123456789ABCDEF"[u % base]; u /= base; } while (u);
    int i = 0; if (neg) b[i++] = '-';
    while (k) b[i++] = t[--k];
    b[i] = 0;
  }
 public:
  String() { copiar("", 0); }
  String(const char *c) { if (!c) c = ""; copiar(c, (unsigned int)strlen(c)); }
  String(const String &o) { copiar(o.c_str(), o.n); }
  String(String &&o) : d(o.d), n(o.n), cap(o.cap) { o.d = nullptr; o.n = o.cap = 0; }
  String &operator=(const String &o) { if (this != &o) copiar(o.c_str(), o.n); return *this; }
  String &operator=(String &&o) { if (this != &o) { free(d); d = o.d; n = o.n; cap = o.cap; o.d = nullptr; o.n = o.cap = 0; } return *this; }
  ~String() { free(d); }
  String(char c) { copiar(&c, 1); }
  String(long v, int base = 10) { char b[36]; num(b, v < 0 && base == 10 ? 0UL - (unsigned long)v : (unsigned long)v, base, v < 0 && base == 10); copiar(b, (unsigned int)strlen(b)); }
  String(int v, int base = 10) : String((long)v, base) {}
  String(unsigned long v, int base = 10) { char b[36]; num(b, v, base, false); copiar(b, (unsigned int)strlen(b)); }
  String(unsigned int v, int base = 10) : String((unsigned long)v, base) {}
  String(unsigned char v, int base = 10) : String((unsigned long)v, base) {}
  String(double v, int casas = 2) { char b[48]; snprintf(b, sizeof b, "%.*f", casas, v); copiar(b, (unsigned int)strlen(b)); }
  String(float v, int casas = 2) : String((double)v, casas) {}
  unsigned int length() const { return n; }
  const char *c_str() const { return d ? d : ""; }
  char charAt(unsigned int i) const { return i < n ? d[i] : 0; }
  char operator[](unsigned int i) const { return charAt(i); }
  void setCharAt(unsigned int i, char c) { if (i < n) d[i] = c; }
  int indexOf(char c, unsigned int de = 0) const { for (unsigned int i = de; i < n; i++) if (d[i] == c) return (int)i; return -1; }
  int indexOf(const String &t, unsigned int de = 0) const { if (de > n) return -1; const char *p = strstr(c_str() + de, t.c_str()); return p ? (int)(p - c_str()) : -1; }
  int lastIndexOf(char c) const { for (unsigned int i = n; i > 0; i--) if (d[i - 1] == c) return (int)(i - 1); return -1; }
  String substring(unsigned int de) const { return substring(de, n); }
  String substring(unsigned int de, unsigned int ate) const { if (ate > n) ate = n; String r; if (de < ate) r.copiar(d + de, ate - de); return r; }
  long toInt() const { return atol(c_str()); }
  float toFloat() const { return (float)atof(c_str()); }
  double toDouble() const { return atof(c_str()); }
  void toUpperCase() { for (unsigned int i = 0; i < n; i++) d[i] = (char)toupper((unsigned char)d[i]); }
  void toLowerCase() { for (unsigned int i = 0; i < n; i++) d[i] = (char)tolower((unsigned char)d[i]); }
  void trim() {
    unsigned int a = 0, b = n;
    while (a < n && isspace((unsigned char)d[a])) a++;
    while (b > a && isspace((unsigned char)d[b - 1])) b--;
    String r = substring(a, b); *this = r;
  }
  bool startsWith(const String &t) const { return t.n <= n && strncmp(c_str(), t.c_str(), t.n) == 0; }
  bool endsWith(const String &t) const { return t.n <= n && strcmp(c_str() + n - t.n, t.c_str()) == 0; }
  bool equals(const String &t) const { return strcmp(c_str(), t.c_str()) == 0; }
  bool equalsIgnoreCase(const String &t) const { return strcasecmp(c_str(), t.c_str()) == 0; }
  int compareTo(const String &t) const { return strcmp(c_str(), t.c_str()); }
  void replace(const String &de, const String &para) {
    if (!de.n) return;
    String r; int i = 0, j;
    while ((j = indexOf(de, (unsigned int)i)) >= 0) { r.anexar(d + i, (unsigned int)(j - i)); r.anexar(para.c_str(), para.n); i = j + (int)de.n; }
    r.anexar(c_str() + i, n - (unsigned int)i); *this = r;
  }
  void remove(unsigned int de, unsigned int quantos = (unsigned int)-1) {
    if (de >= n) return;
    if (quantos > n - de) quantos = n - de;
    memmove(d + de, d + de + quantos, n - de - quantos + 1); n -= quantos;
  }
  bool concat(const String &t) { anexar(t.c_str(), t.n); return true; }
  String &operator+=(const String &t) { anexar(t.c_str(), t.n); return *this; }
  String &operator+=(const char *t) { anexar(t, (unsigned int)strlen(t)); return *this; }
  String &operator+=(char c) { anexar(&c, 1); return *this; }
  // Números: sem isto, s += 23.5 escolheria o operador de char (conversão embutida ganha da String).
  String &operator+=(int v) { return *this += String(v); }
  String &operator+=(unsigned int v) { return *this += String(v); }
  String &operator+=(long v) { return *this += String(v); }
  String &operator+=(unsigned long v) { return *this += String(v); }
  String &operator+=(double v) { return *this += String(v); }
  String &operator+=(float v) { return *this += String(v); }
  bool concat(int v) { return concat(String(v)); }
  bool concat(long v) { return concat(String(v)); }
  bool concat(double v) { return concat(String(v)); }
  bool operator==(const String &t) const { return equals(t); }
  bool operator==(const char *t) const { return strcmp(c_str(), t) == 0; }
  bool operator!=(const String &t) const { return !equals(t); }
  bool operator<(const String &t) const { return compareTo(t) < 0; }
  bool operator>(const String &t) const { return compareTo(t) > 0; }
  friend String operator+(const String &a, const String &b) { String r(a); r += b; return r; }
};

// ---------------------------------------------------------------- Serial
class SerialSimulado {
  unsigned long limite = 1000;
  void escreve(const char *s, int n) { __serialWrite(s, n); }
  void escreve(const char *s) { escreve(s, (int)strlen(s)); }
  int lerComEspera() {
    unsigned long t0 = millis();
    while (millis() - t0 < limite) { int c = __serialRead(); if (c >= 0) return c; }
    return -1;
  }
  int espiarComEspera() {
    unsigned long t0 = millis();
    while (millis() - t0 < limite) { int c = __serialPeek(); if (c >= 0) return c; }
    return -1;
  }
 public:
  void begin(unsigned long) {}
  void end() {}
  void setTimeout(unsigned long ms) { limite = ms; }
  int available() { int n = __serialAvailable(); __talvezCeder(); return n; }
  int read() { return __serialRead(); }
  int peek() { return __serialPeek(); }
  void flush() {}
  size_t write(uint8_t c) { char x = (char)c; escreve(&x, 1); return 1; }
  size_t write(const char *s) { escreve(s); return strlen(s); }
  size_t print(const String &s) { escreve(s.c_str(), (int)s.length()); return s.length(); }
  size_t print(const char *s) { escreve(s); return strlen(s); }
  size_t print(char c) { escreve(&c, 1); return 1; }
  size_t print(int v, int base = DEC) { return print(String(v, base)); }
  size_t print(unsigned int v, int base = DEC) { return print(String(v, base)); }
  size_t print(long v, int base = DEC) { return print(String(v, base)); }
  size_t print(unsigned long v, int base = DEC) { return print(String(v, base)); }
  size_t print(unsigned char v, int base = DEC) { return print(String((int)v, base)); }
  size_t print(double v, int casas = 2) { return print(String(v, casas)); }
  size_t print(bool v) { return print((int)v); }
  size_t println() { escreve("\r\n"); return 2; }
  template <class T> size_t println(T v) { size_t n = print(v); return n + println(); }
  template <class T> size_t println(T v, int formato) { size_t n = print(v, formato); return n + println(); }
  long parseInt() {
    int c; do { c = espiarComEspera(); if (c < 0) return 0; if (c == '-' || isdigit(c)) break; __serialRead(); } while (true);
    bool neg = false; long v = 0;
    if (c == '-') { neg = true; __serialRead(); }
    while ((c = espiarComEspera()) >= 0 && isdigit(c)) { v = v * 10 + (c - '0'); __serialRead(); }
    return neg ? -v : v;
  }
  float parseFloat() {
    String t; int c;
    do { c = espiarComEspera(); if (c < 0) return 0; if (c == '-' || c == '.' || isdigit(c)) break; __serialRead(); } while (true);
    while ((c = espiarComEspera()) >= 0 && (isdigit(c) || c == '.' || (c == '-' && t.length() == 0))) { t += (char)c; __serialRead(); }
    return t.toFloat();
  }
  String readString() { String t; int c; while ((c = lerComEspera()) >= 0) t += (char)c; return t; }
  String readStringUntil(char fim) { String t; int c; while ((c = lerComEspera()) >= 0 && c != fim) t += (char)c; return t; }
  explicit operator bool() { return true; }
};
extern SerialSimulado Serial;

void setup();
void loop();
