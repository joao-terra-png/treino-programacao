// Autocomplete da camada 1 (especificação, "Editor"): palavras-chave, trechos prontos (snippets) e os
// identificadores do próprio arquivo. O Python já vem completo do @codemirror/lang-python (palavras-chave,
// funções prontas, trechos e nomes do arquivo por escopo); aqui ficam C, C++, C# e pseudocódigo.
import {
  completeAnyWord, completeFromList, ifNotIn, snippetCompletion as trecho,
  type Completion, type CompletionContext, type CompletionSource,
} from '@codemirror/autocomplete';
import type { Extension } from '@codemirror/state';
import type { Language } from '@codemirror/language';
import type { Lang } from '../runners/types';
import { arduinoLanguage, cLanguage, cppLanguage, csharpLanguage, pseudoLanguage, riscvLanguage, sqlLanguage, verilogLanguage } from './linguagens';
import { API_ARDUINO, CONSTANTES_ARDUINO } from '../arduino/api';
import { DIRETIVAS, INSTRUCOES, PSEUDO_INSTRUCOES, REGISTRADORES } from '../riscv/instrucoes';

const lista = (s: string, type: string, detail: string): Completion[] => s.split(' ').map((label) => ({ label, type, detail }));

const C_CHAVES = 'auto break case char const continue default do double else enum extern float for goto if int long register ' +
  'return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL';
const C_PRONTAS = 'printf scanf puts getchar putchar fgets malloc calloc realloc free strlen strcpy strncpy strcmp strcat ' +
  'memcpy memset abs sqrt pow qsort rand srand exit fopen fclose fprintf fscanf';

const C_TRECHOS: Completion[] = [
  trecho('#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n\t${}\n\treturn 0;\n}', { label: 'main', detail: 'programa com main', type: 'keyword' }),
  trecho('#include <${stdio.h}>', { label: '#include', detail: 'incluir cabeçalho', type: 'keyword' }),
  trecho('for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}', { label: 'for', detail: 'laço de 0 a n-1', type: 'keyword' }),
  trecho('while (${condicao}) {\n\t${}\n}', { label: 'while', detail: 'laço enquanto', type: 'keyword' }),
  trecho('do {\n\t${}\n} while (${condicao});', { label: 'do', detail: 'laço que roda ao menos uma vez', type: 'keyword' }),
  trecho('if (${condicao}) {\n\t${}\n}', { label: 'if', detail: 'se', type: 'keyword' }),
  trecho('if (${condicao}) {\n\t${}\n} else {\n\t${}\n}', { label: 'if', detail: 'se / senão', type: 'keyword' }),
  trecho('switch (${valor}) {\ncase ${1}:\n\t${}\n\tbreak;\ndefault:\n\tbreak;\n}', { label: 'switch', detail: 'escolha', type: 'keyword' }),
  trecho('${int} ${nome}(${parametros}) {\n\t${}\n}', { label: 'funcao', detail: 'nova função', type: 'function' }),
  trecho('typedef struct {\n\t${int campo};\n} ${Nome};', { label: 'struct', detail: 'typedef struct', type: 'keyword' }),
  trecho('printf("${%d}\\n", ${valor});', { label: 'printf', detail: 'escrever na saída', type: 'function' }),
  trecho('scanf("${%d}", &${variavel});', { label: 'scanf', detail: 'ler da entrada', type: 'function' }),
  trecho('${int} *${p} = malloc(${n} * sizeof(${int}));', { label: 'malloc', detail: 'alocar n elementos', type: 'function' }),
];

const CPP_CHAVES = C_CHAVES + ' class namespace using template typename public private protected new delete this nullptr ' +
  'virtual override const_cast static_cast operator friend constexpr';
const CPP_PRONTAS = 'cout cin endl string vector map set unordered_map unordered_set pair queue stack priority_queue deque ' +
  'sort reverse min max swap getline push_back pop_back size begin end make_pair';
const CPP_TRECHOS: Completion[] = [
  trecho('#include <iostream>\nusing namespace std;\n\nint main() {\n\t${}\n\treturn 0;\n}', { label: 'main', detail: 'programa com main', type: 'keyword' }),
  trecho('#include <${iostream}>', { label: '#include', detail: 'incluir cabeçalho', type: 'keyword' }),
  ...C_TRECHOS.filter((t) => ['for', 'while', 'do', 'if', 'switch', 'funcao'].includes(t.label)),
  trecho('for (auto& ${x} : ${v}) {\n\t${}\n}', { label: 'for', detail: 'percorrer um contêiner', type: 'keyword' }),
  trecho('class ${Nome} {\npublic:\n\t${Nome}(${}) {}\n};', { label: 'class', detail: 'nova classe', type: 'keyword' }),
  trecho('struct ${Nome} {\n\t${int campo};\n};', { label: 'struct', detail: 'nova struct', type: 'keyword' }),
  trecho('cout << ${valor} << "\\n";', { label: 'cout', detail: 'escrever na saída', type: 'variable' }),
  trecho('cin >> ${variavel};', { label: 'cin', detail: 'ler da entrada', type: 'variable' }),
];

