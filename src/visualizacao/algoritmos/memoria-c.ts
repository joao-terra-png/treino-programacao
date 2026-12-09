// Visualizações da memória de programas em C (pilha, heap, dados e ponteiros). Cada gerador descreve,
// passo a passo, o que o programa ao lado faz; a máquina de memória (../memoria.ts) calcula endereços e setas.
import { criarMemoria, type Memoria } from '../memoria.ts';
import type { Desenho, Destaque, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Memória em C';

/** Atalho para montar os passos: foto da memória + linha + explicação + saída acumulada. */
function cena(m: Memoria) {
  let saida = '';
  return {
    passo(linha: string, explicacao: string, destaques: Record<string, Destaque> = {}, extras: Desenho[] = []): Passo {
      const p: Passo = { desenhos: [m.foto(destaques), ...extras], linha, explicacao };
      if (saida) p.saida = saida;
      return p;
    },
    escreve(t: string) { saida += t; },
  };
}

/** Endereço `bytes` depois do de `ref` (ponteiro que passou do fim do vetor). */
const depois = (m: Memoria, ref: string, bytes: number) => '0x' + (parseInt(m.endereco(ref), 16) + bytes).toString(16);

// ---------------------------------------------------------------- variáveis

export const memVariaveis: Visualizacao = {
  id: 'mem-variaveis',
  grupo: GRUPO,
  titulo: 'Variáveis na memória',
  resumo: 'Cada variável é uma caixa com tipo, valor e endereço; & dá o endereço e sizeof, o tamanho.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `#include <stdio.h>

int main(void) {                                    ⟦main⟧
    int idade = 19;                                 ⟦idade⟧
    double altura = 1.75;                           ⟦altura⟧
    char inicial = 'J';                             ⟦inicial⟧
    int dias;                                       ⟦dias⟧
    idade = idade + 1;                              ⟦soma⟧
    dias = idade * 365;                             ⟦diasv⟧
    printf("%d %.2f %c\\n", idade, altura, inicial); ⟦print⟧
    printf("%p\\n", (void *)&idade);                 ⟦end⟧
    printf("%zu %zu\\n", sizeof(idade), sizeof(altura)); ⟦sizeof⟧
    return 0;                                       ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'O programa começa em main. Cada função ganha um quadro na pilha, onde ficam as suas variáveis locais.');
    m.variavel('idade', 'int', '19');
    yield c.passo('idade', 'int idade = 19: o compilador reserva 4 bytes na pilha e guarda 19. O número cinza é o endereço da caixa.', { idade: 'atual' });
    m.variavel('altura', 'double', '1.75');
    yield c.passo('altura', 'double ocupa 8 bytes e guarda números com casas decimais.', { altura: 'atual' });
    m.variavel('inicial', 'char', "'J'");
    yield c.passo('inicial', "char ocupa 1 byte: guarda o código do caractere 'J' (74 na tabela ASCII).", { inicial: 'atual' });
    m.variavel('dias', 'int', '?');
    yield c.passo('dias', 'dias foi declarada sem valor: a caixa tem "lixo" (o que já estava na memória). Em C, variável local não começa com 0!', { dias: 'comparando' });
    m.mudar('idade', '20');
    yield c.passo('soma', 'idade = idade + 1: lê 19 da caixa, soma 1 e guarda 20 na mesma caixa.', { idade: 'trocando' });
    m.mudar('dias', '7300');
    yield c.passo('diasv', 'Agora dias tem um valor de verdade: 20 * 365 = 7300.', { dias: 'trocando' });
    c.escreve('20 1.75 J\n');
    yield c.passo('print', 'printf troca cada %… por um valor: %d (inteiro), %.2f (real com 2 casas), %c (caractere).');
    c.escreve(`${m.endereco('idade')}\n`);
    yield c.passo('end', `&idade é o endereço da variável (${m.endereco('idade')}); %p mostra endereços. Num PC de verdade o número seria outro e mudaria a cada execução.`, { idade: 'atual' });
    c.escreve('4 8\n');
    yield c.passo('sizeof', 'sizeof dá o tamanho em bytes: 4 para int e 8 para double (nesta máquina).');
    m.sair();
    yield c.passo('fim', 'return 0 encerra main: o quadro sai da pilha e as variáveis deixam de existir.');
  },
};

// ---------------------------------------------------------------- laço

