import type { Lang } from '../runners/types';

export interface Exemplo {
  nome: string;
  codigo: string;
  stdin: string;
}

// Programas de teste do laboratório: um normal (lê stdin) e um para cada tipo de erro.
export const EXEMPLOS: Record<Lang, Exemplo[]> = {
  // Verilog roda na placa do simulador DE0-CV (exercícios e teoria da AOC), não no laboratório.
  verilog: [],
  // Circuitos: no simulador de circuitos (#/circuitos) e na trilha de Eletrônica.
  circuito: [],
  // Arduino: a entrada é o roteiro (src/arduino/roteiro.ts) e a saída é a serial. A placa fica em #/arduino.
  arduino: [
    {
      nome: 'Serial: dobro do número',
      codigo: 'void setup() {\n  Serial.begin(9600);\n  Serial.println("Mande um número:");\n}\n\nvoid loop() {\n  if (Serial.available()) {\n    long n = Serial.parseInt();\n    Serial.print("O dobro é ");\n    Serial.println(n * 2);\n  }\n}\n',
      stdin: 'duracao=3000\n1000 serial=21\n2000 serial=-4\n',
    },
    {
      nome: 'Botão por interrupção',
      codigo: 'volatile int vezes = 0;\n\nvoid apertou() {\n  vezes++;\n}\n\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), apertou, FALLING);\n}\n\nvoid loop() {\n  Serial.println(vezes);\n  delay(500);\n}\n',
      stdin: 'duracao=2000\n700 D2=0\n800 D2=solto\n1200 D2=0\n1300 D2=solto\n',
    },
    {
      nome: 'Erro de compilação',
      codigo: 'void setup() {\n  pinMode(13, OUTPUT)\n}\n\nvoid loop() {\n}\n',
      stdin: '',
    },
    {
      nome: 'Erro durante a execução',
      codigo: 'int leituras[5];\n\nvoid setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  for (int i = 0; i <= 5; i++) leituras[i] = analogRead(A0);\n  delay(100);\n}\n',
      stdin: '',
    },
  ],
  python: [
    {
      nome: 'Soma da entrada',
      codigo: `n = int(input())
nums = list(map(int, input().split()))
print(f"n = {n}")
print("soma =", sum(nums))
print("ordenados:", sorted(nums))
`,
      stdin: '5\n4 8 15 16 23\n',
    },
    { nome: 'Erro de sintaxe', codigo: 'x = 10\nif x > 5\n    print("grande")\n', stdin: '' },
    { nome: 'Exceção', codigo: 'def media(v):\n    return sum(v) / len(v)\n\nprint(media([]))\n', stdin: '' },
    { nome: 'Laço infinito', codigo: 'i = 0\nwhile True:\n    i += 1\n    if i % 10_000_000 == 0:\n        print(i)\n', stdin: '' },
  ],
  c: [
    {
      nome: 'Soma com malloc',
      codigo: `#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int x, y;
} Ponto;

int main(void) {
    int n;
    scanf("%d", &n);
    int *v = malloc(n * sizeof(int));
    long soma = 0;
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
        soma += v[i];
    }
    Ponto p = { .x = 3, .y = 4 };
    Ponto *pp = &p;
    printf("n = %d, soma = %ld\\n", n, soma);
    printf("ponto = (%d, %d)\\n", pp->x, pp->y);
    free(v);
    return 0;
}
`,
      stdin: '5\n4 8 15 16 23\n',
    },
    { nome: 'Erro de compilação', codigo: '#include <stdio.h>\n\nint main(void) {\n    int x = 10\n    printf("%d\\n", x);\n    return 0;\n}\n', stdin: '' },
    { nome: 'Ponteiro nulo', codigo: '#include <stdio.h>\n\nint main(void) {\n    int *p = NULL;\n    printf("antes\\n");\n    *p = 42;\n    printf("depois\\n");\n    return 0;\n}\n', stdin: '' },
    { nome: 'Recursão infinita', codigo: 'int f(int n) {\n    return f(n + 1) + 1;\n}\n\nint main(void) {\n    return f(0);\n}\n', stdin: '' },
    { nome: 'Laço infinito', codigo: '#include <stdio.h>\n\nint main(void) {\n    for (;;) { }\n}\n', stdin: '' },
  ],
  cpp: [
    {
      nome: 'STL',
      codigo: `#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> v(n);
    for (auto &x : v) cin >> x;
    sort(v.rbegin(), v.rend());
    map<string, int> conta;
    for (string s : {"a", "b", "a"}) conta[s]++;
    for (int x : v) cout << x << ' ';
    cout << "\\na aparece " << conta["a"] << " vezes" << endl;
}
`,
      stdin: '5\n4 8 15 16 23\n',
    },
    { nome: 'Erro de compilação', codigo: '#include <iostream>\n\nint main() {\n    std::cout << y << std::endl;\n}\n', stdin: '' },
    { nome: 'Índice fora do vetor', codigo: '#include <iostream>\n\nint main() {\n    int v[4] = {1, 2, 3, 4};\n    int i;\n    std::cin >> i;\n    std::cout << v[i] << std::endl;\n}\n', stdin: '10\n' },
  ],
  csharp: [
    {
      nome: 'Soma com LINQ',
      codigo: `using System;
using System.Linq;

class Programa
{
    static void Main()
    {
        int n = int.Parse(Console.ReadLine()!);
        var nums = Console.ReadLine()!.Split(' ').Select(int.Parse).ToList();
        Console.WriteLine($"n = {n}");
        Console.WriteLine($"soma = {nums.Sum()}");
        Console.WriteLine("ordenados: " + string.Join(", ", nums.OrderBy(x => x)));
        var pares = new Dictionary<string, int> { ["dois"] = 2 };
        Console.WriteLine($"média = {nums.Average():F2}");
    }
}
`,
      stdin: '5\n4 8 15 16 23\n',
    },
    { nome: 'Top-level statements', codigo: 'var nome = Console.ReadLine();\nConsole.WriteLine($"Olá, {nome}!");\n', stdin: 'Ana\n' },
    { nome: 'Erro de compilação', codigo: 'class P\n{\n    static void Main()\n    {\n        int x = "texto";\n        Console.WriteLine(y);\n    }\n}\n', stdin: '' },
    { nome: 'Exceção', codigo: 'int[] v = new int[3];\nint i = 5;\nConsole.WriteLine(v[i]);\n', stdin: '' },
    { nome: 'Laço infinito', codigo: 'while (true) { }\n', stdin: '' },
  ],
  pseudocodigo: [
    {
      nome: 'Soma de 1 até n',
      codigo: 'algoritmo "soma"\nvar\n   n, i, soma: inteiro\ninicio\n   leia(n)\n   para i de 1 ate n faca\n      soma <- soma + i\n   fimpara\n   escreval("Soma: ", soma)\nfimalgoritmo\n',
      stdin: '100',
    },
    { nome: 'Erro de sintaxe', codigo: 'algoritmo "erro"\nvar\n   x: inteiro\ninicio\n   se x == 1 entao\n      escreval("um")\nfimalgoritmo\n', stdin: '' },
    { nome: 'Erro de execução', codigo: 'algoritmo "divisao"\nvar\n   a, b: inteiro\ninicio\n   a <- 10\n   escreval(a div b)\nfimalgoritmo\n', stdin: '' },
    { nome: 'Laço infinito', codigo: 'algoritmo "infinito"\nvar\n   x: inteiro\ninicio\n   enquanto verdadeiro faca\n      x <- x + 1\n   fimenquanto\nfimalgoritmo\n', stdin: '' },
  ],
  javascript: [
    { nome: 'Soma dos números', codigo: 'const n = Number(prompt());\nconst nums = prompt().split(" ").map(Number);\nconst soma = nums.slice(0, n).reduce((a, b) => a + b, 0);\nconsole.log(`Soma: ${soma}`);\n', stdin: '3\n10 20 30' },
    { nome: 'Erro de sintaxe', codigo: 'function dobro(x) {\n  return x * 2;\n\nconsole.log(dobro(4));\n', stdin: '' },
    { nome: 'Erro de execução', codigo: 'const pessoa = null;\nconsole.log("antes");\nconsole.log(pessoa.nome);\n', stdin: '' },
    { nome: 'API simulada', codigo: 'const resposta = await fetch("/api/tarefas");\nconst tarefas = await resposta.json();\nfor (const t of tarefas) console.log(t.feita ? "[x]" : "[ ]", t.titulo);\n', stdin: '' },
    { nome: 'Laço infinito', codigo: 'let i = 0;\nwhile (true) { i++; }\n', stdin: '' },
  ],
  html: [
    { nome: 'Página com console', codigo: '<!DOCTYPE html>\n<html lang="pt-BR">\n<body>\n  <h1 id="titulo">Olá</h1>\n  <script>\n    const h1 = document.querySelector("#titulo");\n    console.log("O título diz:", h1.textContent);\n  </script>\n</body>\n</html>\n', stdin: '' },
    { nome: 'Erro no script', codigo: '<!DOCTYPE html>\n<html lang="pt-BR">\n<body>\n  <p>Sem botão aqui.</p>\n  <script>\n    document.querySelector("button").textContent = "oi";\n  </script>\n</body>\n</html>\n', stdin: '' },
    { nome: 'Laço infinito', codigo: '<!DOCTYPE html>\n<html lang="pt-BR">\n<body>\n  <script>\n    let i = 0;\n    while (i >= 0) { i++; }\n  </script>\n</body>\n</html>\n', stdin: '' },
  ],
  git: [
    { nome: 'Primeiro commit', codigo: 'git init -q projeto\ncd projeto\necho "# Meu projeto" > README.md\ngit add README.md\ngit commit -m "Primeiro commit"\ngit log --oneline\n', stdin: '' },
    { nome: 'Comando errado', codigo: 'git init -q projeto\ncd projeto\ngit comit -m "erro de digitação"\n', stdin: '' },
  ],
  // SQL: a entrada prepara o banco (".banco loja" carrega um dos bancos de exemplo de content/bancos).
  sql: [
    { nome: 'Consulta no banco da loja', codigo: '.tabelas\nSELECT nome, preco\nFROM produtos\nWHERE preco < 50\nORDER BY preco;\n', stdin: '.banco loja' },
    { nome: 'Criar e consultar', codigo: "CREATE TABLE notas (aluno TEXT, nota REAL);\nINSERT INTO notas VALUES ('Ana', 8.5), ('Bia', 6), ('Caio', 9);\nSELECT AVG(nota) AS media FROM notas;\n", stdin: '' },
    { nome: 'Erro de sintaxe', codigo: 'SELECT nome preco FROM produtos WHERE;\n', stdin: '.banco loja' },
  ],
  riscv: [
    { nome: 'Soma de 1 a n', codigo: '.text\n    li a7, 5        # lê n\n    ecall\n    li t0, 0        # soma\nlaco:\n    beqz a0, fim\n    add t0, t0, a0\n    addi a0, a0, -1\n    j laco\nfim:\n    mv a0, t0\n    li a7, 1        # imprime a soma\n    ecall\n', stdin: '10' },
    { nome: 'Olá (ecall 4)', codigo: '.text\n    la a0, msg\n    li a7, 4\n    ecall\n    li a7, 10\n    ecall\n.data\nmsg: .string "Olá, RISC-V!\\n"\n', stdin: '' },
    { nome: 'Laço infinito', codigo: 'laco:\n    addi t0, t0, 1\n    j laco\n', stdin: '' },
    { nome: 'Endereço desalinhado', codigo: 'li t0, 0x202\nlw a0, 0(t0)\n', stdin: '' },
  ],
  digital: [
    { nome: 'De Morgan', codigo: "F = (AB)'\nG = A' + B'\n", stdin: '' },
  ],
};
