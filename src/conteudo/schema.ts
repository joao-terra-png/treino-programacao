// Schema (zod) do conteúdo em content/. Usado pela página (ao carregar), pelos testes e pelo
// validador do CI (scripts/validar-conteudo.mjs, que importa este arquivo direto no Node:
// por isso os imports relativos daqui levam a extensão .ts).
import { z } from 'zod';
import { EXTENSOES_PACOTE, problemasDoPacote, separarArquivos } from './arquivos.ts';

/**
 * Texto de várias linhas: uma string ou uma lista de linhas (mais fácil de escrever e revisar em
 * JSON do que uma string cheia de "\n"). A lista é juntada com "\n".
 */
export const Texto = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => (Array.isArray(v) ? v.join('\n') : v));

/** Linguagens com runner (mesmos nomes de src/runners/types.ts). */
/** "digital": as respostas de lógica digital (expressão, circuito, máquina de estados), como texto. */
/** "verilog": Verilog/SystemVerilog, que roda no simulador DE0-CV (src/de0). */
/** "circuito": circuitos elétricos em texto (src/eletronica/circuito.ts). */
export const LINGUAGENS = ['python', 'c', 'cpp', 'csharp', 'pseudocodigo', 'javascript', 'html', 'git', 'sql', 'riscv', 'digital', 'verilog', 'circuito', 'arduino'] as const;
export const LinguagemSchema = z.enum(LINGUAGENS);
export type Linguagem = z.infer<typeof LinguagemSchema>;

export const DIFICULDADES = ['facil', 'medio', 'dificil'] as const;
export const DificuldadeSchema = z.enum(DIFICULDADES);
export type Dificuldade = z.infer<typeof DificuldadeSchema>;

/**
 * Tags dos problemas gerais (assunto). A ordem é a dos filtros na página; o título é o que aparece.
 * Para criar uma tag nova, acrescente aqui.
 */
export const TAGS = {
  strings: 'Strings',
  matematica: 'Matemática',
  simulacao: 'Simulação',
  ordenacao: 'Ordenação',
  recursao: 'Recursão',
  grafos: 'Grafos',
  'programacao-dinamica': 'Programação dinâmica',
} as const;
export type Tag = keyof typeof TAGS;
export const TagSchema = z.enum(Object.keys(TAGS) as [Tag, ...Tag[]]);

export const CORRECOES = ['saida', 'teste-de-mesa', 'tabela-verdade', 'estado', 'dom', 'git', 'sql', 'riscv', 'expressao', 'circuito', 'fsm', 'verilog', 'simulacao', 'medidas', 'arduino', 'robo'] as const;
export type Correcao = (typeof CORRECOES)[number];

const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use só letras minúsculas, números e hífens');

export const CasoTesteSchema = z.strictObject({
  /** stdin do programa. */
  entrada: Texto.default(''),
  /** stdout esperado (comparado sem ligar para espaços no fim das linhas e quebras de linha finais). */
  saida: Texto,
  /** Casos ocultos só rodam no "Enviar" e não mostram entrada nem saída. */
  oculto: z.boolean().default(false),
});
export type CasoTeste = z.infer<typeof CasoTesteSchema>;

const PorLinguagem = z.partialRecord(LinguagemSchema, Texto);

/**
 * Verificação de um exercício Web (correção "dom"): corpo de uma função assíncrona que roda dentro da
 * página do aluno, depois de ela carregar, com os ajudantes de src/runners/web-nucleo.ts ($, $$, afirmar,
 * texto, estilo, clicar, digitar, tecla, enviar, esperar, esperarAte, saida). Cada uma roda numa página nova.
 * Na correção "git", o corpo olha o repositório com os ajudantes de src/git/verificar.ts (commits, ramoAtual…).
 */
export const VerificacaoSchema = z.strictObject({
  /** O que é conferido, do jeito que o aluno lê ("Existe um <form> com 2 campos"). */
  descricao: z.string().min(1),
  codigo: Texto,
  /** Largura da janela em px (responsividade); padrão 800. */
  largura: z.number().int().min(280).max(1600).optional(),
  /** Ocultas só rodam no "Enviar" e não mostram a descrição. */
  oculto: z.boolean().default(false),
});
export type Verificacao = z.infer<typeof VerificacaoSchema>;

