// Circuitos sequenciais (trilha de AOC): latch SR, flip-flop D, contador e registrador de deslocamento. A linha do
// tempo é uma tabela (sinais × instantes, como um diagrama de formas de onda) que cresce a cada passo; os marcos
// ("entrada 3", "pulso 4") servem aos exercícios "qual o estado depois de…?".
import type { Desenho, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Circuitos sequenciais';

/** Linha do tempo: uma linha por sinal, uma coluna por instante, a coluna atual destacada. */
function linhaDoTempo(sinais: string[], valores: string[][], atual: number): Desenho {
  const n = Math.max(1, ...valores.map((v) => v.length));
  return {
    tipo: 'tabela', titulo: 'Linha do tempo',
    linhas: sinais,
    colunas: Array.from({ length: n }, (_, i) => `t${i}`),
    celulas: valores.map((v) => Array.from({ length: n }, (_, i) => v[i] ?? '')),
    destaques: atual >= 0 ? sinais.map((_, l) => ({ l, c: atual, d: 'atual' as const })) : [],
  };
}

/** "10 00 01" ou "1 0 1 1" → lista de grupos de bits (cada um com `largura` bits). */
function lerBits(texto: string | undefined, largura: number, padrao: string): string[] {
  const t = (texto ?? padrao).trim().split(/[\s,;]+/).filter((x) => new RegExp(`^[01]{${largura}}$`).test(x));
  return (t.length ? t : padrao.split(' ')).slice(0, 16);
}

export const latchSR: Visualizacao = {
  id: 'latch-sr',
  titulo: 'Latch SR',
  resumo: 'Duas portas NOR realimentadas guardam um bit: S liga, R desliga, 00 mantém e 11 é proibido.',
  grupo: GRUPO,
  entrada: { tipo: 'texto', padrao: '10 00 01 00 10 11', rotulo: 'Pares S R', ajuda: 'Pares de bits SR separados por espaço (até 16): 10 liga, 01 desliga, 00 mantém, 11 é proibido.', max: 60 },
  codigos: {
    pseudocodigo: `para cada par (S, R) faca              ⟦le⟧
   se (S = 1) e (R = 0) entao Q <- 1     ⟦set⟧
   senao se (S = 0) e (R = 1) entao Q <- 0 ⟦reset⟧
   senao se (S = 1) e (R = 1) entao Q <- 0 // e Q' também: proibido ⟦proibido⟧
   // S = R = 0: Q não muda              ⟦mantem⟧
fimpara`,
    c: `for (int t = 0; t < n; t++) {          ⟦le⟧
    if (S[t] && !R[t]) q = 1;           ⟦set⟧
    else if (!S[t] && R[t]) q = 0;      ⟦reset⟧
    else if (S[t] && R[t]) q = 0;       ⟦proibido⟧
    /* 00: q não muda */                ⟦mantem⟧
}`,
    python: `for s, r in pares:                      ⟦le⟧
    if s and not r: q = 1               ⟦set⟧
    elif r and not s: q = 0             ⟦reset⟧
    elif s and r: q = 0                 ⟦proibido⟧
    # 00: q não muda                    ⟦mantem⟧`,
    csharp: `foreach (var (s, r) in pares)           ⟦le⟧
{
    if (s && !r) q = 1;                 ⟦set⟧
    else if (r && !s) q = 0;            ⟦reset⟧
    else if (s && r) q = 0;             ⟦proibido⟧
    // 00: q não muda                   ⟦mantem⟧
}`,
  },
  *passos({ texto }) {
    const pares = lerBits(texto, 2, '10 00 01 00 10 11');
    const S: string[] = [], R: string[] = [], Q: string[] = [], Qn: string[] = [];
    let q = 0;
    const passo = (linha: string, explicacao: string, t: number, marco?: string, qn = 1 - q): Passo => ({
      desenhos: [linhaDoTempo(['S', 'R', 'Q', "Q'"], [S, R, Q, Qn], t)],
      linha, explicacao, variaveis: { S: S[t] ?? '-', R: R[t] ?? '-', Q: q, "Q'": qn }, ...(marco ? { marco } : {}),
    });
    yield passo('le', 'O latch começa com Q = 0 (Q\' = 1). Cada coluna é um instante com um par S, R.', -1);
    for (let t = 0; t < pares.length; t++) {
      const [s, r] = [...pares[t]!].map(Number) as [number, number];
      S.push(String(s)); R.push(String(r));
      let linha: string, exp: string, qn: number;
      if (s && !r) { q = 1; qn = 0; linha = 'set'; exp = 'S = 1: a NOR de baixo zera Q\', que volta para a de cima e liga Q. O bit fica guardado (set).'; }
      else if (r && !s) { q = 0; qn = 1; linha = 'reset'; exp = 'R = 1: a NOR de cima zera Q (reset).'; }
      else if (s && r) { q = 0; qn = 0; linha = 'proibido'; exp = 'S = R = 1: as duas NOR dão 0, então Q = Q\' = 0 (não são mais complementares). Por isso 11 é proibido: ao voltar para 00, o resultado depende de qual porta é mais rápida.'; }
      else if (Q.at(-1) === '0' && Qn.at(-1) === '0') {
        qn = 1; linha = 'mantem';
        exp = 'S = R = 0 logo depois de 11: as duas NOR querem ligar ao mesmo tempo e vence a mais rápida (uma "corrida"). No circuito real não dá para prever; aqui supomos que Q fica 0.';
      } else { qn = 1 - q; linha = 'mantem'; exp = `S = R = 0: cada NOR só repete o que vem da outra, então Q continua ${q}. É a memória.`; }
      Q.push(String(q)); Qn.push(String(qn));
      yield passo(linha, exp, t, `entrada ${t + 1}`, qn);
    }
  },
};

export const flipFlopD: Visualizacao = {
  id: 'flip-flop-d',
  titulo: 'Flip-flop D',
  resumo: 'Na borda de subida do clock, Q copia D; entre as bordas, Q não muda, mesmo que D mude.',
  grupo: GRUPO,
  entrada: { tipo: 'texto', padrao: '1 0 0 1 1 0 1', rotulo: 'Valores de D', ajuda: 'O valor de D em cada borda de subida do clock (até 16 bits separados por espaço).', max: 40 },
  codigos: {
    pseudocodigo: `Q <- 0                                  ⟦inicio⟧
para cada borda de subida do clock faca ⟦borda⟧
   Q <- D                               ⟦copia⟧
fimpara`,
    c: `int q = 0;                              ⟦inicio⟧
for (int t = 0; t < n; t++)             ⟦borda⟧
    q = d[t];                           ⟦copia⟧`,
    python: `q = 0                                   ⟦inicio⟧
for d in entradas:                      ⟦borda⟧
    q = d                               ⟦copia⟧`,
    csharp: `int q = 0;                              ⟦inicio⟧
foreach (int d in entradas)             ⟦borda⟧
    q = d;                              ⟦copia⟧`,
  },
  *passos({ texto }) {
    const ds = lerBits(texto, 1, '1 0 0 1 1 0 1');
    const CLK: string[] = [], D: string[] = [], Q: string[] = [];
    let q = 0;
    const passo = (linha: string, explicacao: string, t: number, marco?: string): Passo => ({
      desenhos: [linhaDoTempo(['clock', 'D', 'Q'], [CLK, D, Q], t)],
      linha, explicacao, variaveis: { D: D[t] ?? '-', Q: q }, ...(marco ? { marco } : {}),
    });
    yield passo('inicio', 'O flip-flop começa com Q = 0. Ele só olha D no instante em que o clock sobe (↑).', -1);
    for (let t = 0; t < ds.length; t++) {
      const d = Number(ds[t]);
      CLK.push('↑'); D.push(String(d));
      yield passo('borda', `Borda de subida ${t + 1}: neste instante D = ${d}.`, t);
      const antes = q;
      q = d;
      Q.push(String(q));
      yield passo('copia', q === antes ? `Q copia D: continua ${q}.` : `Q copia D: passa de ${antes} para ${q}.`, t, `borda ${t + 1}`);
    }
  },
};

export const contadorBinario: Visualizacao = {
  id: 'contador-binario',
  titulo: 'Contador binário',
  resumo: 'Flip-flops que somam 1 a cada pulso de clock; ao chegar no módulo, voltam a 0.',
  grupo: GRUPO,
  entrada: {
    tipo: 'numeros', campos: [
      { rotulo: 'Bits', padrao: 3, min: 2, max: 4 },
      { rotulo: 'Pulsos', padrao: 10, min: 1, max: 20 },
      { rotulo: 'Módulo (0 = 2^bits)', padrao: 0, min: 0, max: 16 },
    ],
  },
  codigos: {
    pseudocodigo: `q <- 0                                  ⟦inicio⟧
para p de 1 ate pulsos faca             ⟦pulso⟧
   q <- (q + 1) mod modulo              ⟦soma⟧
fimpara`,
    c: `int q = 0;                              ⟦inicio⟧
for (int p = 1; p <= pulsos; p++)       ⟦pulso⟧
    q = (q + 1) % modulo;               ⟦soma⟧`,
    python: `q = 0                                   ⟦inicio⟧
for p in range(1, pulsos + 1):          ⟦pulso⟧
    q = (q + 1) % modulo                ⟦soma⟧`,
    csharp: `int q = 0;                              ⟦inicio⟧
for (int p = 1; p <= pulsos; p++)       ⟦pulso⟧
    q = (q + 1) % modulo;               ⟦soma⟧`,
  },
  *passos({ numeros = [3, 10, 0] }) {
    const [bits = 3, pulsos = 10, mod0 = 0] = numeros;
    const modulo = mod0 >= 2 && mod0 <= 2 ** bits ? mod0 : 2 ** bits;
    const nomes = Array.from({ length: bits }, (_, i) => `Q${bits - 1 - i}`);
    const linhas: string[][] = [...nomes.map(() => [] as string[]), []];
    let q = 0;
    const registrar = () => {
      nomes.forEach((_, i) => linhas[i]!.push(String((q >> (bits - 1 - i)) & 1)));
      linhas[bits]!.push(String(q));
    };
    const passo = (linha: string, explicacao: string, t: number, marco?: string): Passo => ({
      desenhos: [
        { tipo: 'vetor', titulo: 'Flip-flops', modo: 'caixas', valores: nomes.map((_, i) => (q >> (bits - 1 - i)) & 1), indices: nomes },
        linhaDoTempo([...nomes, 'valor'], linhas, t),
      ],
      linha, explicacao, variaveis: { q, binario: q.toString(2).padStart(bits, '0') }, ...(marco ? { marco } : {}),
    });
    registrar();
    yield passo('inicio', `${bits} flip-flops guardam um número de 0 a ${modulo - 1}${modulo < 2 ** bits ? ` (módulo ${modulo}: depois de ${modulo - 1} volta a 0)` : ''}. Começa em 0.`, 0);
    for (let p = 1; p <= pulsos; p++) {
      const antes = q;
      q = (q + 1) % modulo;
      registrar();
      const mudaram = nomes.filter((_, i) => ((antes ^ q) >> (bits - 1 - i)) & 1);
      yield passo('soma', q === 0
        ? `Pulso ${p}: ${antes} + 1 chegaria a ${antes + 1}, que é o módulo: o contador volta a 0.`
        : `Pulso ${p}: ${antes} → ${q}. Trocaram ${mudaram.join(', ')} (Q0 sempre troca; cada bit troca quando os de baixo eram todos 1).`, p, `pulso ${p}`);
    }
  },
};

export const registradorDeslocamento: Visualizacao = {
  id: 'registrador-deslocamento',
  titulo: 'Registrador de deslocamento',
  resumo: 'Quatro flip-flops D em fila: a cada pulso, cada um pega o bit do vizinho e um bit novo entra pela esquerda.',
  grupo: GRUPO,
  entrada: { tipo: 'texto', padrao: '1 0 1 1 0 0', rotulo: 'Bits que entram', ajuda: 'O bit da entrada serial em cada pulso (até 16 bits separados por espaço).', max: 40 },
  codigos: {
    pseudocodigo: `para cada bit b da entrada faca         ⟦pulso⟧
   saida <- Q[3]                        ⟦sai⟧
   para i de 3 ate 1 passo -1 faca
      Q[i] <- Q[i - 1]                  ⟦desloca⟧
   fimpara
   Q[0] <- b                            ⟦entra⟧
fimpara`,
    c: `for (int t = 0; t < n; t++) {          ⟦pulso⟧
    saida = q[3];                       ⟦sai⟧
    for (int i = 3; i > 0; i--)
        q[i] = q[i - 1];                ⟦desloca⟧
    q[0] = entrada[t];                  ⟦entra⟧
}`,
    python: `for b in entrada:                       ⟦pulso⟧
    saida = q[3]                        ⟦sai⟧
    q[1:] = q[:3]                       ⟦desloca⟧
    q[0] = b                            ⟦entra⟧`,
    csharp: `foreach (int b in entrada)              ⟦pulso⟧
{
    saida = q[3];                       ⟦sai⟧
    for (int i = 3; i > 0; i--)
        q[i] = q[i - 1];                ⟦desloca⟧
    q[0] = b;                           ⟦entra⟧
}`,
  },
  *passos({ texto }) {
    const bits = lerBits(texto, 1, '1 0 1 1 0 0').map(Number);
    const q = [0, 0, 0, 0];
    const linhas: string[][] = [[], [], [], [], []];
    let saida: number | string = '-';
    const registrar = (b: number | string) => { linhas[0]!.push(String(b)); q.forEach((v, i) => linhas[i + 1]!.push(String(v))); };
    const passo = (linha: string, explicacao: string, t: number, destaques: Record<number, 'atual' | 'trocando'> = {}, marco?: string): Passo => ({
      desenhos: [
        { tipo: 'vetor', titulo: 'Registrador', modo: 'caixas', valores: [...q], indices: ['Q0', 'Q1', 'Q2', 'Q3'], destaques },
        linhaDoTempo(['entrada', 'Q0', 'Q1', 'Q2', 'Q3'], linhas, t),
      ],
      linha, explicacao, variaveis: { saida, Q: q.join('') }, ...(marco ? { marco } : {}),
    });
    registrar('-');
    yield passo('pulso', 'O registrador começa zerado. Os bits entram por Q0 e andam uma posição a cada pulso.', 0);
    for (let t = 0; t < bits.length; t++) {
      const b = bits[t]!;
      saida = q[3]!;
      yield passo('sai', `Pulso ${t + 1}: o bit de Q3 (${saida}) sai pela saída serial.`, t, { 3: 'atual' });
      for (let i = 3; i > 0; i--) q[i] = q[i - 1]!;
      yield passo('desloca', 'Cada flip-flop copia o vizinho da esquerda (todos na mesma borda do clock, por isso não se atropelam).', t, { 1: 'trocando', 2: 'trocando', 3: 'trocando' });
      q[0] = b;
      registrar(b);
      yield passo('entra', `O bit ${b} da entrada entra em Q0. Agora Q0..Q3 = ${q.join(' ')}.`, t + 1, { 0: 'atual' }, `pulso ${t + 1}`);
    }
  },
};

export const VISUALIZACOES_SEQUENCIAIS = [latchSR, flipFlopD, contadorBinario, registradorDeslocamento];
