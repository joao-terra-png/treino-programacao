import type { Exercicio } from '../conteudo/schema';
import type { Lang } from '../runners/types';

/** Código que aparece no editor quando o exercício não traz código inicial para a linguagem. */
export const MODELOS: Record<Lang, string> = {
  python: '# Leia a entrada com input() e escreva a resposta com print().\n',
  csharp: '// Leia a entrada com Console.ReadLine() e escreva com Console.WriteLine().\n',
  c: '#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n}\n',
  pseudocodigo: 'algoritmo "exercicio"\nvar\n   \ninicio\n   \nfimalgoritmo\n',
  javascript: '// Leia a entrada com prompt() (uma linha por chamada) e escreva com console.log().\n',
  git: '# Um comando por linha (como num terminal).\n',
  sql: '-- Escreva a consulta (termine cada comando com ;).\n',
  riscv: '.text\nmain:\n    \n\n.data\n',
  digital: '',
  circuito: '',
  arduino: 'void setup() {\n  \n}\n\nvoid loop() {\n  \n}\n',
  verilog: 'module top(\n  input  logic [9:0] SW,\n  output logic [9:0] LEDR);\n  \nendmodule\n',
  html: '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="utf-8">\n  <title>Página</title>\n</head>\n<body>\n  \n</body>\n</html>\n',
};

export function codigoInicialDe(ex: Exercicio, lang: Lang): string {
  return ex.codigoInicial[lang] ?? MODELOS[lang];
}