/** Valor esperado no simulador DE0-CV: número, "0x3FD", "0b00_0000_0101" (com ? = não importa) ou decimal em texto. */
const ValorDe0 = z.union([z.number().int().min(0), z.string().regex(/^(0x[0-9a-f_]+|0b[01?x_]+|\d+)$/i, 'use um número, "0x…" ou "0b…"')]);

/**
 * Vetor de teste da correção "verilog" (o formato do comando rodarVetores do simulador DE0-CV: docs/EMBED.md de lá):
 * aplica as entradas, avança `ciclos` ciclos do CLOCK_50 e confere LEDR, HEX e sinais internos.
 */
export const VetorSchema = z.strictObject({
  nome: z.string().min(1).optional(),
  entradas: z.record(z.string().regex(/^[A-Za-z_]\w*$/), z.number().int().min(0)).optional(),
  ciclos: z.number().int().min(0).max(2_000_000_000).optional(),
  esperado: z.strictObject({
    LEDR: ValorDe0.optional(),
    /** Texto lido da direita para a esquerda ("0042": HEX3..HEX0) ou lista [HEX0, HEX1…]. */
    HEX: z.union([z.string().regex(/^[0-9a-fA-F? -]{1,6}$/), z.array(z.union([z.string().length(1), z.number().int(), z.null()])).max(6)]).optional(),
    sinais: z.record(z.string().min(1), ValorDe0).optional(),
  }),
  oculto: z.boolean().optional(),
});

/** Módulos prontos que o código JavaScript pode importar: "./nome.js" → código. */
const Modulos = z.record(z.string().regex(/^\.\/[\w-]+\.js$/, 'use "./nome.js"'), Texto);

