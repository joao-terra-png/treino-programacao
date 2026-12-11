// Correção "simulacao" (exercícios de datapath, pipeline, cache e desempenho): cada pergunta pede um "campo" que a
// simulação calcula (ciclos, bolhas, acertos, um sinal de controle…), então a simulação é a fonte da verdade, como
// nos exercícios de estado (decisão 25). Puro: usado pela tela, pelos testes e pelo validador.
import { Maquina } from '../riscv/cpu.ts';
import type { Ferramentas } from '../riscv/montador.ts';
import { bitsDoEndereco, CACHE_PADRAO, lerAcessos, simularCache, validarCache, type Acesso, type ConfigCache } from './cache.ts';
import { datapath, NOMES_SINAIS, textoDoSinal, type Datapath } from './datapath.ts';
import { amdahl, cpiMedio, lerMix, limiteAmdahl, tempoCpu } from './desempenho.ts';
import { ciclosMulticiclo, OPCOES_PADRAO, PREDICOES, simularPipeline, type OpcoesPipeline, type Predicao } from './pipeline.ts';
import { rastrear, rastrearMontagem } from './rastro.ts';
import { campoEletronica, SIMULADORES_ELETRONICA, type SimuladorEletronica } from '../eletronica/medidas.ts';

export const SIMULADORES = ['datapath', 'pipeline', 'cache', 'desempenho'] as const;
/** Os da AOC e os de eletrônica (src/eletronica/medidas.ts: circuito, cores, protoboard). */
export type Simulador = (typeof SIMULADORES)[number] | SimuladorEletronica;
export const ehEletronica = (s: string | undefined): s is SimuladorEletronica => (SIMULADORES_ELETRONICA as readonly string[]).includes(s ?? '');
export type Opcoes = Record<string, string | number | boolean>;

/** Campos que cada simulador responde (o validador recusa os outros). "EX 3" = ciclo em que a instrução 3 faz EX. */
export const CAMPOS: Record<(typeof SIMULADORES)[number], string[]> = {
  datapath: [...NOMES_SINAIS, 'sinais', 'imediato', 'alu', 'endereco', 'resultado', 'proximo-pc', 'instrucao'],
  pipeline: ['ciclos', 'cpi', 'instrucoes', 'bolhas', 'bolhas-dados', 'bolhas-controle', 'adiantamentos', 'descartadas',
    'previsoes-erradas', 'ciclos-multiciclo', 'IF n', 'ID n', 'EX n', 'MEM n', 'WB n'],
  cache: ['acertos', 'falhas', 'taxa-acertos', 'taxa-falhas', 'resultados', 'conjuntos', 'tags', 'bits', 'blocos-lidos',
    'escritas-memoria', 'falhas-compulsorias', 'falhas-capacidade', 'falhas-conflito', 'amat'],
  desempenho: ['cpi', 'ciclos', 'tempo', 'tempo-b', 'aceleracao', 'speedup', 'limite'],
};

export interface PerguntaSim { campo?: string | undefined; texto?: string | undefined }
export interface ExSimulacao { simulador?: Simulador | undefined; entrada?: string | undefined; opcoes?: Opcoes | undefined; perguntas?: PerguntaSim[] | undefined }

const num = (o: Opcoes, k: string, padrao?: number): number => {
  const v = o[k];
  if (v === undefined) {
    if (padrao === undefined) throw new Error(`falta a opção "${k}"`);
    return padrao;
  }
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) throw new Error(`a opção "${k}" precisa ser um número`);
  return n;
};

export function opcoesPipeline(o: Opcoes = {}): OpcoesPipeline {
  const predicao = (o.predicao ?? OPCOES_PADRAO.predicao) as Predicao;
  if (!(predicao in PREDICOES)) throw new Error(`predicao "${predicao}" não existe (${Object.keys(PREDICOES).join(', ')})`);
  return { forwarding: o.forwarding === undefined ? OPCOES_PADRAO.forwarding : o.forwarding === true, predicao };
}

