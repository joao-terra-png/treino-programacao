// Circuitos elétricos: o texto que vira rascunho, submissão e solução, e o modelo que o editor desenha e o
// simulador (mna.ts) resolve. Sem DOM: testes e validador usam direto.
//
// Uma peça por linha, com os pontos da grade (x,y); "#" começa um comentário. Os valores aceitam os prefixos do SI
// (p n u µ m k M) e o estilo das peças (4k7 = 4,7 kΩ):
//   W 4,4 10,4               fio
//   G 4,13                   terra (0 V)
//   N Vout 20,4              rótulo de nó (para medir V(Vout))
//   V V1 4,11 4,12 5         fonte DC: + no primeiro ponto
//   F F1 4,11 4,12 5 1k 50   onda quadrada de 0 a 5 V, 1 kHz, 50% do tempo ligada (PWM)
//   R R1 16,4 20,4 220       resistor
//   C C1 a b 100u [5]        capacitor (tensão inicial opcional, + no primeiro ponto)
//   L L1 a b 10m [0]         indutor (corrente inicial opcional)
//   D LED1 a b vermelho      diodo ou LED: anodo no primeiro ponto (diodo, vermelho, amarelo, verde, azul, branco)
//   S S1 a b aberta          chave (aberta ou fechada)
//   P P1 a b 10k 0.5         potenciômetro: cursor na posição 0..1, a 2 pontos do meio (à direita de a → b)
//   Q Q1 x,y [100]           transistor NPN (β): base em x,y, coletor em x+2,y-2, emissor em x+2,y+2

export type TipoPeca = 'W' | 'G' | 'N' | 'V' | 'F' | 'R' | 'C' | 'L' | 'D' | 'S' | 'P' | 'Q';
export interface Ponto { x: number; y: number }

export interface Peca {
  tipo: TipoPeca;
  /** Vazio nos fios e no terra; o texto do rótulo no N. */
  nome: string;
  a: Ponto;
  /** Igual a `a` nas peças de um ponto só (terra, rótulo, transistor). */
  b: Ponto;
  /** Ω, F, H, V (fonte), amplitude (onda), Ω total (potenciômetro), β (transistor). */
  valor: number;
  /** Onda quadrada: frequência (Hz) e fração do período ligada (0..1). */
  freq: number;
  ciclo: number;
  /** Capacitor: tensão inicial; indutor: corrente inicial. */
  inicial: number;
  /** Diodo/LED: 'diodo' ou a cor do LED. */
  modelo: string;
  fechada: boolean;
  /** Potenciômetro: posição do cursor (0 = em a, 1 = em b). */
  posicao: number;
}

export interface Circuito { pecas: Peca[] }

export class ErroCircuitoEletrico extends Error {}

/** Queda de tensão de cada modelo de diodo/LED (modelo de queda constante, o das contas à mão). */
export const MODELOS_DIODO: Record<string, { vf: number; cor: string; nome: string }> = {
  diodo: { vf: 0.7, cor: '', nome: 'diodo' },
  vermelho: { vf: 1.8, cor: '#ff4a3a', nome: 'LED vermelho' },
  amarelo: { vf: 2.0, cor: '#ffd21f', nome: 'LED amarelo' },
  verde: { vf: 2.2, cor: '#2fd14a', nome: 'LED verde' },
  azul: { vf: 3.2, cor: '#3d8bff', nome: 'LED azul' },
  branco: { vf: 3.2, cor: '#f4f8ff', nome: 'LED branco' },
};
export const ehLed = (p: Peca) => p.tipo === 'D' && p.modelo !== 'diodo';
/** Corrente máxima de um LED comum (acima disso, aviso de que queimaria). */
export const LED_MAX = 0.02;

export const NOME_TIPO: Record<TipoPeca, string> = {
  W: 'fio', G: 'terra', N: 'rótulo', V: 'fonte', F: 'onda quadrada', R: 'resistor', C: 'capacitor', L: 'indutor',
  D: 'diodo', S: 'chave', P: 'potenciômetro', Q: 'transistor',
};
/** Unidade do valor principal de cada peça (para ler e escrever). */
export const UNIDADE: Partial<Record<TipoPeca, string>> = { V: 'V', F: 'V', R: 'Ω', C: 'F', L: 'H', P: 'Ω' };

const PREFIXOS: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };

/** "4k7" → 4700, "100u" → 1e-4, "2,2 kΩ" → 2200, "1.5" → 1.5. null se não for um valor. */
export function lerValor(t: string): number | null {
  const s = t.trim().replace(/(Ω|ohms?|V|F|H|A|Hz|R)$/i, '').replace(',', '.').trim();
  const m = /^(-?\d+\.?\d*|-?\.\d+)(e-?\d+)?\s*([pnuµmkKMG])?(\d*)$/.exec(s);
  if (!m) return null;
  if (m[4] && (!m[3] || m[1]!.includes('.') || m[2])) return null;
  const base = Number(m[1]! + (m[4] ? `.${m[4]}` : '') + (m[2] ?? ''));
  return m[3] ? base * PREFIXOS[m[3]]! : base;
}

/** Valor curto para o texto do circuito: 4700 → "4.7k", 1e-4 → "100u". */
export function valorCurto(v: number): string {
  if (v === 0) return '0';
  const tabela: [number, string][] = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'u'], [1e-9, 'n'], [1e-12, 'p']];
  for (const [f, p] of tabela) {
    if (Math.abs(v) >= f * 0.999999) return `${Number((v / f).toPrecision(6))}${p}`;
  }
  return String(v);
}

/** Número para pessoas, em português, com 3 algarismos significativos e prefixo: 0.0136 A → "13,6 mA". */
export function formatar(v: number, unidade: string): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a < 1e-12) return `0 ${unidade}`;
  const tabela: [number, string][] = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  const [f, p] = tabela.find(([f]) => a >= f * 0.9995) ?? [1e-12, 'p'];
  const n = v / f;
  const casas = Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2;
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: casas, useGrouping: false })} ${p}${unidade}`;
}

const NOME = /^[A-Za-z][\w]*$/;
const PONTO = /^(-?\d+),(-?\d+)$/;

const somar = (p: Ponto, dx: number, dy: number): Ponto => ({ x: p.x + dx, y: p.y + dy });
export const chave = (p: Ponto) => `${p.x},${p.y}`;
export const iguais = (p: Ponto, q: Ponto) => p.x === q.x && p.y === q.y;

/** O cursor do potenciômetro: a 2 pontos do meio de a–b, à direita de quem anda de a para b (na tela, y cresce para baixo). */
export function cursor(p: Pick<Peca, 'a' | 'b'>): Ponto {
  const dx = Math.sign(p.b.x - p.a.x), dy = Math.sign(p.b.y - p.a.y);
  return { x: (p.a.x + p.b.x) / 2 - 2 * dy, y: (p.a.y + p.b.y) / 2 + 2 * dx };
}

/** Os terminais da peça, na ordem do modelo (transistor: base, coletor, emissor; potenciômetro: a, b, cursor). */
export function terminais(p: Peca): Ponto[] {
  switch (p.tipo) {
    case 'G': case 'N': return [p.a];
    case 'Q': return [p.a, somar(p.a, 2, -2), somar(p.a, 2, 2)];
    case 'P': return [p.a, p.b, cursor(p)];
    default: return [p.a, p.b];
  }
}

export function novaPeca(tipo: TipoPeca, nome: string, a: Ponto, b: Ponto = a): Peca {
  const valor = { V: 5, F: 5, R: 1000, C: 1e-4, L: 0.01, P: 10000, Q: 100 }[tipo as string] ?? 0;
  return { tipo, nome, a, b, valor, freq: 1000, ciclo: 0.5, inicial: 0, modelo: tipo === 'D' ? 'diodo' : '', fechada: true, posicao: 0.5 };
}

/** Lê o texto do circuito (erros em português com a linha). */
export function lerCircuitoEletrico(texto: string): Circuito {
  const pecas: Peca[] = [];
  const nomes = new Set<string>();
  texto.split('\n').forEach((bruta, i) => {
    const l = bruta.replace(/#.*$/, '').trim();
    if (!l) return;
    const erro = (m: string) => new ErroCircuitoEletrico(`linha ${i + 1}: ${m}`);
    const t = l.split(/\s+/);
    const tipo = t[0]!.toUpperCase() as TipoPeca;
    if (!(tipo in NOME_TIPO)) throw erro(`peça "${t[0]}" desconhecida (use ${Object.keys(NOME_TIPO).join(', ')})`);
    let k = 1;
    let nome = '';
    if (tipo !== 'W' && tipo !== 'G') {
      nome = t[k++] ?? '';
      if (!NOME.test(nome)) throw erro(`falta o nome da peça (ex.: ${tipo === 'N' ? 'N Vout 4,4' : `${tipo} ${tipo}1 …`})`);
      if (nomes.has(nome)) throw erro(`o nome "${nome}" já foi usado`);
      nomes.add(nome);
    }
    const ponto = () => {
      const m = PONTO.exec(t[k] ?? '');
      if (!m) throw erro(`esperava um ponto da grade como 4,10 e veio "${t[k] ?? 'nada'}"`);
      k++;
      return { x: Number(m[1]), y: Number(m[2]) };
    };
    const a = ponto();
    const umPonto = tipo === 'G' || tipo === 'N' || tipo === 'Q';
    const b = umPonto ? a : ponto();
    if (!umPonto && iguais(a, b)) throw erro('os dois pontos da peça são o mesmo');
    const p = novaPeca(tipo, nome, a, b);
    const valor = (padrao?: number, positivo = true) => {
      const s = t[k];
      if (s === undefined) {
        if (padrao === undefined) throw erro(`falta o valor (${UNIDADE[tipo] ?? 'número'})`);
        return padrao;
      }
      k++;
      const v = lerValor(s);
      if (v === null) throw erro(`"${s}" não é um valor (ex.: 220, 4k7, 100u)`);
      if (positivo && !(v > 0)) throw erro(`o valor precisa ser maior que zero`);
      return v;
    };
    switch (tipo) {
      case 'V': p.valor = valor(undefined, false); break;
      case 'F':
        p.valor = valor(); p.freq = valor(1000);
        p.ciclo = valor(50, false) / 100;
        if (p.ciclo < 0 || p.ciclo > 1) throw erro('o ciclo de trabalho vai de 0 a 100 (%)');
        break;
      case 'R': p.valor = valor(); break;
      case 'C': case 'L': p.valor = valor(); p.inicial = valor(0, false); break;
      case 'D': {
        const m = (t[k] ?? 'diodo').toLowerCase();
        if (t[k] !== undefined) k++;
        if (!(m in MODELOS_DIODO)) throw erro(`modelo "${m}" desconhecido (use ${Object.keys(MODELOS_DIODO).join(', ')})`);
        p.modelo = m;
        break;
      }
      case 'S': {
        const e = (t[k] ?? 'fechada').toLowerCase();
        if (t[k] !== undefined) k++;
        if (e !== 'aberta' && e !== 'fechada') throw erro('a chave é "aberta" ou "fechada"');
        p.fechada = e === 'fechada';
        break;
      }
      case 'P': {
        p.valor = valor();
        p.posicao = valor(0.5, false);
        if (p.posicao < 0 || p.posicao > 1) throw erro('a posição do cursor vai de 0 a 1');
        const dx = b.x - a.x, dy = b.y - a.y;
        if ((dx !== 0 && dy !== 0) || (Math.abs(dx + dy) % 2 !== 0) || Math.abs(dx + dy) < 4) {
          throw erro('o potenciômetro fica na horizontal ou na vertical, com um número par de pontos (4 ou mais)');
        }
        break;
      }
      case 'Q': p.valor = valor(100); break;
    }
    if (k < t.length) throw erro(`"${t[k]}" sobrando no fim da linha`);
    pecas.push(p);
  });
  return { pecas };
}

/** O texto de volta (o editor salva assim). */
export function textoDoCircuito(c: Circuito): string {
  return c.pecas.map((p) => {
    const pts = p.tipo === 'G' || p.tipo === 'N' || p.tipo === 'Q' ? chave(p.a) : `${chave(p.a)} ${chave(p.b)}`;
    const cab = [p.tipo, p.nome, pts].filter(Boolean).join(' ');
    switch (p.tipo) {
      case 'V': case 'R': return `${cab} ${valorCurto(p.valor)}`;
      case 'F': return `${cab} ${valorCurto(p.valor)} ${valorCurto(p.freq)} ${Number((p.ciclo * 100).toFixed(4))}`;
      case 'C': case 'L': return `${cab} ${valorCurto(p.valor)}${p.inicial ? ` ${valorCurto(p.inicial)}` : ''}`;
      case 'D': return `${cab} ${p.modelo}`;
      case 'S': return `${cab} ${p.fechada ? 'fechada' : 'aberta'}`;
      case 'P': return `${cab} ${valorCurto(p.valor)} ${Number(p.posicao.toFixed(4))}`;
      case 'Q': return p.valor === 100 ? cab : `${cab} ${valorCurto(p.valor)}`;
      default: return cab;
    }
  }).join('\n') + '\n';
}

/** Próximo nome livre com o prefixo (R1, R2…). */
export function proximoNome(c: Circuito, prefixo: string): string {
  const usados = new Set(c.pecas.map((p) => p.nome));
  let n = 1;
  while (usados.has(`${prefixo}${n}`)) n++;
  return `${prefixo}${n}`;
}