export const ExercicioSchema = z
  .strictObject({
    id: Slug,
    titulo: z.string().min(1),
    /** Markdown. */
    enunciado: Texto,
    dificuldade: DificuldadeSchema,
    /** Nas correções especiais (teste de mesa, tabela-verdade) não há código: fica ["pseudocodigo"]. */
    linguagens: z.array(LinguagemSchema).min(1).default(['pseudocodigo']),
    /** Assuntos (obrigatório nos problemas gerais; a primeira tag faz o papel do tópico nas estatísticas). */
    tags: z.array(TagSchema).default([]),
    codigoInicial: PorLinguagem.default({}),
    testes: z.array(CasoTesteSchema).default([]),
    /** Mostradas uma por vez, na ordem. */
    dicas: z.array(Texto).default([]),
    /** Solução de referência (uma por linguagem permitida). */
    solucao: PorLinguagem.default({}),
    /** A solução libera ao acertar ou depois de tantas submissões erradas. */
    tentativasParaSolucao: z.number().int().min(0).default(3),
    tempoLimiteMs: z.number().int().positive().max(30_000).default(5000),
    /**
     * Tipo de correção: "saida" (roda o código e compara a saída), "teste-de-mesa" (o aluno preenche a
     * tabela de execução de `algoritmo` com `entrada`) ou "tabela-verdade" (o aluno completa a tabela de
     * `expressao`) ou "estado" (qual o estado da `visualizacao` depois de cada marco das `perguntas`).
     * Os especiais não usam testes nem solução: a resposta é calculada. "dom" (Web) tem solução, mas no lugar
     * dos testes tem `verificacoes` do DOM da página.
     */
    correcao: z.enum(CORRECOES).default('saida'),
    /** dom e git: as verificações da página ou do repositório (no lugar dos testes de entrada e saída). */
    verificacoes: z.array(VerificacaoSchema).min(1).optional(),
    /** git: comandos que montam o repositório antes de o aluno começar (o aluno não os vê). */
    preparacao: Texto.optional(),
    /** git: a pasta do repositório que as verificações olham (padrão ~/projeto). */
    pasta: z.string().regex(/^~(\/[\w.-]+)*$/, 'use um caminho como "~/projeto"').optional(),
    /** JavaScript e HTML: módulos prontos que o código pode importar (mostrados no enunciado). */
    modulos: Modulos.optional(),
    /** sql: banco de exemplo (content/bancos/<banco>.sql) onde a consulta roda; sem ele, o banco começa vazio. */
    banco: Slug.optional(),
    /**
     * sql: consulta que roda depois do código do aluno e da solução (exercícios de INSERT/UPDATE/CREATE…).
     * riscv: o que a correção compara no estado final (src/riscv/nucleo.ts, lerConferir): "a0 soma vetor:5 saida leds".
     */
    conferir: Texto.optional(),
    /**
     * sql: SQL que muda os dados do banco; cada uma vira um caso oculto (pega a consulta que só serve para os dados do exemplo).
     * riscv: linhas "nome = valor" que mudam o estado antes de rodar (registradores, rótulos do .data, sw, key, entrada).
     */
    variacoes: z.array(Texto).min(1).optional(),
    /** verilog: os vetores de teste, rodados em sequência no simulador DE0-CV (os ocultos no fim, só no envio). */
    vetores: z.array(VetorSchema).min(1).optional(),
    /** expressao: a função ("m(1,3,5) d(7)" ou uma expressão como "A'B + AC"). */
    funcao: z.string().min(1).optional(),
    /** expressao: os nomes das entradas, do bit mais significativo ao menos (padrão: A, B, C…). */
    variaveis: z.array(z.string().regex(/^[A-Z]\d*$/, 'use uma letra maiúscula (e dígitos)')).min(1).max(4).optional(),
    /** expressao: exige a soma de produtos mínima (padrão: sim); false aceita qualquer expressão equivalente. */
    minimizar: z.boolean().optional(),
    /** circuito: as portas que o aluno pode usar (padrão: todas). */
    portas: z.array(z.enum(['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor'])).min(1).optional(),
    /** circuito: número máximo de portas. */
    maxPortas: z.number().int().positive().optional(),
    /** teste-de-mesa: o programa em pseudocódigo. */
    algoritmo: Texto.optional(),
    /** teste-de-mesa: a entrada (stdin) do programa; estado: a entrada da visualização (como na cerca ```entrada). */
    entrada: Texto.optional(),
    /** teste-de-mesa: variáveis acompanhadas (e "condição"/"saída"); padrão: todas. */
    colunas: z.array(z.string().min(1)).optional(),
    /** tabela-verdade: a expressão (e, ou, nao, xou, ->, <->). */
    expressao: z.string().min(1).optional(),
    /** estado: id da visualização (src/visualizacao/registro.ts). */
    visualizacao: z.string().regex(/^[a-z0-9-]+$/).optional(),
    /** estado: as perguntas, uma por marco do gerador ("passada 2"); `campo` pergunta uma variável. */
    perguntas: z.array(z.object({
      /** estado: o marco do gerador. */
      marco: z.string().min(1).optional(),
      campo: z.string().min(1).optional(),
      desenho: z.number().int().min(0).optional(),
      texto: z.string().min(1).optional(),
    }).strict()).min(1).optional(),
    /**
     * simulacao: o simulador da AOC que calcula as respostas (src/organizacao/perguntas.ts). A `entrada` é o programa
     * RISC-V (datapath, pipeline e cache com fonte "programa") ou os endereços (cache); `perguntas` pedem um `campo`.
     */
    simulador: z.enum(['datapath', 'pipeline', 'cache', 'desempenho', 'circuito', 'cores', 'protoboard']).optional(),
    /** simulacao: as opções do simulador (forwarding, predicao, tamanho, bloco, vias, mix, fracao…). */
    opcoes: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
    /**
     * medidas: o que a correção mede no circuito do aluno (src/eletronica/medidas.ts): "I(LED1) mA" entre `min` e
     * `max`, ou perto de `valor` (`tolerancia` relativa, padrão 2%), na unidade da medida.
     */
    medidas: z.array(z.strictObject({
      medida: z.string().min(1),
      min: z.number().optional(),
      max: z.number().optional(),
      valor: z.number().optional(),
      tolerancia: z.number().positive().max(1).optional(),
      texto: z.string().min(1).optional(),
    })).min(1).optional(),
    /** medidas: peças do enunciado que precisam continuar iguais (nomes separados por espaço, como na solução). */
    pecas: z.string().optional(),
    /**
     * arduino: os cenários da correção (src/arduino/correcao.ts). Cada um é um roteiro de entradas (src/arduino/roteiro.ts:
     * "duracao=3s; 1000 D2=0; A0=700; serial=42") rodado no sketch do aluno e na solução; os ocultos só no envio.
     */
    cenarios: z.array(z.strictObject({ nome: z.string().min(1).optional(), roteiro: Texto.optional(), oculto: z.boolean().optional() })).min(1).optional(),
    /** arduino: o que comparar ("pinos serial", "D13", "lcd", "servo", "tom"); padrão "pinos serial". */
    observar: z.string().regex(/^(pinos|serial|lcd|servo|tom|[DA]?\d{1,2})(\s+(pinos|serial|lcd|servo|tom|[DA]?\d{1,2}))*$/, 'use pinos, serial, lcd, servo, tom ou pinos como D13 e A0').optional(),
    /** robo: as arenas (texto de src/robotica/arena.ts, com os objetivos); as ocultas só rodam no envio. */
    arenas: z.array(z.strictObject({ nome: z.string().min(1).optional(), arena: Texto, oculto: z.boolean().optional() })).min(1).optional(),
    /** arduino: componentes ligados à placa na tela (src/arduino/componentes.ts): "led D13; botao D2; pot A0". */
    componentes: Texto.optional(),
  })
  .superRefine((ex, ctx) => {
    const erro = (campo: string, message: string) => ctx.addIssue({ code: 'custom', path: [campo], message });
    // Vários arquivos (src/conteudo/arquivos.ts): nomes únicos e extensões da linguagem.
    for (const campo of ['codigoInicial', 'solucao'] as const) {
      for (const [l, codigo] of Object.entries(ex[campo])) {
        const pacote = separarArquivos(codigo);
        if (!pacote) continue;
        const ext = EXTENSOES_PACOTE[l];
        if (!ext) erro(campo, `${l} não aceita vários arquivos`);
        else for (const p of problemasDoPacote(pacote, ext)) erro(campo, `${l}: ${p}`);
      }
    }
    if (ex.correcao !== 'verilog' && ex.vetores) erro('vetores', '"vetores" só vale na correção "verilog"');
    for (const c of ['cenarios', 'observar'] as const) if (ex.correcao !== 'arduino' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "arduino"`);
    if (ex.componentes !== undefined && !ex.linguagens.includes('arduino')) erro('componentes', '"componentes" só vale em exercícios de Arduino');
    if (ex.correcao !== 'robo' && ex.arenas !== undefined) erro('arenas', '"arenas" só vale na correção "robo"');
    if (ex.correcao === 'robo') {
      // O sketch dirige o robô em cada arena e a correção confere os objetivos dela; a solução só precisa cumpri-los.
      if (ex.linguagens.join() !== 'arduino') erro('linguagens', 'exercícios de robô são em ["arduino"]');
      if (ex.solucao.arduino === undefined) erro('solucao', 'falta a solução em arduino');
      if (ex.testes.length) erro('testes', 'exercícios de robô usam "arenas", não "testes"');
      if (!ex.arenas) erro('arenas', 'faltam as arenas');
      else if (!ex.arenas.some((a) => !a.oculto)) erro('arenas', 'precisa de pelo menos uma arena visível');
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos', 'conferir', 'variacoes', 'cenarios', 'observar', 'componentes'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "robo"`);
      }
      return;
    }
    if (ex.correcao === 'arduino') {
      // A solução de referência é a fonte da verdade: os dois sketches rodam em cada cenário e as placas são comparadas.
      if (ex.linguagens.join() !== 'arduino') erro('linguagens', 'exercícios de arduino são em ["arduino"]');
      if (ex.solucao.arduino === undefined) erro('solucao', 'falta a solução em arduino');
      if (ex.testes.length) erro('testes', 'exercícios de arduino usam "cenarios", não "testes"');
      if (!ex.cenarios) erro('cenarios', 'faltam os cenários');
      else if (!ex.cenarios.some((c) => !c.oculto)) erro('cenarios', 'precisa de pelo menos um cenário visível');
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos', 'conferir', 'variacoes'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "arduino"`);
      }
      return;
    }
    for (const c of ['simulador', 'opcoes'] as const) if (ex.correcao !== 'simulacao' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "simulacao"`);
    for (const c of ['medidas', 'pecas'] as const) if (ex.correcao !== 'medidas' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "medidas"`);
    if (ex.correcao === 'medidas') {
      // O aluno monta o circuito e a correção mede (a solução de referência só precisa passar nas medidas).
      if (ex.linguagens.join() !== 'circuito') erro('linguagens', 'exercícios de medidas são em ["circuito"]');
      if (ex.solucao.circuito === undefined) erro('solucao', 'falta a solução (o circuito)');
      if (!ex.medidas) erro('medidas', 'faltam as medidas');
      for (const m of ex.medidas ?? []) {
        if (m.valor === undefined && m.min === undefined && m.max === undefined) erro('medidas', `"${m.medida}": diga "valor" ou "min"/"max"`);
        if (m.valor !== undefined && (m.min !== undefined || m.max !== undefined)) erro('medidas', `"${m.medida}": use "valor" ou "min"/"max", não os dois`);
      }
      if (ex.testes.length) erro('testes', 'exercícios de medidas não têm testes');
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos', 'conferir', 'variacoes'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "medidas"`);
      }
      return;
    }
    if (ex.correcao === 'estado' && ex.perguntas?.some((q) => !q.marco)) erro('perguntas', 'cada pergunta de estado precisa do "marco"');
    if (ex.correcao === 'simulacao') {
      // A simulação é a fonte da verdade: não há testes nem solução (a resposta é calculada).
      if (!ex.simulador) erro('simulador', 'diga qual simulador calcula as respostas');
      if (!ex.perguntas) erro('perguntas', 'faltam as perguntas');
      else if (ex.perguntas.some((q) => !q.campo || q.marco !== undefined || q.desenho !== undefined)) erro('perguntas', 'nas perguntas de simulação use só "campo" e "texto"');
      const eletronica = ex.simulador === 'circuito' || ex.simulador === 'cores' || ex.simulador === 'protoboard';
      if (ex.simulador !== 'desempenho' && ex.simulador !== 'protoboard' && !ex.entrada) erro('entrada', 'falta a entrada (o programa, os endereços, o circuito ou as cores)');
      const lang = eletronica ? 'circuito' : 'riscv';
      if (ex.linguagens.join() !== lang) erro('linguagens', `exercícios de simulacao com o simulador ${ex.simulador} são em ["${lang}"]`);
      if (ex.testes.length) erro('testes', 'exercícios de simulacao não têm testes');
      if (Object.keys(ex.solucao).length) erro('solucao', 'exercícios de simulacao não têm solução (a resposta é calculada)');
      for (const c of ['verificacoes', 'algoritmo', 'colunas', 'expressao', 'visualizacao', 'modulos', 'conferir', 'variacoes'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "simulacao"`);
      }
      return;
    }
    if (ex.correcao === 'verilog') {
      if (ex.linguagens.join() !== 'verilog') erro('linguagens', 'exercícios de verilog são em ["verilog"]');
      if (ex.solucao.verilog === undefined) erro('solucao', 'falta a solução em verilog');
      if (ex.testes.length) erro('testes', 'exercícios de verilog usam "vetores", não "testes"');
      if (!ex.vetores?.length) erro('vetores', 'faltam os vetores de teste');
      else {
        if (ex.vetores[0]!.oculto) erro('vetores', 'o primeiro vetor precisa ser visível');
        const i = ex.vetores.findIndex((v) => v.oculto);
        if (i >= 0 && ex.vetores.slice(i).some((v) => !v.oculto)) erro('vetores', 'os vetores ocultos ficam no fim (eles continuam a sequência dos visíveis)');
      }
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos', 'conferir', 'variacoes'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "verilog"`);
      }
      return;
    }
    if (ex.correcao !== 'dom' && ex.correcao !== 'git' && ex.verificacoes) erro('verificacoes', '"verificacoes" só vale nas correções "dom" e "git"');
    for (const c of ['preparacao', 'pasta'] as const) if (ex.correcao !== 'git' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "git"`);
    if (ex.correcao !== 'sql' && ex.banco !== undefined) erro('banco', '"banco" só vale na correção "sql"');
    for (const c of ['conferir', 'variacoes'] as const) if (ex.correcao !== 'sql' && ex.correcao !== 'riscv' && ex[c] !== undefined) erro(c, `"${c}" só vale nas correções "sql" e "riscv"`);
    for (const c of ['funcao', 'variaveis', 'minimizar'] as const) if (ex.correcao !== 'expressao' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "expressao"`);
    for (const c of ['portas', 'maxPortas'] as const) if (ex.correcao !== 'circuito' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "circuito"`);
    if (ex.correcao === 'riscv' || ex.correcao === 'expressao' || ex.correcao === 'circuito' || ex.correcao === 'fsm') {
      // AOC: a solução de referência é a fonte da verdade (o estado final, o circuito, a máquina); não há testes.
      const lang = ex.correcao === 'riscv' ? 'riscv' : 'digital';
      if (ex.linguagens.join() !== lang) erro('linguagens', `exercícios de ${ex.correcao} são em ["${lang}"]`);
      if (ex.solucao[lang] === undefined) erro('solucao', `falta a solução em ${lang}`);
      if (ex.testes.length) erro('testes', `exercícios de ${ex.correcao} não têm testes`);
      if (ex.correcao === 'riscv' && !ex.conferir) erro('conferir', 'diga o que conferir no estado final ("a0 soma vetor:5")');
      if (ex.correcao === 'expressao' && !ex.funcao) erro('funcao', 'falta a função');
      if (ex.correcao === 'circuito' && ex.codigoInicial.digital === undefined) erro('codigoInicial', 'o circuito inicial precisa das entradas e saídas');
      if (ex.entrada !== undefined && ex.correcao !== 'riscv') erro('entrada', `"entrada" não vale na correção "${ex.correcao}"`);
      for (const c of ['verificacoes', 'algoritmo', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "${ex.correcao}"`);
      }
      return;
    }
    if (ex.correcao === 'sql') {
      if (ex.linguagens.join() !== 'sql') erro('linguagens', 'exercícios de sql são em ["sql"]');
      if (ex.solucao.sql === undefined) erro('solucao', 'falta a solução em sql');
      if (ex.testes.length) erro('testes', 'exercícios de sql comparam com a solução: use "variacoes", não "testes"');
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "sql"`);
      }
      return;
    }
    if (ex.correcao === 'git') {
      if (!ex.verificacoes) erro('verificacoes', 'faltam as verificações');
      else if (!ex.verificacoes.some((v) => !v.oculto)) erro('verificacoes', 'precisa de pelo menos uma verificação visível');
      if (ex.verificacoes?.some((v) => v.largura !== undefined)) erro('verificacoes', '"largura" só vale na correção "dom"');
      if (ex.testes.length) erro('testes', 'exercícios de git usam "verificacoes", não "testes"');
      if (ex.linguagens.join() !== 'git') erro('linguagens', 'exercícios de git são em ["git"]');
      if (ex.solucao.git === undefined) erro('solucao', 'falta a solução (os comandos) em git');
      if (Object.keys(ex.codigoInicial).length) erro('codigoInicial', 'exercícios de git não têm código inicial (use "preparacao")');
      for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "git"`);
      }
      return;
    }
    if (ex.modulos && !ex.linguagens.every((l) => l === 'javascript' || l === 'html')) erro('modulos', '"modulos" só vale em JavaScript e HTML');
    if (ex.correcao === 'dom') {
      if (!ex.verificacoes) erro('verificacoes', 'faltam as verificações');
      else if (!ex.verificacoes.some((v) => !v.oculto)) erro('verificacoes', 'precisa de pelo menos uma verificação visível');
      if (ex.testes.length) erro('testes', 'exercícios de dom usam "verificacoes", não "testes"');
      if (ex.linguagens.join() !== 'html') erro('linguagens', 'exercícios de dom são em ["html"]');
      if (ex.solucao.html === undefined) erro('solucao', 'falta a solução em html');
      for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "dom"`);
      }
      return;
    }
    if (ex.correcao !== 'saida') {
      if (ex.testes.length) erro('testes', `exercícios de ${ex.correcao} não têm testes`);
      if (Object.keys(ex.solucao).length) erro('solucao', `exercícios de ${ex.correcao} não têm solução (a resposta é calculada)`);
      if (ex.correcao === 'teste-de-mesa' && !ex.algoritmo) erro('algoritmo', 'falta o programa do teste de mesa');
      if (ex.correcao === 'tabela-verdade' && !ex.expressao) erro('expressao', 'falta a expressão');
      if (ex.correcao === 'estado' && !ex.visualizacao) erro('visualizacao', 'falta o id da visualização');
      if (ex.correcao === 'estado' && !ex.perguntas) erro('perguntas', 'faltam as perguntas');
      for (const c of ['algoritmo', 'colunas'] as const) {
        if (ex.correcao !== 'teste-de-mesa' && ex[c] !== undefined) erro(c, `"${c}" só vale no teste de mesa`);
      }
      if (ex.entrada !== undefined && ex.correcao === 'tabela-verdade') erro('entrada', '"entrada" não vale na tabela-verdade');
      if (ex.correcao !== 'tabela-verdade' && ex.expressao !== undefined) erro('expressao', '"expressao" só vale na tabela-verdade');
      for (const c of ['visualizacao', 'perguntas'] as const) {
        if (ex.correcao !== 'estado' && ex[c] !== undefined) erro(c, `"${c}" só vale nos exercícios de estado`);
      }
      return;
    }
    for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas'] as const) {
      if (ex[c] !== undefined) erro(c, `"${c}" só vale nas correções especiais`);
    }
    if (!ex.testes.some((t) => !t.oculto)) {
      ctx.addIssue({ code: 'custom', path: ['testes'], message: 'precisa de pelo menos um caso visível' });
    }
    for (const l of ex.linguagens) {
      if (ex.solucao[l] === undefined) ctx.addIssue({ code: 'custom', path: ['solucao', l], message: `falta a solução em ${l}` });
    }
    for (const campo of ['solucao', 'codigoInicial'] as const) {
      for (const l of Object.keys(ex[campo]) as Linguagem[]) {
        if (!ex.linguagens.includes(l)) ctx.addIssue({ code: 'custom', path: [campo, l], message: `${l} não está em "linguagens"` });
      }
    }
  });
export type Exercicio = z.infer<typeof ExercicioSchema>;

/** content/.../<tópico>/exercicios.json */
export const ArquivoExerciciosSchema = z.strictObject({
  $schema: z.string().optional(),
  exercicios: z.array(ExercicioSchema).min(1),
});

export const TopicoSchema = z.strictObject({
  /** Nome da pasta do tópico: número de ordem + slug (ex.: "03-condicionais"). */
  pasta: z.string().regex(/^\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/, 'use o formato "03-nome-do-topico"'),
  titulo: z.string().min(1),
  resumo: z.string().min(1),
  /** Guia só de leitura (sem exercicios.json): a estação conta como completa quando a teoria é lida. */
  guia: z.boolean().optional(),
});
export type TopicoInfo = z.infer<typeof TopicoSchema>;

/** content/.../<trilha>/trilha.json */
export const TrilhaSchema = z.strictObject({
  $schema: z.string().optional(),
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  /** Linguagem padrão dos blocos de código da teoria. */
  linguagem: LinguagemSchema,
  topicos: z.array(TopicoSchema).min(1),
});
export type TrilhaConteudo = z.infer<typeof TrilhaSchema>;

/**
 * Chamado do Modo Carreira (content/carreira/chamados.json): o e-mail de um cliente fictício que embrulha um
 * exercício que já existe. Resolver o chamado é resolver o exercício (mesma submissão, mesmo progresso).
 */
export const ChamadoSchema = z.strictObject({
  id: Slug,
  /**
   * O que o chamado pede. Hoje só "problema" (um problema geral). A Fase 21 acrescenta aqui o "pentest"
   * (um desafio da trilha de Segurança) e o setor do chamado; o resto da carreira não precisa mudar.
   */
  tipo: z.literal('problema'),
  /** Id do problema geral (content/problemas/problemas.json). */
  problema: Slug,
  /** Quem escreveu (pessoa fictícia). */
  de: z.string().min(1),
  /** Empresa fictícia do cliente. */
  empresa: z.string().min(1),
  assunto: z.string().min(1),
  /** Data e hora do e-mail, no ano de 2010 do Modo Carreira ("2010-03-15T09:12"). */
  chegada: z.string().regex(/^2010-\d{2}-\d{2}T\d{2}:\d{2}$/, 'use o formato "2010-03-15T09:12"'),
  /** Corpo do e-mail em Markdown (o enunciado completo aparece ao atender). */
  mensagem: Texto,
});
export type Chamado = z.infer<typeof ChamadoSchema>;

export const ArquivoChamadosSchema = z.strictObject({
  $schema: z.string().optional(),
  chamados: z.array(ChamadoSchema).min(1),
});

/** "03-condicionais" -> "condicionais" (o id que aparece na URL). */
export function idDoTopico(pasta: string): string {
  return pasta.replace(/^\d+-/, '');
}

/** Mensagem legível com o caminho de cada problema. */
export function formatarErroZod(e: z.ZodError): string {
  return e.issues.map((i) => `  • ${i.path.length ? i.path.join('.') : '(raiz)'}: ${i.message}`).join('\n');
}