export function configCache(o: Opcoes = {}): ConfigCache {
  const c: ConfigCache = {
    tamanho: num(o, 'tamanho', CACHE_PADRAO.tamanho), bloco: num(o, 'bloco', CACHE_PADRAO.bloco),
    vias: o.vias === 'total' ? num(o, 'tamanho', CACHE_PADRAO.tamanho) / num(o, 'bloco', CACHE_PADRAO.bloco) : num(o, 'vias', CACHE_PADRAO.vias),
    substituicao: (o.substituicao ?? CACHE_PADRAO.substituicao) as ConfigCache['substituicao'],
    escrita: (o.escrita ?? CACHE_PADRAO.escrita) as ConfigCache['escrita'],
  };
  if (c.substituicao !== 'LRU' && c.substituicao !== 'FIFO') throw new Error('substituicao é "LRU" ou "FIFO"');
  if (c.escrita !== 'write-back' && c.escrita !== 'write-through') throw new Error('escrita é "write-back" ou "write-through"');
  const erro = validarCache(c);
  if (erro) throw new Error(erro);
  return c;
}

/** Os acessos da cache: a lista de endereços ou, com `fonte: "programa"`, os loads e stores do programa RISC-V. */
export function acessosDe(f: Ferramentas, entrada: string, o: Opcoes = {}): Acesso[] {
  if (o.fonte === 'programa') {
    const r = rastrear(f, entrada);
    if (r.erro) throw new Error(`o programa falhou: ${r.erro}`);
    return r.instrucoes.flatMap((i) => (i.mem ? [{ endereco: i.mem.endereco, escrita: i.mem.escrita }] : []));
  }
  const a = lerAcessos(entrada);
  if (typeof a === 'string') throw new Error(a);
  return a;
}

/** O datapath da instrução número `passo` (1 = primeira executada; padrão: a última). */
export function datapathDoPrograma(f: Ferramentas, codigo: string, passo?: number): Datapath {
  const m = f.montar(codigo);
  if (m.erros.length) throw new Error(`linha ${m.erros[0]!.linha}: ${m.erros[0]!.mensagem}`);
  const n = passo ?? rastrearMontagem(f, m).instrucoes.length;
  if (n < 1) throw new Error('o programa não executa nenhuma instrução');
  const maq = new Maquina(m, '', false);
  for (let k = 1; k < n; k++) {
    const p = maq.passo();
    if (p) throw new Error(`o programa parou antes da instrução ${n}`);
  }
  return datapath(maq.palavra(maq.pc), maq.pc, (r) => maq.reg[r]!, (a, b, s) => maq.ler(a, b, s));
}

const hex = (v: number) => `0x${(v >>> 0).toString(16)}`;