export const memLaco: Visualizacao = {
  id: 'mem-laco',
  grupo: GRUPO,
  titulo: 'Laço e condição na memória',
  resumo: 'As mesmas caixas são reaproveitadas a cada volta; a variável do for só existe dentro do laço.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'n', padrao: 4, min: 1, max: 8 }] },
  codigos: {
    c: `int main(void) {                    ⟦main⟧
    int n = 4;                      ⟦n⟧
    int soma = 0;                   ⟦soma⟧
    for (int i = 1; i <= n; i++) {  ⟦for⟧
        if (i % 2 == 0)             ⟦if⟧
            soma += i;              ⟦acum⟧
    }                               ⟦fimfor⟧
    printf("%d\\n", soma);           ⟦print⟧
    return 0;                       ⟦fim⟧
}`,
  },
  *passos({ numeros = [4] }) {
    const n = numeros[0] ?? 4;
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main, com um quadro vazio na pilha.');
    m.variavel('n', 'int', String(n));
    yield c.passo('n', `n guarda ${n}${n !== 4 ? ' (o código mostra 4, mas você escolheu outro valor)' : ''}.`, { n: 'atual' });
    m.variavel('soma', 'int', '0');
    yield c.passo('soma', 'soma começa em 0: é um acumulador.', { soma: 'atual' });
    let soma = 0;
    m.variavel('i', 'int', '1');
    yield c.passo('for', 'O for cria i = 1. Essa variável só existe dentro do laço.', { i: 'atual' });
    for (let i = 1; ; i++) {
      if (i > n) {
        yield c.passo('for', `i = ${i} e ${i} <= ${n} é falso: o laço termina.`, { i: 'comparando', n: 'comparando' });
        break;
      }
      yield c.passo('for', `${i} <= ${n}? Sim: entra no corpo do laço.`, { i: 'comparando', n: 'comparando' });
      const par = i % 2 === 0;
      yield c.passo('if', `${i} % 2 = ${i % 2}: ${par ? 'i é par' : 'i é ímpar, pula a soma'}.`, { i: 'comparando' });
      if (par) {
        soma += i;
        m.mudar('soma', String(soma));
        yield c.passo('acum', `soma += i: soma passa a valer ${soma}.`, { soma: 'trocando' });
      }
      m.mudar('i', String(i + 1));
      yield c.passo('for', `i++: i passa a valer ${i + 1}. A mesma caixa é reaproveitada a cada volta.`, { i: 'trocando' });
    }
    m.remover('i');
    yield c.passo('fimfor', 'Depois da chave do for, i deixa de existir (fim do escopo). Usar i aqui seria erro de compilação.');
    c.escreve(`${soma}\n`);
    yield c.passo('print', `Mostra a soma dos pares de 1 a ${n}: ${soma}.`, { soma: 'ok' });
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- troca

export const memTroca: Visualizacao = {
  id: 'mem-troca',
  grupo: GRUPO,
  titulo: 'Passagem por valor × por referência',
  resumo: 'Por valor a função mexe numa cópia; com ponteiros ela mexe nas variáveis de quem chamou.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `void troca_valor(int a, int b) {  ⟦tv⟧
    int aux = a;                  ⟦tv_aux⟧
    a = b;                        ⟦tv_a⟧
    b = aux;                      ⟦tv_b⟧
}                                 ⟦tv_fim⟧

void troca(int *a, int *b) {      ⟦tr⟧
    int aux = *a;                 ⟦tr_aux⟧
    *a = *b;                      ⟦tr_a⟧
    *b = aux;                     ⟦tr_b⟧
}                                 ⟦tr_fim⟧

int main(void) {                  ⟦main⟧
    int x = 3, y = 7;             ⟦xy⟧
    troca_valor(x, y);            ⟦chama_tv⟧
    printf("%d %d\\n", x, y);      ⟦print1⟧
    troca(&x, &y);                ⟦chama_tr⟧
    printf("%d %d\\n", x, y);      ⟦print2⟧
    return 0;                     ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.variavel('x', 'int', '3');
    m.variavel('y', 'int', '7');
    yield c.passo('xy', 'x = 3 e y = 7 no quadro de main.', { x: 'atual', y: 'atual' });
    m.quadro('troca_valor');
    m.variavel('a', 'int', '3');
    m.variavel('b', 'int', '7');
    yield c.passo('tv', 'troca_valor(x, y) ganha um quadro novo. a e b são CÓPIAS dos valores de x e y: caixas diferentes.', { a: 'atual', b: 'atual' });
    m.variavel('aux', 'int', '3');
    yield c.passo('tv_aux', 'aux = a (3).', { aux: 'atual' });
    m.mudar('a', '7');
    yield c.passo('tv_a', 'a = b: a cópia a vira 7. x, lá em main, continua 3.', { a: 'trocando', 'main:x': 'comparando' });
    m.mudar('b', '3');
    yield c.passo('tv_b', 'b = aux: a e b foram trocados… mas só dentro de troca_valor.', { b: 'trocando' });
    m.sair();
    yield c.passo('tv_fim', 'A função termina e o quadro dela some, com a, b e aux. x e y não mudaram.', { x: 'comparando', y: 'comparando' });
    c.escreve('3 7\n');
    yield c.passo('print1', 'Mostra 3 7: a troca "por valor" não teve efeito em main.');
    m.quadro('troca');
    m.variavel('a', 'int *');
    m.variavel('b', 'int *');
    m.apontar('a', 'main:x');
    m.apontar('b', 'main:y');
    yield c.passo('tr', 'troca(&x, &y) recebe os ENDEREÇOS de x e y. a e b são ponteiros: guardam endereços (as setas).', { a: 'atual', b: 'atual' });
    m.variavel('aux', 'int', '3');
    yield c.passo('tr_aux', 'aux = *a: *a lê a caixa para onde a aponta (x, que vale 3).', { aux: 'atual', 'main:x': 'comparando' });
    m.mudar('main:x', '7');
    yield c.passo('tr_a', '*a = *b: escreve em x (pela seta) o valor de y. Agora x é 7 de verdade.', { 'main:x': 'trocando' });
    m.mudar('main:y', '3');
    yield c.passo('tr_b', '*b = aux: y recebe 3.', { 'main:y': 'trocando' });
    m.sair();
    yield c.passo('tr_fim', 'O quadro de troca some, mas a mudança ficou em x e y.', { x: 'ok', y: 'ok' });
    c.escreve('7 3\n');
    yield c.passo('print2', 'Mostra 7 3: com ponteiros a função alterou as variáveis de main.');
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- vetor passado para função

export const memVetorFuncao: Visualizacao = {
  id: 'mem-vetor-funcao',
  grupo: GRUPO,
  titulo: 'Vetor passado para uma função',
  resumo: 'O vetor não é copiado: a função recebe o endereço da primeira posição.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `int soma(int v[], int n) {         ⟦f⟧
    int s = 0;                     ⟦s⟧
    for (int i = 0; i < n; i++)    ⟦for⟧
        s += v[i];                 ⟦acum⟧
    return s;                      ⟦ret⟧
}

int main(void) {                   ⟦main⟧
    int notas[4] = {7, 9, 6, 8};   ⟦notas⟧
    notas[2] = 10;                 ⟦muda⟧
    int total = soma(notas, 4);    ⟦chama⟧
    printf("%d\\n", total);         ⟦print⟧
    return 0;                      ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.vetor('notas', 'int', ['7', '9', '6', '8']);
    yield c.passo('notas', 'int notas[4]: 4 caixas de int lado a lado (os endereços crescem de 4 em 4). Índices de 0 a 3.', { notas: 'atual' });
    m.mudar('notas[2]', '10');
    yield c.passo('muda', 'notas[2] = 10: a terceira caixa (índice 2).', { 'notas[2]': 'trocando' });
    m.variavel('total', 'int', '?');
    m.quadro('soma');
    m.variavel('v', 'int *');
    m.apontar('v', 'main:notas[0]');
    m.variavel('n', 'int', '4');
    yield c.passo('f', 'Na chamada, int v[] é na verdade um ponteiro: v guarda o endereço de notas[0]. Nada foi copiado.', { v: 'atual', n: 'atual' });
    m.variavel('s', 'int', '0');
    yield c.passo('s', 's = 0.', { s: 'atual' });
    m.variavel('i', 'int', '0');
    let s = 0;
    const notas = [7, 9, 10, 8];
    for (let i = 0; i < 4; i++) {
      m.mudar('i', String(i));
      yield c.passo('for', `i = ${i}; ${i} < 4: continua.`, { i: 'comparando' });
      s += notas[i]!;
      m.mudar('s', String(s));
      yield c.passo('acum', `v[${i}] lê a caixa ${i} do vetor de main (pela seta, deslocando ${i} × 4 bytes): ${notas[i]}. s = ${s}.`, { [`main:notas[${i}]`]: 'comparando', s: 'trocando' });
    }
    m.mudar('i', '4');
    yield c.passo('for', 'i = 4; 4 < 4 é falso: sai do laço.', { i: 'comparando' });
    m.sair();
    m.mudar('total', String(s));
    yield c.passo('ret', `soma devolve ${s}; o quadro dela some e o valor vai para total.`, { total: 'trocando' });
    c.escreve(`${s}\n`);
    yield c.passo('print', `Mostra ${s}.`, { total: 'ok' });
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- aritmética de ponteiros

export const memPonteiros: Visualizacao = {
  id: 'mem-ponteiros',
  grupo: GRUPO,
  titulo: 'Ponteiros e aritmética de ponteiros',
  resumo: 'p++ anda um elemento (4 bytes num int); *(p + k) é o mesmo que p[k].',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `int main(void) {                       ⟦main⟧
    int v[5] = {10, 20, 30, 40, 50};   ⟦v⟧
    int *p = v;                        ⟦p⟧
    printf("%d\\n", *p);                ⟦print1⟧
    p++;                               ⟦pp⟧
    *p = 25;                           ⟦muda⟧
    *(p + 2) = 45;                     ⟦mais2⟧
    int soma = 0;                      ⟦soma⟧
    for (p = v; p < v + 5; p++)        ⟦for⟧
        soma += *p;                    ⟦acum⟧
    printf("%d\\n", soma);              ⟦print2⟧
    return 0;                          ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    const v = [10, 20, 30, 40, 50];
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.vetor('v', 'int', v.map(String));
    yield c.passo('v', `v ocupa 5 × 4 = 20 bytes seguidos, a partir de ${m.endereco('v')}.`, { v: 'atual' });
    m.variavel('p', 'int *');
    m.apontar('p', 'v[0]');
    yield c.passo('p', `int *p = v: o nome do vetor vale o endereço da primeira posição. p guarda ${m.valor('p')} (a seta).`, { p: 'atual' });
    c.escreve('10\n');
    yield c.passo('print1', '*p é "o valor para onde p aponta": 10.', { 'v[0]': 'comparando' });
    m.apontar('p', 'v[1]');
    yield c.passo('pp', `p++ não soma 1 ao endereço: soma o tamanho de um int (4). p agora é ${m.valor('p')}, a posição 1.`, { p: 'trocando' });
    m.mudar('v[1]', '25'); v[1] = 25;
    yield c.passo('muda', '*p = 25 escreve na caixa apontada: v[1] vira 25.', { 'v[1]': 'trocando' });
    m.mudar('v[3]', '45'); v[3] = 45;
    yield c.passo('mais2', '*(p + 2): duas posições depois de p, ou seja, v[3]. É o mesmo que p[2].', { 'v[3]': 'trocando' });
    m.variavel('soma', 'int', '0');
    yield c.passo('soma', 'soma = 0.', { soma: 'atual' });
    let soma = 0;
    for (let k = 0; k < 5; k++) {
      m.apontar('p', `v[${k}]`);
      yield c.passo('for', k === 0 ? 'p = v volta p para o começo. p < v + 5: ainda está dentro do vetor.' : `p++ anda para v[${k}]; ainda é menor que v + 5.`, { p: 'comparando' });
      soma += v[k]!;
      m.mudar('soma', String(soma));
      yield c.passo('acum', `soma += *p: soma ${v[k]} (soma = ${soma}).`, { [`v[${k}]`]: 'comparando', soma: 'trocando' });
    }
    m.mudar('p', depois(m, 'v[4]', 4));
    yield c.passo('for', `p++ leva p para ${m.valor('p')}, uma posição DEPOIS do fim (v + 5). Pode comparar, mas não pode ler *p ali. p < v + 5 é falso: fim do laço.`, { p: 'comparando' });
    c.escreve(`${soma}\n`);
    yield c.passo('print2', `Mostra ${soma}.`, { soma: 'ok' });
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- strings

export const memString: Visualizacao = {
  id: 'mem-string',
  grupo: GRUPO,
  titulo: 'Strings em C',
  resumo: "Uma string é um vetor de char terminado por '\\0'; textos entre aspas ficam numa área só de leitura.",
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `int tamanho(const char *s) {          ⟦f⟧
    int n = 0;                        ⟦n⟧
    while (s[n] != '\\0')              ⟦while⟧
        n++;                          ⟦inc⟧
    return n;                         ⟦ret⟧
}

int main(void) {                      ⟦main⟧
    char nome[8] = "Ana";             ⟦nome⟧
    const char *msg = "oi";           ⟦msg⟧
    nome[0] = 'E';                    ⟦muda⟧
    int t = tamanho(nome);            ⟦chama⟧
    printf("%s %s %d\\n", nome, msg, t);  ⟦print⟧
    return 0;                         ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.vetor('nome', 'char', ["'A'", "'n'", "'a'", '\\0', '\\0', '\\0', '\\0', '\\0']);
    yield c.passo('nome', "char nome[8] = \"Ana\": 8 caixas de 1 byte. As letras vão nas primeiras e depois vem '\\0', o marcador de fim. O resto do vetor também é zerado.", { nome: 'atual' });
    const lit = m.literal('oi');
    m.variavel('msg', 'const char *');
    m.apontar('msg', `${lit}[0]`);
    yield c.passo('msg', 'const char *msg = "oi": o texto fica na área de dados (só leitura) e msg guarda o endereço dele. Escrever msg[0] = … travaria o programa.', { msg: 'atual' });
    m.mudar('nome[0]', "'E'");
    yield c.passo('muda', "nome[0] = 'E': nome é um vetor nosso, pode mudar. Agora é \"Ena\".", { 'nome[0]': 'trocando' });
    m.variavel('t', 'int', '?');
    m.quadro('tamanho');
    m.variavel('s', 'const char *');
    m.apontar('s', 'main:nome[0]');
    yield c.passo('f', 'tamanho(nome) recebe o endereço de nome[0].', { s: 'atual' });
    m.variavel('n', 'int', '0');
    yield c.passo('n', 'n = 0.', { n: 'atual' });
    const letras = ['E', 'n', 'a'];
    for (let k = 0; k <= 3; k++) {
      const fim = k === 3;
      yield c.passo('while', fim ? "s[3] é '\\0': o laço para." : `s[${k}] é '${letras[k]}', diferente de '\\0': continua.`, { [`main:nome[${k}]`]: 'comparando', n: 'atual' });
      if (fim) break;
      m.mudar('n', String(k + 1));
      yield c.passo('inc', `n = ${k + 1}.`, { n: 'trocando' });
    }
    m.sair();
    m.mudar('t', '3');
    yield c.passo('ret', "tamanho devolve 3: conta as letras até o '\\0' (é o que strlen faz). O tamanho do vetor (8) não importa.", { t: 'trocando' });
    c.escreve('Ena oi 3\n');
    yield c.passo('print', '%s escreve caractere por caractere até achar o \'\\0\'.');
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- malloc, realloc e free

export const memMalloc: Visualizacao = {
  id: 'mem-malloc',
  grupo: GRUPO,
  titulo: 'malloc, realloc e free',
  resumo: 'O heap guarda o que é alocado em tempo de execução; quem aloca precisa liberar.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `#include <stdlib.h>

int main(void) {                              ⟦main⟧
    int n = 3;                                ⟦n⟧
    int *v = malloc(n * sizeof(int));         ⟦malloc⟧
    if (v == NULL) return 1;                  ⟦teste⟧
    for (int i = 0; i < n; i++)               ⟦for⟧
        v[i] = (i + 1) * 10;                  ⟦preenche⟧
    v = realloc(v, 2 * n * sizeof(int));      ⟦realloc⟧
    v[3] = 40;                                ⟦v3⟧
    free(v);                                  ⟦free⟧
    v = NULL;                                 ⟦nulo⟧
    return 0;                                 ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.variavel('n', 'int', '3');
    yield c.passo('n', 'n = 3.', { n: 'atual' });
    m.variavel('v', 'int *');
    yield c.passo('malloc', 'malloc(3 * sizeof(int)) vai pedir 12 bytes ao heap…', { v: 'atual' });
    const b1 = m.malloc('int', 3, { rotulo: 'malloc(12)' });
    m.apontar('v', b1 + '[0]');
    yield c.passo('malloc', `…e devolve o endereço do bloco (${m.valor('v')}). O conteúdo começa com lixo (?). O bloco não pertence a nenhuma função: sobrevive até o free.`, { [b1]: 'atual', v: 'trocando' });
    yield c.passo('teste', 'Se faltasse memória, malloc devolveria NULL. Sempre teste antes de usar.', { v: 'comparando' });
    m.variavel('i', 'int', '0');
    for (let i = 0; i < 3; i++) {
      m.mudar('i', String(i));
      yield c.passo('for', `i = ${i}.`, { i: 'comparando' });
      m.mudar(`${b1}[${i}]`, String((i + 1) * 10));
      yield c.passo('preenche', `v[${i}] = ${(i + 1) * 10}: escreve no heap, pela seta.`, { [`${b1}[${i}]`]: 'trocando' });
    }
    m.remover('i');
    const b2 = m.malloc('int', 6, { rotulo: 'realloc(24)' });
    for (let i = 0; i < 3; i++) m.mudar(`${b2}[${i}]`, String((i + 1) * 10));
    m.free(b1);
    m.apontar('v', b2 + '[0]');
    yield c.passo('realloc', 'realloc pede um bloco de 24 bytes. Como o antigo não podia crescer ali, ele alocou outro, copiou os 3 valores e liberou o antigo. Por isso é preciso guardar o retorno em v.', { [b2]: 'atual', v: 'trocando' });
    m.mudar(`${b2}[3]`, '40');
    yield c.passo('v3', 'v[3] = 40: agora cabe, o bloco tem 6 posições.', { [`${b2}[3]`]: 'trocando' });
    m.free(b2);
    m.apontar('v', b2 + '[0]');
    yield c.passo('free', 'free(v) devolve o bloco ao heap. Mas v continua guardando o endereço antigo: é um ponteiro pendurado (seta tracejada). Ler v[0] agora é erro.', { v: 'trocando' });
    m.apontar('v', null);
    yield c.passo('nulo', 'v = NULL deixa claro que v não aponta para nada. Usar v depois disso trava logo, em vez de ler lixo em silêncio.', { v: 'ok' });
    m.sair();
    yield c.passo('fim', 'Fim. Todo malloc teve o seu free: nenhum vazamento de memória.');
  },
};

// ---------------------------------------------------------------- structs

export const memStruct: Visualizacao = {
  id: 'mem-struct',
  grupo: GRUPO,
  titulo: 'Structs e ponteiro para struct',
  resumo: 'Uma struct junta campos numa caixa só; p->campo é o mesmo que (*p).campo.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `typedef struct {
    int matricula;
    double nota;
} Aluno;

void aprova(Aluno *a) {                     ⟦f⟧
    if (a->nota < 6.0)                      ⟦if⟧
        a->nota = 6.0;                      ⟦muda⟧
}                                           ⟦ret⟧

int main(void) {                            ⟦main⟧
    Aluno x = {101, 5.5};                   ⟦x⟧
    Aluno *p = &x;                          ⟦p⟧
    p->matricula = 102;                     ⟦seta⟧
    aprova(&x);                             ⟦chama⟧
    Aluno *novo = malloc(sizeof(Aluno));    ⟦malloc⟧
    *novo = x;                              ⟦copia⟧
    novo->nota = 9.0;                       ⟦nota⟧
    printf("%d %.1f %.1f\\n", x.matricula, x.nota, novo->nota);  ⟦print⟧
    free(novo);                             ⟦free⟧
    return 0;                               ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.struct('x', 'Aluno', [['matricula', 'int', '101'], ['nota', 'double', '5.5']]);
    yield c.passo('x', 'Aluno x: uma variável com dois campos, um depois do outro na memória.', { x: 'atual' });
    m.variavel('p', 'Aluno *');
    m.apontar('p', 'x');
    yield c.passo('p', 'p = &x: p guarda o endereço da struct inteira.', { p: 'atual' });
    m.mudar('x.matricula', '102');
    yield c.passo('seta', 'p->matricula = 102: segue a seta e muda o campo. É o mesmo que (*p).matricula.', { 'x.matricula': 'trocando' });
    m.quadro('aprova');
    m.variavel('a', 'Aluno *');
    m.apontar('a', 'main:x');
    yield c.passo('f', 'aprova recebe o endereço de x (8 bytes), não uma cópia da struct inteira.', { a: 'atual' });
    yield c.passo('if', 'a->nota é 5.5, menor que 6.0.', { 'main:x.nota': 'comparando' });
    m.mudar('main:x.nota', '6.0');
    yield c.passo('muda', 'a->nota = 6.0 muda a nota de x, em main.', { 'main:x.nota': 'trocando' });
    m.sair();
    yield c.passo('ret', 'aprova termina; a mudança ficou em x.', { x: 'ok' });
    m.variavel('novo', 'Aluno *');
    const b = m.malloc('Aluno', 1, { campos: [['matricula', 'int'], ['nota', 'double']], rotulo: 'Aluno' });
    m.apontar('novo', b);
    yield c.passo('malloc', 'malloc(sizeof(Aluno)) cria uma struct no heap, com lixo nos campos.', { [b]: 'atual', novo: 'trocando' });
    m.mudar(`${b}.matricula`, '102');
    m.mudar(`${b}.nota`, '6.0');
    yield c.passo('copia', '*novo = x copia todos os campos de x para a struct do heap (structs podem ser atribuídas inteiras).', { [b]: 'trocando' });
    m.mudar(`${b}.nota`, '9.0');
    yield c.passo('nota', 'novo->nota = 9.0 muda só a cópia; x continua com 6.0.', { [`${b}.nota`]: 'trocando', 'x.nota': 'comparando' });
    c.escreve('102 6.0 9.0\n');
    yield c.passo('print', 'Com a variável use o ponto (x.nota); com o ponteiro, a seta (novo->nota).');
    m.free(b);
    yield c.passo('free', 'free(novo) libera a struct do heap.');
    m.sair();
    yield c.passo('fim', 'Fim de main.');
  },
};

// ---------------------------------------------------------------- lista ligada na memória

export const memLista: Visualizacao = {
  id: 'mem-lista',
  grupo: GRUPO,
  titulo: 'Lista ligada na memória',
  resumo: 'Cada nó é uma struct no heap com o valor e o endereço do próximo.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `typedef struct No {
    int valor;
    struct No *prox;
} No;

No *insere_inicio(No *lista, int x) {          ⟦f⟧
    No *novo = malloc(sizeof(No));             ⟦malloc⟧
    novo->valor = x;                           ⟦valor⟧
    novo->prox = lista;                        ⟦prox⟧
    return novo;                               ⟦ret⟧
}

int main(void) {                               ⟦main⟧
    No *lista = NULL;                          ⟦lista⟧
    lista = insere_inicio(lista, 3);           ⟦ins⟧
    lista = insere_inicio(lista, 7);           ⟦ins⟧
    lista = insere_inicio(lista, 5);           ⟦ins⟧
    for (No *p = lista; p != NULL; p = p->prox)  ⟦for⟧
        printf("%d ", p->valor);               ⟦print⟧
    return 0;                                  ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.variavel('lista', 'No *');
    m.apontar('lista', null);
    yield c.passo('lista', 'lista = NULL: a lista começa vazia.', { lista: 'atual' });
    const nos: string[] = [];
    for (const x of [3, 7, 5]) {
      m.quadro('insere_inicio');
      m.variavel('lista', 'No *');
      const ant = nos.at(-1);
      if (ant) m.apontar('lista', ant); else m.apontar('lista', null);
      m.variavel('x', 'int', String(x));
      yield c.passo('f', `insere_inicio(lista, ${x}): o parâmetro lista é uma cópia do ponteiro de main (aponta para o mesmo lugar).`, { lista: 'atual', x: 'atual' });
      m.variavel('novo', 'No *');
      const b = m.malloc('No', 1, { campos: [['valor', 'int'], ['prox', 'No *']], rotulo: 'No' });
      m.apontar('novo', b);
      yield c.passo('malloc', 'Um nó novo no heap, ainda com lixo.', { [b]: 'atual', novo: 'trocando' });
      m.mudar(`${b}.valor`, String(x));
      yield c.passo('valor', `novo->valor = ${x}.`, { [`${b}.valor`]: 'trocando' });
      if (ant) m.apontar(`${b}.prox`, ant); else m.apontar(`${b}.prox`, null);
      yield c.passo('prox', ant ? 'novo->prox = lista: o nó novo aponta para o antigo primeiro.' : 'novo->prox = lista, que é NULL: este nó é o último.', { [`${b}.prox`]: 'trocando' });
      m.sair();
      m.apontar('lista', b);
      nos.push(b);
      yield c.passo('ins', `A função devolve o endereço do nó novo, que vira o início da lista em main. Ordem atual: ${[...nos].reverse().map((n) => m.valor(`${n}.valor`)).join(' → ')}.`, { lista: 'trocando' });
    }
    m.variavel('p', 'No *');
    for (const b of [...nos].reverse()) {
      m.apontar('p', b);
      yield c.passo('for', 'p aponta para um nó; p != NULL, então continua.', { p: 'comparando', [b]: 'atual' });
      c.escreve(`${m.valor(`${b}.valor`)} `);
      yield c.passo('print', `Mostra p->valor (${m.valor(`${b}.valor`)}); depois p = p->prox segue a seta.`, { [`${b}.valor`]: 'comparando' });
    }
    m.apontar('p', null);
    yield c.passo('for', 'p = NULL: chegamos ao fim da lista.', { p: 'comparando' });
    m.sair();
    yield c.passo('fim', 'Fim. (Um programa completo liberaria cada nó com free antes de sair.)');
  },
};

// ---------------------------------------------------------------- arquivos

export const memArquivo: Visualizacao = {
  id: 'mem-arquivo',
  grupo: GRUPO,
  titulo: 'Arquivos: FILE *, fprintf e fscanf',
  resumo: 'fopen cria uma estrutura FILE (com a posição no arquivo) e devolve um ponteiro para ela.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `int main(void) {                               ⟦main⟧
    FILE *f = fopen("notas.txt", "w");         ⟦abre⟧
    fprintf(f, "%d\\n", 7);                     ⟦escreve⟧
    fprintf(f, "%d\\n", 9);                     ⟦escreve⟧
    fclose(f);                                 ⟦fecha⟧
    f = fopen("notas.txt", "r");               ⟦abre2⟧
    int x, soma = 0;                           ⟦vars⟧
    while (fscanf(f, "%d", &x) == 1)           ⟦le⟧
        soma += x;                             ⟦soma⟧
    fclose(f);                                 ⟦fecha2⟧
    printf("%d\\n", soma);                      ⟦print⟧
    return 0;                                  ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    let disco: string[] = [];
    const arq = (destaque?: number): Desenho => ({
      tipo: 'vetor', titulo: 'notas.txt (no disco, byte a byte)', modo: 'caixas',
      valores: disco.length ? disco : [], ...(destaque !== undefined ? { destaques: { [destaque]: 'atual' as Destaque }, ponteiros: [{ indice: destaque, rotulo: 'posição' }] } : {}),
    });
    const passo = (linha: string, explicacao: string, d: Record<string, Destaque> = {}, pos?: number) => c.passo(linha, explicacao, d, [arq(pos)]);
    m.quadro('main');
    yield passo('main', 'Começa main. O arquivo ainda não existe.');
    m.variavel('f', 'FILE *');
    let b = m.malloc('FILE', 1, { campos: [['nome', 'char *', '"notas.txt"'], ['modo', 'char *', '"w"'], ['posicao', 'long', '0']], rotulo: 'FILE' });
    m.apontar('f', b);
    yield passo('abre', 'fopen com "w" cria (ou apaga) o arquivo e devolve um FILE * para uma estrutura que guarda o modo e a posição atual. Se não der para abrir, devolve NULL.', { f: 'atual', [b]: 'atual' });
    disco = ['7', '\\n'];
    m.mudar(`${b}.posicao`, '2');
    yield passo('escreve', 'fprintf funciona como printf, mas escreve no arquivo: "7\\n" (2 bytes). A posição anda.', { [`${b}.posicao`]: 'trocando' });
    disco = ['7', '\\n', '9', '\\n'];
    m.mudar(`${b}.posicao`, '4');
    yield passo('escreve', 'Mais "9\\n".', { [`${b}.posicao`]: 'trocando' });
    m.free(b);
    yield passo('fecha', 'fclose grava o que estava no buffer e libera a estrutura FILE. f agora é um ponteiro pendurado.', { f: 'comparando' });
    b = m.malloc('FILE', 1, { campos: [['nome', 'char *', '"notas.txt"'], ['modo', 'char *', '"r"'], ['posicao', 'long', '0']], rotulo: 'FILE' });
    m.apontar('f', b);
    yield passo('abre2', 'Abrindo de novo, agora para leitura ("r"): a posição volta ao começo.', { f: 'trocando', [b]: 'atual' }, 0);
    m.variavel('x', 'int', '?');
    m.variavel('soma', 'int', '0');
    yield passo('vars', 'x e soma.', { x: 'atual', soma: 'atual' }, 0);
    m.mudar('x', '7'); m.mudar(`${b}.posicao`, '1');
    yield passo('le', 'fscanf lê "7" e guarda em x (por isso &x). Devolve 1: um valor lido.', { x: 'trocando' }, 1);
    m.mudar('soma', '7');
    yield passo('soma', 'soma = 7.', { soma: 'trocando' }, 1);
    m.mudar('x', '9'); m.mudar(`${b}.posicao`, '3');
    yield passo('le', 'fscanf pula a quebra de linha e lê 9.', { x: 'trocando' }, 3);
    m.mudar('soma', '16');
    yield passo('soma', 'soma = 16.', { soma: 'trocando' }, 3);
    m.mudar(`${b}.posicao`, '4');
    yield passo('le', 'Não há mais números: fscanf devolve EOF (-1), diferente de 1, e o laço para.', { x: 'comparando' });
    m.free(b);
    yield passo('fecha2', 'fclose(f).');
    c.escreve('16\n');
    yield passo('print', 'Mostra 16.', { soma: 'ok' });
    m.sair();
    yield passo('fim', 'Fim de main. O arquivo continua no disco.');
  },
};

// ---------------------------------------------------------------- variáveis globais

export const memGlobal: Visualizacao = {
  id: 'mem-global',
  grupo: GRUPO,
  titulo: 'Variáveis globais e locais',
  resumo: 'Globais vivem o programa todo na área de dados; locais nascem e morrem com o quadro da função.',
  entrada: { tipo: 'nenhuma' },
  codigos: {
    c: `int chamadas = 0;                        ⟦global⟧

int dobro(int x) {                       ⟦f⟧
    chamadas++;                          ⟦inc⟧
    int r = 2 * x;                       ⟦r⟧
    return r;                            ⟦ret⟧
}

int main(void) {                         ⟦main⟧
    int a = dobro(5);                    ⟦a⟧
    int b = dobro(a);                    ⟦b⟧
    printf("%d %d %d\\n", a, b, chamadas); ⟦print⟧
    return 0;                            ⟦fim⟧
}`,
  },
  *passos() {
    const m = criarMemoria();
    const c = cena(m);
    m.global('chamadas', 'int', '0');
    yield c.passo('global', 'chamadas é global: existe antes de main começar, na área de dados, e qualquer função a enxerga.', { chamadas: 'atual' });
    m.quadro('main');
    yield c.passo('main', 'Começa main.');
    m.variavel('a', 'int', '?');
    m.variavel('b', 'int', '?');
    let x = 5, k = 0;
    for (const destino of ['a', 'b']) {
      m.quadro('dobro');
      m.variavel('x', 'int', String(x));
      yield c.passo('f', `dobro(${x}): quadro novo com o parâmetro x = ${x}.`, { x: 'atual' });
      m.mudar('chamadas', String(++k));
      yield c.passo('inc', `chamadas++ mexe na global: agora vale ${k}.`, { chamadas: 'trocando' });
      m.variavel('r', 'int', String(2 * x));
      yield c.passo('r', `r = ${2 * x}: variável local de dobro.`, { r: 'atual' });
      m.sair();
      m.mudar(destino, String(2 * x));
      yield c.passo(destino, `dobro devolve ${2 * x} e o quadro some (x e r deixam de existir). ${destino} = ${2 * x}. A global ${k === 1 ? 'continua lá' : 'guardou as duas chamadas'}.`, { [destino]: 'trocando', chamadas: 'comparando' });
      x = 2 * x;
    }
    c.escreve(`10 20 2\n`);
    yield c.passo('print', 'Mostra 10 20 2.');
    m.sair();
    yield c.passo('fim', 'Fim. Use globais com cuidado: qualquer função pode mudá-las, o que dificulta achar erros.');
  },
};

export const VISUALIZACOES_MEMORIA: Visualizacao[] = [
  memVariaveis, memLaco, memTroca, memVetorFuncao, memPonteiros, memString, memMalloc, memStruct, memLista, memArquivo, memGlobal,
];
