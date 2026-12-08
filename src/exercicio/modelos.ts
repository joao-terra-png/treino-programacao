import type { Exercicio } from '../conteudo/schema';
import type { Lang } from '../runners/types';

/** Código que aparece no editor quando o exercício não traz código inicial para a linguagem. */
export const MODELOS: Record<Lang, string> = {
  python: '# Leia a entrada com input() e escreva a resposta com print().\n',
  csharp: '// Leia a entrada com Console.ReadLine() e escreva com Console.WriteLine().\n',
  c: '#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n}\n',
  pseudocodigo: 'algoritmo "exercicio"\nvar\n   \ninicio\n   \nfimalgoritmo\n',
};

export function codigoInicialDe(ex: Exercicio, lang: Lang): string {
  return ex.codigoInicial[lang] ?? MODELOS[lang];
}
