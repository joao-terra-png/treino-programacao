// Medidas de um circuito ("V(R1)", "I(LED1) mA", "V(C1)@2ms", "Vmed(Vout)"): a correção "medidas" (o aluno monta o
// circuito e a correção mede) e as perguntas dos exercícios "simulacao" com os simuladores circuito, cores e protoboard
// (a resposta é calculada, como na AOC). Puro: tela, testes e validador usam o mesmo.
import type { ResultadoCorrecao, Veredito } from '../conteudo/correcao.ts';
import { formatar, lerCircuitoEletrico, lerValor, NOME_TIPO, type Circuito, type Peca } from './circuito.ts';
import { comercialAcima, coresDoValor, valorDasCores } from './cores.ts';
import { ErroSimulacao, passoPara, resolverDC, Simulacao, simularAte, type Solucao } from './mna.ts';
import { ligados } from './protoboard.ts';

export type Grandeza = 'V' | 'I' | 'P' | 'Vbe' | 'Ib';
const UNIDADE_BASE: Record<Grandeza, string> = { V: 'V', Vbe: 'V', I: 'A', Ib: 'A', P: 'W' };
const NOME_GRANDEZA: Record<Grandeza, string> = { V: 'tensão', Vbe: 'tensão base-emissor', I: 'corrente', Ib: 'corrente de base', P: 'potência' };
const FATOR: Record<string, number> = { '': 1, m: 1e-3, u: 1e-6, 'µ': 1e-6, k: 1e3 };

export interface Pedido {
  grandeza: Grandeza;
  /** Média no tempo (com ondas quadradas). */
  media: boolean;
  nome: string;
  /** Instante (s) do transiente; null = regime permanente (DC). */
  tempo: number | null;
  /** Unidade em que a resposta é dada ("mA") e o fator dela. */
  unidade: string;
  fator: number;
}

/** "I(LED1) mA", "V(C1)@2ms", "Vmed(Vout)". */
export function lerPedido(texto: string): Pedido {
  const m = /^(Vbe|Ib|V|I|P)(med)?\(([A-Za-z]\w*)\)(?:@(\S+))?(?:\s+(\S+))?$/.exec(texto.trim());
  if (!m) throw new Error(`medida "${texto}" não entendida (ex.: V(R1), I(LED1) mA, P(R2), V(C1)@2ms, Vmed(Vout))`);
  const grandeza = m[1] as Grandeza;
  let tempo: number | null = null;
  if (m[4]) {
    tempo = lerValor(m[4].replace(/s$/, ''));
    if (tempo === null || tempo < 0) throw new Error(`instante "${m[4]}" inválido (ex.: @2ms, @0.5s)`);
  }
  if (m[2] && tempo !== null) throw new Error('média e instante juntos não fazem sentido');
  let unidade = UNIDADE_BASE[grandeza], fator = 1;
  if (m[5]) {
    const u = /^(m|u|µ|k)?(V|A|W)$/.exec(m[5]);
    if (!u || u[2] !== UNIDADE_BASE[grandeza]) throw new Error(`unidade "${m[5]}" não serve para ${NOME_GRANDEZA[grandeza]} (use ${UNIDADE_BASE[grandeza]}, m${UNIDADE_BASE[grandeza]}…)`);
    unidade = m[5];
    fator = FATOR[u[1] ?? '']!;
  }
  return { grandeza, media: !!m[2], nome: m[3]!, tempo, unidade, fator };
}

/** Descrição curta para pessoas: "corrente no LED1 (em mA)". */
export function descreverPedido(p: Pedido): string {
  const onde = p.grandeza === 'V' ? `em ${p.nome}` : `no ${p.nome}`;
  const quando = p.tempo !== null ? ` em t = ${formatar(p.tempo, 's')}` : p.media ? ' (média no tempo)' : '';
  return `${NOME_GRANDEZA[p.grandeza]} ${onde}${quando}`;
}