/** Resposta certa de um campo (lista de valores, como nos exercícios de estado). */
export function calcularCampo(ex: ExSimulacao, campo: string, f: Ferramentas, cache = new Map<string, unknown>()): string[] {
  const o = ex.opcoes ?? {};
  const entrada = ex.entrada ?? '';
  const memo = <T>(k: string, fn: () => T): T => {
    if (!cache.has(k)) cache.set(k, fn());
    return cache.get(k) as T;
  };
  if (ehEletronica(ex.simulador)) return campoEletronica(ex, campo, cache);
  switch (ex.simulador) {
    case 'pipeline': {
      const r = memo('rastro', () => rastrear(f, entrada));
      if (r.erro) throw new Error(`o programa falhou: ${r.erro}`);
      if (r.truncado) throw new Error('o programa passou do limite de instruções');
      const p = memo('pipeline', () => simularPipeline(r.instrucoes, opcoesPipeline(o)));
      const est = /^(IF|ID|EX|MEM|WB) (\d+)$/.exec(campo);
      if (est) {
        const k = Number(est[2]) - 1;
        const l = p.linhas.find((x) => x.indice === k && !x.descartada);
        if (!l) throw new Error(`a instrução ${k + 1} não existe (o programa executa ${p.instrucoes})`);
        // O último ciclo no estágio (quando parada, a instrução repete IF/ID).
        let ciclo = -1;
        l.celulas.forEach((c, i) => { if (c.estagio === est[1]) ciclo = l.inicio + i; });
        return [String(ciclo)];
      }
      switch (campo) {
        case 'ciclos': return [String(p.ciclos)];
        case 'cpi': return [String(p.ciclos / p.instrucoes)];
        case 'instrucoes': return [String(p.instrucoes)];
        case 'bolhas': return [String(p.bolhasDados + p.bolhasControle)];
        case 'bolhas-dados': return [String(p.bolhasDados)];
        case 'bolhas-controle': return [String(p.bolhasControle)];
        case 'adiantamentos': return [String(p.adiantamentos.length)];
        case 'descartadas': return [String(p.descartadas)];
        case 'previsoes-erradas': return [String(p.previsoesErradas)];
        case 'ciclos-multiciclo': return [String(ciclosMulticiclo(r.instrucoes))];
      }
      break;
    }
    case 'cache': {
      const c = configCache(o);
      const r = memo('cache', () => simularCache(c, acessosDe(f, entrada, o)));
      const n = r.acessos.length;
      switch (campo) {
        case 'acertos': return [String(r.acertos)];
        case 'falhas': return [String(r.falhas)];
        case 'taxa-acertos': return [String((100 * r.acertos) / n)];
        case 'taxa-falhas': return [String((100 * r.falhas) / n)];
        case 'resultados': return r.acessos.map((a) => (a.acerto ? 'H' : 'M'));
        case 'conjuntos': return r.acessos.map((a) => String(a.conjunto));
        case 'tags': return r.conjuntos.flatMap((vias) => vias.map((v) => (v.valida ? hex(v.tag) : '-')));
        case 'bits': { const b = bitsDoEndereco(c); return [String(b.tag), String(b.indice), String(b.deslocamento)]; }
        case 'blocos-lidos': return [String(r.blocosLidos)];
        case 'escritas-memoria': return [String(r.escritasMemoria)];
        case 'falhas-compulsorias': return [String(r.acessos.filter((a) => a.falha === 'compulsória').length)];
        case 'falhas-capacidade': return [String(r.acessos.filter((a) => a.falha === 'capacidade').length)];
        case 'falhas-conflito': return [String(r.acessos.filter((a) => a.falha === 'conflito').length)];
        case 'amat': return [String(num(o, 'tempoAcerto') + (r.falhas / n) * num(o, 'penalidade'))];
      }
      break;
    }
    case 'datapath': {
      const d = memo('datapath', () => datapathDoPrograma(f, entrada, o.passo === undefined ? undefined : num(o, 'passo')));
      const v = d.valores;
      if (campo === 'sinais') return NOMES_SINAIS.map((s) => textoDoSinal(d.sinais, s)!);
      const s = textoDoSinal(d.sinais, campo);
      if (s !== undefined) return [s];
      const valor = { imediato: v.imm, alu: v.alu, endereco: v.endereco, resultado: v.resultado, 'proximo-pc': v.pcprox }[campo];
      if (campo === 'instrucao') return [d.nome];
      if (valor === null) throw new Error(`"${campo}" não existe na instrução ${d.nome}`);
      if (valor !== undefined) return [String(campo === 'proximo-pc' || campo === 'endereco' ? valor >>> 0 : valor)];
      break;
    }
    case 'desempenho': {
      const mix = typeof o.mix === 'string' ? lerMix(o.mix) : null;
      if (typeof mix === 'string') throw new Error(mix);
      const cpi = mix ? cpiMedio(mix) : num(o, 'cpi', NaN);
      const escala = { s: 1, ms: 1e3, us: 1e6, ns: 1e9 }[String(o.unidade ?? 's')];
      if (escala === undefined) throw new Error('unidade é s, ms, us ou ns');
      const tempo = () => tempoCpu(num(o, 'instrucoes'), cpi, num(o, 'frequencia'));
      const tempoB = () => {
        const mixB = typeof o.mixB === 'string' ? lerMix(o.mixB) : null;
        if (typeof mixB === 'string') throw new Error(mixB);
        const cpiB = mixB ? cpiMedio(mixB) : num(o, 'cpiB', cpi);
        return tempoCpu(num(o, 'instrucoesB', num(o, 'instrucoes')), cpiB, num(o, 'frequenciaB', num(o, 'frequencia')));
      };
      switch (campo) {
        case 'cpi': if (Number.isNaN(cpi)) throw new Error('falta "mix" ou "cpi"'); return [String(cpi)];
        case 'ciclos': return [String(num(o, 'instrucoes') * cpi)];
        case 'tempo': return [String(tempo() * escala)];
        case 'tempo-b': return [String(tempoB() * escala)];
        case 'aceleracao': return [String(tempo() / tempoB())];
        case 'speedup': return [String(amdahl(num(o, 'fracao'), num(o, 'fator')))];
        case 'limite': return [String(limiteAmdahl(num(o, 'fracao')))];
      }
      break;
    }
  }
  throw new Error(`campo "${campo}" não existe no simulador ${ex.simulador} (campos: ${CAMPOS[(ex.simulador ?? 'pipeline') as 'pipeline'].join(', ')})`);
}