const CS_CHAVES = 'abstract as async await base bool break byte case catch char class const continue decimal default delegate ' +
  'do double else enum false finally float for foreach if in int interface internal is long namespace new null object ' +
  'out override params private protected public readonly record ref return sealed static string struct switch this throw ' +
  'true try typeof uint ulong using var virtual void while yield nameof when with not and or';
const CS_PRONTAS = 'Console Math Convert List Dictionary HashSet Queue Stack StringBuilder Array String Enumerable ' +
  'WriteLine Write ReadLine Parse TryParse Length Count Add Remove Contains ToString Split Join Max Min Sum Where Select OrderBy ToList';
const CS_TRECHOS: Completion[] = [
  trecho('static void Main(string[] args)\n{\n\t${}\n}', { label: 'Main', detail: 'método Main', type: 'function' }),
  trecho('for (int ${i} = 0; ${i} < ${n}; ${i}++)\n{\n\t${}\n}', { label: 'for', detail: 'laço de 0 a n-1', type: 'keyword' }),
  trecho('foreach (var ${item} in ${colecao})\n{\n\t${}\n}', { label: 'foreach', detail: 'percorrer uma coleção', type: 'keyword' }),
  trecho('while (${condicao})\n{\n\t${}\n}', { label: 'while', detail: 'laço enquanto', type: 'keyword' }),
  trecho('if (${condicao})\n{\n\t${}\n}', { label: 'if', detail: 'se', type: 'keyword' }),
  trecho('if (${condicao})\n{\n\t${}\n}\nelse\n{\n\t${}\n}', { label: 'if', detail: 'se / senão', type: 'keyword' }),
  trecho('switch (${valor})\n{\n\tcase ${1}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}', { label: 'switch', detail: 'escolha', type: 'keyword' }),
  trecho('class ${Nome}\n{\n\t${}\n}', { label: 'class', detail: 'nova classe', type: 'keyword' }),
  trecho('static ${void} ${Nome}(${parametros})\n{\n\t${}\n}', { label: 'metodo', detail: 'novo método', type: 'function' }),
  trecho('public ${int} ${Nome} { get; set; }', { label: 'prop', detail: 'propriedade', type: 'property' }),
  trecho('try\n{\n\t${}\n}\ncatch (${Exception} e)\n{\n\t${}\n}', { label: 'try', detail: 'try / catch', type: 'keyword' }),
  trecho('Console.WriteLine(${});', { label: 'cw', detail: 'Console.WriteLine', type: 'function' }),
  trecho('Console.ReadLine()', { label: 'cr', detail: 'Console.ReadLine', type: 'function' }),
];

const PSEUDO_CHAVES = 'algoritmo var inicio fimalgoritmo se entao senao fimse enquanto faca fimenquanto para de ate passo fimpara ' +
  'repita escolha caso outrocaso fimescolha leia escreva escreval e ou nao xou div mod funcao fimfuncao procedimento ' +
  'fimprocedimento retorne interrompa verdadeiro falso inteiro real caractere logico';
const PSEUDO_PRONTAS = 'abs raizq quad exp int arredonda compr maiusc minusc copia pos numpcarac caracpnum';
const PSEUDO_TRECHOS: Completion[] = [
  trecho('algoritmo "${nome}"\nvar\n\t${x}: inteiro\ninicio\n\t${}\nfimalgoritmo', { label: 'algoritmo', detail: 'programa completo', type: 'keyword' }),
  trecho('se ${condicao} entao\n\t${}\nfimse', { label: 'se', detail: 'se', type: 'keyword' }),
  trecho('se ${condicao} entao\n\t${}\nsenao\n\t${}\nfimse', { label: 'se', detail: 'se / senão', type: 'keyword' }),
  trecho('enquanto ${condicao} faca\n\t${}\nfimenquanto', { label: 'enquanto', detail: 'laço enquanto', type: 'keyword' }),
  trecho('para ${i} de ${1} ate ${n} faca\n\t${}\nfimpara', { label: 'para', detail: 'laço contado', type: 'keyword' }),
  trecho('repita\n\t${}\nate ${condicao}', { label: 'repita', detail: 'laço que roda ao menos uma vez', type: 'keyword' }),
  trecho('escolha ${valor}\ncaso ${1}\n\t${}\noutrocaso\n\t${}\nfimescolha', { label: 'escolha', detail: 'escolha / caso', type: 'keyword' }),
  trecho('funcao ${nome}(${x}: inteiro): inteiro\ninicio\n\t${}\n\tretorne ${x}\nfimfuncao', { label: 'funcao', detail: 'nova função', type: 'function' }),
  trecho('procedimento ${nome}(${x}: inteiro)\ninicio\n\t${}\nfimprocedimento', { label: 'procedimento', detail: 'novo procedimento', type: 'function' }),
];