function valorDaSolucao(c: Circuito, s: Solucao, p: Pedido): number {
  const k = c.pecas.findIndex((q) => q.nome === p.nome && q.tipo !== 'N');
  if (k < 0) {
    const rotulo = c.pecas.find((q) => q.tipo === 'N' && q.nome === p.nome);
    if (!rotulo) throw new Error(`o circuito não tem a peça ou o rótulo "${p.nome}"`);
    if (p.grandeza !== 'V') throw new Error(`"${p.nome}" é um rótulo: só dá para medir a tensão (V(${p.nome}))`);
    return s.tensoes.get(`${rotulo.a.x},${rotulo.a.y}`) ?? 0;
  }
  const m = s.medidas[k]!;
  const tipo = c.pecas[k]!.tipo;
  if ((p.grandeza === 'Vbe' || p.grandeza === 'Ib') && tipo !== 'Q') throw new Error(`${p.grandeza} só vale no transistor`);
  switch (p.grandeza) {
    case 'V': return m.v;
    case 'I': return m.i;
    case 'P': return m.p;
    case 'Vbe': return m.vbe ?? 0;
    case 'Ib': return m.ib ?? 0;
  }
}

/** Valor da medida (na unidade do pedido). `memo` guarda as simulações entre medidas do mesmo circuito. */
export function medir(c: Circuito, p: Pedido, memo = new Map<string, unknown>()): number {
  const base = (() => {
    if (p.media) {
      const fontes = c.pecas.filter((q) => q.tipo === 'F');
      if (!fontes.length) return valorDaSolucao(c, memoDe(memo, 'dc', () => resolverDC(c)), p);
      // 100 períodos da onda mais lenta; a média é dos 20 últimos (depois do transiente).
      const T = 1 / Math.min(...fontes.map((q) => q.freq));
      const chaveMemo = `med:${p.grandeza}:${p.nome}`;
      return memoDe(memo, chaveMemo, () => {
        const sim = new Simulacao(c);
        const dt = passoPara(c, 100 * T);
        const passos = Math.round((100 * T) / dt);
        let soma = 0, n = 0;
        for (let k = 0; k < passos; k++) {
          const s = sim.passo(dt);
          if (k >= passos * 0.8) { soma += valorDaSolucao(c, s, p); n++; }
        }
        return soma / n;
      });
    }
    const s = p.tempo === null ? memoDe(memo, 'dc', () => resolverDC(c)) : memoDe(memo, `t:${p.tempo}`, () => simularAte(c, p.tempo!));
    return valorDaSolucao(c, s, p);
  })();
  return base / p.fator;
}

function memoDe<T>(memo: Map<string, unknown>, k: string, fn: () => T): T {
  if (!memo.has(k)) memo.set(k, fn());
  return memo.get(k) as T;
}

/** A análise DC em texto (Laboratório e blocos "executar"): rótulos e as medidas de cada peça. */
export function relatorio(texto: string): string {
  const c = lerCircuitoEletrico(texto);
  const s = resolverDC(c);
  const linhas: string[] = [];
  const rotulos = c.pecas.filter((p) => p.tipo === 'N');
  for (const r of rotulos) linhas.push(`V(${r.nome}) = ${formatar(s.tensoes.get(`${r.a.x},${r.a.y}`) ?? 0, 'V')}`);
  if (rotulos.length) linhas.push('');
  c.pecas.forEach((p, k) => {
    if (p.tipo === 'W' || p.tipo === 'G' || p.tipo === 'N') return;
    const m = s.medidas[k]!;
    const extra = m.estado ? `  (${m.estado})` : '';
    linhas.push(`${p.nome.padEnd(6)} ${formatar(m.v, 'V').padStart(10)} ${formatar(m.i, 'A').padStart(10)} ${formatar(m.p, 'W').padStart(10)}${extra}`);
  });
  if (linhas.length) linhas.splice(rotulos.length ? rotulos.length + 1 : 0, 0, `${'peça'.padEnd(6)} ${'tensão'.padStart(10)} ${'corrente'.padStart(10)} ${'potência'.padStart(10)}`);
  for (const a of s.avisos) linhas.push(`aviso: ${a}`);
  return linhas.join('\n') + '\n';
}

// ---------------------------------------------------------------- correção "medidas"