export interface RespostasSimulacao { certas: string[][]; rotulos: string[] }

export function respostasSimulacao(ex: ExSimulacao, f: Ferramentas): RespostasSimulacao | { erro: string } {
  try {
    const cache = new Map<string, unknown>();
    const certas = (ex.perguntas ?? []).map((q) => {
      if (!q.campo) throw new Error('pergunta sem "campo"');
      return calcularCampo(ex, q.campo, f, cache);
    });
    return { certas, rotulos: (ex.perguntas ?? []).map((q) => q.texto ?? q.campo ?? '') };
  } catch (e) {
    return { erro: e instanceof Error ? e.message : String(e) };
  }
}

// ---------------------------------------------------------------- comparação

const SINONIMOS: Record<string, string> = { a: 'h', acerto: 'h', hit: 'h', f: 'm', falha: 'm', miss: 'm', sim: '1', nao: '0' };

/** Número de uma resposta: "1,5", "0x1c", "50%", "2.000" não (milhar ambíguo: use 2000). */
export function lerNumeroResposta(t: string): number | null {
  const s = t.trim().replace(/%$/, '').replace(',', '.');
  if (/^-?0x[0-9a-f]+$/i.test(s)) return parseInt(s.replace('-', ''), 16) * (s.startsWith('-') ? -1 : 1);
  if (/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) return Number(s);
  return null;
}

/** Os valores na mesma ordem; números com 1% de tolerância (ou 0,01), textos sem diferenciar maiúsculas. */
export function compararResposta(certa: string[], resposta: string): boolean {
  const vals = resposta.split(/[\s;]+|,(?!\d)/).map((x) => x.trim()).filter(Boolean);
  if (vals.length !== certa.length) return false;
  return certa.every((c, i) => {
    const r = vals[i]!;
    const nc = Number(c), nr = lerNumeroResposta(r);
    if (c !== '' && Number.isFinite(nc) && !/^[A-Za-z]/.test(c)) return nr !== null && Math.abs(nr - nc) <= Math.max(0.01 * Math.abs(nc), 0.01);
    const norm = (x: string) => { const l = x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return SINONIMOS[l] ?? l; };
    return norm(r) === norm(c);
  });
}

/** Resposta certa para mostrar (números com até 3 casas, vírgula). */
export function mostrarCerta(certa: string[]): string {
  return certa.map((c) => {
    const n = Number(c);
    return c !== '' && Number.isFinite(n) && !/^0x/i.test(c) ? n.toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false }) : c;
  }).join(' ');
}