const SQL_CHAVES = 'SELECT DISTINCT FROM WHERE AND OR NOT IN BETWEEN LIKE IS NULL AS ORDER BY ASC DESC LIMIT OFFSET GROUP HAVING ' +
  'JOIN INNER LEFT ON USING UNION ALL EXISTS CASE WHEN THEN ELSE END INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ' +
  'PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT AUTOINCREMENT DROP ALTER ADD COLUMN INDEX VIEW INTEGER TEXT REAL';
const SQL_PRONTAS = 'COUNT SUM AVG MIN MAX ROUND ABS LENGTH UPPER LOWER SUBSTR TRIM REPLACE COALESCE IFNULL DATE STRFTIME';
const SQL_TRECHOS: Completion[] = [
  trecho('SELECT ${colunas}\nFROM ${tabela}\nWHERE ${condicao};', { label: 'select', detail: 'consulta', type: 'keyword' }),
  trecho('INSERT INTO ${tabela} (${colunas})\nVALUES (${valores});', { label: 'insert', detail: 'inserir linha', type: 'keyword' }),
  trecho('UPDATE ${tabela}\nSET ${coluna} = ${valor}\nWHERE ${condicao};', { label: 'update', detail: 'alterar linhas', type: 'keyword' }),
  trecho('CREATE TABLE ${tabela} (\n\tid INTEGER PRIMARY KEY,\n\t${}\n);', { label: 'create', detail: 'nova tabela', type: 'keyword' }),
];

// RISC-V: cada instrução e registrador com a descrição (a especificação pede), e um trecho para o esqueleto.
const RISCV_OPCOES: Completion[] = [
  ...INSTRUCOES.map(([label, detail, info]) => ({ label, detail, info, type: 'keyword' })),
  ...PSEUDO_INSTRUCOES.map(([label, detail, info]) => ({ label, detail, info: `pseudo-instrução: ${info}`, type: 'keyword' })),
  ...REGISTRADORES.map(([label, x, info]) => ({ label, detail: x, info, type: 'variable' })),
  ...DIRETIVAS.map(([label, info]) => ({ label, info, type: 'type', detail: 'diretiva' })),
  trecho('.text\nmain:\n\t${}\n\tli a7, 10\n\tecall\n\n.data\n', { label: 'programa', detail: 'esqueleto com .text e .data', type: 'keyword' }),
  trecho('li a7, 1\necall', { label: 'imprime-inteiro', detail: 'ecall 1: imprime a0', type: 'function' }),
  trecho('la a0, ${msg}\nli a7, 4\necall', { label: 'imprime-texto', detail: 'ecall 4: imprime o texto', type: 'function' }),
  trecho('addi sp, sp, -${8}\nsw ra, ${4}(sp)\n${}\nlw ra, ${4}(sp)\naddi sp, sp, ${8}\nret', { label: 'funcao', detail: 'prólogo e epílogo', type: 'function' }),
];

// Verilog/SystemVerilog (o subconjunto que o Yosys do simulador DE0-CV aceita) e as portas da placa.
const SV_CHAVES = 'module endmodule input output inout logic wire reg assign always always_comb always_ff posedge negedge ' +
  'begin end if else case endcase unique default parameter localparam typedef enum struct packed generate endgenerate ' +
  'genvar for function endfunction initial integer signed';