export interface PedidoMedida { medida: string; min?: number | undefined; max?: number | undefined; valor?: number | undefined; tolerancia?: number | undefined; texto?: string | undefined }
export interface ExMedidas { medidas?: PedidoMedida[] | undefined; pecas?: string | undefined; solucao: Record<string, string> }

/** Faixa aceita: [min, max] na unidade da medida. Valor sem tolerância = 2%. */
export function faixaDe(m: PedidoMedida): [number, number] {
  if (m.valor !== undefined) {
    const d = Math.abs(m.valor) * (m.tolerancia ?? 0.02);
    return [m.valor - d, m.valor + d];
  }
  return [m.min ?? -Infinity, m.max ?? Infinity];
}

const fmt = (v: number, u: string) => {
  // Unidade com prefixo ("mA") → número simples; sem prefixo → formatar escolhe o prefixo.
  if (u.length > 1 && !['W', 'V', 'A'].includes(u)) return `${Number(v.toPrecision(4)).toLocaleString('pt-BR', { useGrouping: false })} ${u}`;
  return formatar(v, u);
};

export function textoDaFaixa(m: PedidoMedida, u: string): string {
  const [a, b] = faixaDe(m);
  if (m.valor !== undefined) return `${fmt(m.valor, u)} ± ${Math.round((m.tolerancia ?? 0.02) * 1000) / 10}%`;
  if (a === -Infinity) return `até ${fmt(b, u)}`;
  if (b === Infinity) return `pelo menos ${fmt(a, u)}`;
  return `de ${fmt(a, u)} a ${fmt(b, u)}`;
}

/** Descrição da peça para as mensagens: "fonte de 9 V", "LED vermelho". */
function descreverPeca(p: Peca): string {
  if (p.tipo === 'D') return p.modelo === 'diodo' ? 'diodo' : `LED ${p.modelo}`;
  const u = { V: 'V', F: 'V', R: 'Ω', C: 'F', L: 'H', P: 'Ω' }[p.tipo as string];
  return u ? `${NOME_TIPO[p.tipo]} de ${formatar(p.valor, u)}` : NOME_TIPO[p.tipo];
}

function mesmaPeca(a: Peca, b: Peca): boolean {
  return a.tipo === b.tipo && a.modelo === b.modelo && Math.abs(a.valor - b.valor) <= Math.abs(b.valor) * 1e-9
    && a.freq === b.freq && a.ciclo === b.ciclo;
}

function caso(indice: number, veredito: Veredito, entrada: string, esperado: string, obtido: string, stderr = '') {
  return { indice, oculto: false, veredito, entrada, esperado, obtido, stderr, timeMs: 0 };
}

const erroDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function corrigirMedidas(ex: ExMedidas, texto: string): ResultadoCorrecao {
  const fim = (casos: ResultadoCorrecao['casos']): ResultadoCorrecao => ({
    veredito: casos.find((c) => c.veredito !== 'aceito')?.veredito ?? 'aceito', casos, naoExecutados: 0, timeMs: 0, diagnostics: [],
  });
  let c: Circuito;
  try { c = lerCircuitoEletrico(texto); } catch (e) {
    return fim([caso(0, 'compile_error', 'O texto do circuito', '', '', erroDe(e))]);
  }
  // As peças do enunciado continuam lá, iguais (não vale trocar a fonte de 9 V por uma de 3 V).
  const sol = lerCircuitoEletrico(ex.solucao.circuito ?? '');
  for (const nome of (ex.pecas ?? '').split(/\s+/).filter(Boolean)) {
    const ref = sol.pecas.find((p) => p.nome === nome)!;
    const sua = c.pecas.find((p) => p.nome === nome);
    if (!sua || !mesmaPeca(sua, ref)) {
      return fim([caso(0, 'resposta_errada', `A peça ${nome}`, descreverPeca(ref), sua ? descreverPeca(sua) : 'não está no circuito',
        `A peça ${nome} (${descreverPeca(ref)}) faz parte do enunciado: deixe-a como estava.`)]);
    }
  }
  const memo = new Map<string, unknown>();
  let dc: Solucao;
  try { dc = memoDe(memo, 'dc', () => resolverDC(c)); } catch (e) {
    return fim([caso(0, 'runtime_error', 'Simular o circuito', '', '', e instanceof ErroSimulacao ? e.message : erroDe(e))]);
  }
  const casos: ResultadoCorrecao['casos'] = [];
  const curto = dc.avisos.find((a) => a.startsWith('Curto'));
  if (curto) casos.push(caso(0, 'resposta_errada', 'Sem curto-circuito', 'nenhum', 'curto', curto));
  for (const m of ex.medidas ?? []) {
    const p = lerPedido(m.medida);
    let v: number;
    try { v = medir(c, p, memo); } catch (e) {
      casos.push(caso(casos.length, 'resposta_errada', m.texto ?? descreverPedido(p), textoDaFaixa(m, p.unidade), '—', erroDe(e)));
      continue;
    }
    const [a, b] = faixaDe(m);
    const ok = v >= a - 1e-12 && v <= b + 1e-12;
    casos.push(caso(casos.length, ok ? 'aceito' : 'resposta_errada', m.texto ?? descreverPedido(p), textoDaFaixa(m, p.unidade), fmt(v, p.unidade)));
  }
  return fim(casos);
}

// ---------------------------------------------------------------- perguntas "simulacao"

export const SIMULADORES_ELETRONICA = ['circuito', 'cores', 'protoboard'] as const;
export type SimuladorEletronica = (typeof SIMULADORES_ELETRONICA)[number];

export interface ExEletronica { simulador?: string | undefined; entrada?: string | undefined; opcoes?: Record<string, string | number | boolean> | undefined }

/** Resposta certa de um campo (lista de valores, como as outras simulações). */
export function campoEletronica(ex: ExEletronica, campo: string, memo: Map<string, unknown>): string[] {
  const entrada = (ex.entrada ?? '').trim();
  switch (ex.simulador) {
    case 'circuito': {
      const c = memoDe(memo, 'circuito', () => lerCircuitoEletrico(entrada));
      return [String(medir(c, lerPedido(campo), memo))];
    }
    case 'cores': {
      // Entrada: as faixas ("marrom preto vermelho ouro") ou um valor ("4k7").
      const valor = lerValor(entrada);
      const r = valor !== null ? { ohms: valor, tolerancia: Number(ex.opcoes?.tolerancia ?? 5) } : valorDasCores(entrada.split(/[\s,]+/));
      const m = /^(resistencia|minimo|maximo|comercial)(?:\s+(k|M)?Ω)?$/.exec(campo);
      if (m) {
        const f = m[2] === 'k' ? 1e3 : m[2] === 'M' ? 1e6 : 1;
        const v = { resistencia: r.ohms, minimo: r.ohms * (1 - r.tolerancia / 100), maximo: r.ohms * (1 + r.tolerancia / 100), comercial: comercialAcima(r.ohms) }[m[1] as 'resistencia'];
        return [String(Number((v / f).toPrecision(10)))];
      }
      if (campo === 'tolerancia') return [String(r.tolerancia)];
      if (campo === 'cores') return coresDoValor(r.ohms, Number(ex.opcoes?.faixas ?? 4) === 5 ? 5 : 4, r.tolerancia);
      break;
    }
    case 'protoboard': {
      const m = /^ligados\s+(\S+)\s+(\S+)$/.exec(campo);
      if (m) return [ligados(m[1]!, m[2]!) ? 'sim' : 'nao'];
      break;
    }
  }
  throw new Error(`campo "${campo}" não existe no simulador ${ex.simulador} (${AJUDA_CAMPOS[ex.simulador as SimuladorEletronica] ?? ''})`);
}

export const AJUDA_CAMPOS: Record<SimuladorEletronica, string> = {
  circuito: 'medidas como V(R1), I(LED1) mA, P(R2) mW, V(C1)@2ms, Vmed(Vout), Vbe(Q1), Ib(Q1) mA',
  cores: 'resistencia, resistencia kΩ, tolerancia, minimo, maximo, comercial, cores',
  protoboard: 'ligados a5 e5',
};