const SV_PRONTAS = 'CLOCK_50 SW KEY LEDR HEX0 HEX1 HEX2 HEX3 HEX4 HEX5 $readmemh $readmemb $display $write $clog2';
const SV_TRECHOS: Completion[] = [
  trecho('module ${top}(\n\tinput  logic [9:0] SW,\n\toutput logic [9:0] LEDR);\n\t${}\nendmodule', { label: 'module', detail: 'novo módulo', type: 'keyword' }),
  trecho('always_ff @(posedge ${CLOCK_50}) begin\n\t${}\nend', { label: 'always_ff', detail: 'lógica sequencial (registradores)', type: 'keyword' }),
  trecho('always_comb begin\n\t${}\nend', { label: 'always_comb', detail: 'lógica combinacional', type: 'keyword' }),
  trecho('case (${sinal})\n\t${0}: ${};\n\tdefault: ${};\nendcase', { label: 'case', detail: 'escolha', type: 'keyword' }),
  trecho('typedef enum logic [${1}:0] { ${A}, ${B} } ${estado_t};', { label: 'enum', detail: 'estados com nome', type: 'keyword' }),
  trecho('assign ${saida} = ${expressao};', { label: 'assign', detail: 'fio contínuo', type: 'keyword' }),
];

// Arduino: cada função da API com a descrição (a especificação pede) e os esqueletos mais comuns.
const ARDUINO_OPCOES: Completion[] = [
  ...API_ARDUINO.map(([label, detail, info]) => ({ label, detail, info, type: /^[A-Z]/.test(label) ? 'class' : 'function' })),
  ...lista(CONSTANTES_ARDUINO, 'constant', 'constante do Arduino'),
  ...lista(CPP_CHAVES + ' byte boolean word', 'keyword', 'palavra-chave'),
  trecho('void setup() {\n\t${}\n}\n\nvoid loop() {\n\t\n}', { label: 'setup', detail: 'setup e loop', type: 'function' }),
  trecho('pinMode(${pino}, OUTPUT);', { label: 'saida', detail: 'pinMode(…, OUTPUT)', type: 'function' }),
  trecho('if (millis() - ${anterior} >= ${intervalo}) {\n\t${anterior} = millis();\n\t${}\n}', { label: 'intervalo', detail: 'a cada intervalo, sem delay', type: 'keyword' }),
  trecho('for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}', { label: 'for', detail: 'laço de 0 a n-1', type: 'keyword' }),
  trecho('if (${condicao}) {\n\t${}\n}', { label: 'if', detail: 'se', type: 'keyword' }),
];

interface Dicionario { linguagem: Language; opcoes: Completion[] }

function dicionario(linguagem: Language, chaves: string, prontas: string, trechos: Completion[]): Dicionario {
  return { linguagem, opcoes: [...lista(chaves, 'keyword', 'palavra-chave'), ...lista(prontas, 'function', 'da biblioteca'), ...trechos] };
}

const DICIONARIOS: Partial<Record<Lang, Dicionario>> = {
  c: dicionario(cLanguage, C_CHAVES, C_PRONTAS, C_TRECHOS),
  cpp: dicionario(cppLanguage, CPP_CHAVES, CPP_PRONTAS, CPP_TRECHOS),
  csharp: dicionario(csharpLanguage, CS_CHAVES, CS_PRONTAS, CS_TRECHOS),
  pseudocodigo: dicionario(pseudoLanguage, PSEUDO_CHAVES, PSEUDO_PRONTAS, PSEUDO_TRECHOS),
  sql: dicionario(sqlLanguage, SQL_CHAVES, SQL_PRONTAS, SQL_TRECHOS),
  riscv: { linguagem: riscvLanguage, opcoes: RISCV_OPCOES },
  verilog: dicionario(verilogLanguage, SV_CHAVES, SV_PRONTAS, SV_TRECHOS),
  arduino: { linguagem: arduinoLanguage, opcoes: ARDUINO_OPCOES },
};

/** Palavras do arquivo que ainda não estão na lista (nomes de variáveis, funções e tipos do aluno). */
function nomesDoArquivo(conhecidas: Set<string>): CompletionSource {
  return async (ctx: CompletionContext) => {
    const r = await completeAnyWord(ctx);
    if (!r) return null;
    return { ...r, options: r.options.filter((o) => !conhecidas.has(o.label)).map((o) => ({ ...o, type: 'variable', detail: 'do arquivo' })) };
  };
}

/** Fontes de sugestão de uma linguagem (fora de comentários e strings). Exportada para os testes. */
export function fontesDe(l: Lang): CompletionSource[] {
  const d = DICIONARIOS[l];
  if (!d) return [];
  const nada = ['comment', 'string', 'string-2', 'meta'];
  return [ifNotIn(nada, completeFromList(d.opcoes)), ifNotIn(nada, nomesDoArquivo(new Set(d.opcoes.map((o) => o.label))))];
}

/** Extensão do editor com o autocomplete da linguagem (vazia no Python: o pacote dele já tem). */
export function completar(l: Lang): Extension {
  const d = DICIONARIOS[l];
  return d ? fontesDe(l).map((f) => d.linguagem.data.of({ autocomplete: f })) : [];
}
