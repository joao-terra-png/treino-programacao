// Simulador RISC-V na página: aba Código (editor) e aba Execução (listagem com endereço, código de máquina e
// breakpoints), registradores com os nomes da ABI, memória (.data e pilha), console das ecalls e a placa dos labs.
// Usado na página #/riscv, no bloco ":::riscv" da teoria e nos exercícios de RISC-V.
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Editor, type EditorHandle } from '../editor/Editor';
import type { Diagnostic } from '../runners/types';
import { ABI, Maquina, type Parada } from './cpu';
import { riscv } from './index';
import { LAYOUT, type Montagem } from './montador';
import { LIMITE_INSTRUCOES } from './nucleo';
import '../styles/aoc.css';

type Base = 'dec' | 'hex' | 'bin';

const hex8 = (v: number) => `0x${(v >>> 0).toString(16).padStart(8, '0')}`;
export function formatar(v: number, base: Base): string {
  if (base === 'hex') return hex8(v);
  if (base === 'bin') return (v >>> 0).toString(2).padStart(32, '0').replace(/(.{8})(?=.)/g, '$1 ');
  return String(v | 0);
}

/** Segmentos acesos (a–g) de cada dígito hexa, como o dec7seg dos labs (aqui ativo em 1 para desenhar). */
const SEGMENTOS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71];
const POS_SEG: [number, number, number, number][] = [
  [3, 0, 10, 2], [13, 2, 2, 10], [13, 14, 2, 10], [3, 24, 10, 2], [1, 14, 2, 10], [1, 2, 2, 10], [3, 12, 10, 2],
];

function Display({ digito }: { digito: number }) {
  const seg = SEGMENTOS[digito & 15]!;
  return (
    <svg viewBox="0 0 16 26" className="rv-hex" aria-hidden>
      {POS_SEG.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={1} className={(seg >> i) & 1 ? 'aceso' : ''} />)}
    </svg>
  );
}

/** LEDR, HEX, SW e KEY nos endereços dos labs (0x104, 0x108, 0x120, 0x110). */
function Placa({ maq, aoMudar }: { maq: Maquina | null; aoMudar: () => void }) {
  const [sw, setSw] = useState(maq?.sw ?? 0);
  const [key, setKey] = useState(maq?.key ?? 0xf);
  useEffect(() => { if (maq) { maq.sw = sw; maq.key = key; } }, [maq, sw, key]);
  const leds = maq?.leds ?? 0, hex = maq?.hex ?? 0;
  return (
    <div className="rv-placa">
      <div className="rv-placa-linha" aria-label={`Displays HEX5 a HEX0: ${hex.toString(16).padStart(6, '0')}`}>
        {[5, 4, 3, 2, 1, 0].map((i) => <Display key={i} digito={(hex >> (4 * i)) & 15} />)}
      </div>
      <div className="rv-placa-linha" aria-label={`LEDs: ${leds.toString(2).padStart(10, '0')}`}>
        {Array.from({ length: 10 }, (_, k) => 9 - k).map((i) => <span key={i} className={`rv-led${(leds >> i) & 1 ? ' aceso' : ''}`} title={`LEDR${i}`} />)}
      </div>
      <div className="rv-placa-linha">
        {Array.from({ length: 10 }, (_, k) => 9 - k).map((i) => (
          <button key={i} className={`rv-chave${(sw >> i) & 1 ? ' ligada' : ''}`} aria-pressed={!!((sw >> i) & 1)} title={`SW${i}`}
            aria-label={`Chave SW${i}`} onClick={() => { setSw((s) => s ^ (1 << i)); aoMudar(); }} />
        ))}
      </div>
      <div className="rv-placa-linha">
        {[3, 2, 1, 0].map((i) => (
          <button key={i} className={`botao pequeno${(key >> i) & 1 ? '' : ' apertado'}`} aria-pressed={!((key >> i) & 1)}
            onClick={() => { setKey((k) => k ^ (1 << i)); aoMudar(); }}>KEY{i}</button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>
        sw em 0x104 acende os LEDs e em 0x108 os displays; lw de 0x120 lê as chaves e de 0x110 os botões (0 = apertado), como nos labs.
      </p>
    </div>
  );
}

function descreverParada(p: Parada | 'limite' | 'breakpoint' | null, maq: Maquina | null): { texto: string; classe: string } {
  if (!maq) return { texto: 'Monte o programa para começar.', classe: 'muted' };
  const linha = maq.m.pcLinha.get(maq.pc);
  const onde = linha ? ` (linha ${linha})` : '';
  if (p === 'breakpoint') return { texto: `Parou no breakpoint${onde}.`, classe: 'aviso' };
  if (p === 'limite') return { texto: `Pausado depois de ${LIMITE_INSTRUCOES.toLocaleString('pt-BR')} instruções: laço infinito?${onde}`, classe: 'aviso' };
  if (p?.tipo === 'ebreak') return { texto: `Parou no ebreak${onde}.`, classe: 'aviso' };
  if (p?.tipo === 'fim') return { texto: `Fim: ${p.motivo}. ${maq.passos} instruções executadas.`, classe: 'ok' };
  if (p?.tipo === 'erro') return { texto: `Erro${onde}: ${p.mensagem}`, classe: 'erro' };
  return { texto: `Pronto para a próxima instrução${onde}. ${maq.passos} executadas.`, classe: 'muted' };
}

interface Props {
  codigoInicial: string;
  entradaInicial?: string;
  aoMudar?: (codigo: string) => void;
  /** Botões a mais na barra (Conferir/Enviar nos exercícios). */
  extras?: ReactNode;
  /** Diagnósticos vindos de fora (a correção), sublinhados no editor. */
  diagnosticos?: Diagnostic[] | undefined;
  rotulo?: string;
  editorRef?: Ref<EditorHandle>;
  /** Teoria: começa na aba de código com menos altura. */
  compacto?: boolean;
}

export function Simulador({ codigoInicial, entradaInicial = '', aoMudar, extras, diagnosticos, rotulo = 'Código RISC-V', editorRef, compacto }: Props) {
  const codigo = useRef(codigoInicial);
  const [aba, setAba] = useState<'codigo' | 'execucao'>('codigo');
  const [maq, setMaq] = useState<Maquina | null>(null);
  const [, setVersao] = useState(0);
  const atualizar = () => setVersao((v) => v + 1);
  const [parada, setParada] = useState<Parada | 'limite' | 'breakpoint' | null>(null);
  const [erros, setErros] = useState<Diagnostic[]>([]);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const [base, setBase] = useState<Base>('dec');
  const [entrada, setEntrada] = useState(entradaInicial);
  const [regiao, setRegiao] = useState<'dados' | 'pilha'>('dados');
  const lista = useRef<HTMLDivElement>(null);

  const montar = (): Maquina | null => {
    const m: Montagem = riscv.montar(codigo.current);
    if (m.erros.length) {
      setErros(m.erros.map((e) => ({ line: Math.max(1, e.linha), col: 1, severity: 'error', message: e.mensagem })));
      setMaq(null);
      setParada(null);
      setAba('codigo');
      return null;
    }
    setErros([]);
    const nova = new Maquina(m, entrada);
    setMaq(nova);
    setParada(null);
    setBreakpoints((b) => new Set([...b].filter((a) => m.pcLinha.has(a))));
    setAba('execucao');
    return nova;
  };

  const executar = () => {
    const m = maq && !maq.parada ? maq : montar();
    if (!m) return;
    setParada(m.rodar(LIMITE_INSTRUCOES, breakpoints, true));
    atualizar();
  };
  const passo = () => {
    if (!maq || maq.parada) { montar(); return; }
    setParada(maq.passo());
    atualizar();
  };
  const voltar = () => { if (maq?.voltar()) { setParada(null); atualizar(); } };
  // Abre o simulador DE0-CV com o programa no processador RV32I do site (src/de0/soc). A aba abre já no clique
  // (senão o navegador bloqueia o pop-up) e recebe o link quando ele fica pronto.
  const [avisoPlaca, setAvisoPlaca] = useState<string[]>([]);
  const naPlaca = async () => {
    const m: Montagem = riscv.montar(codigo.current);
    if (m.erros.length) {
      setErros(m.erros.map((e) => ({ line: Math.max(1, e.linha), col: 1, severity: 'error', message: e.mensagem })));
      setAba('codigo');
      return;
    }
    const janela = window.open('', '_blank');
    try {
      const { linkDoProcessador, avisosDoProcessador } = await import('../de0/processador-navegador');
      setAvisoPlaca(avisosDoProcessador(m));
      const link = await linkDoProcessador(m, codigo.current);
      if (janela) { janela.opener = null; janela.location.href = link; } else window.open(link, '_blank', 'noopener');
    } catch (e) {
      janela?.close();
      setAvisoPlaca([`Não deu para abrir: ${(e as Error).message}`]);
    }
  };
  const reiniciar = () => { if (maq) { const n = new Maquina(maq.m, entrada); n.sw = maq.sw; n.key = maq.key; setMaq(n); setParada(null); } };

  // A linha atual fica à vista na listagem (rolando só a caixa da listagem, não a página).
  useEffect(() => {
    const c = lista.current;
    const atual = c?.querySelector<HTMLElement>('.atual');
    if (!c || !atual) return;
    if (atual.offsetTop < c.scrollTop || atual.offsetTop + atual.offsetHeight > c.scrollTop + c.clientHeight) {
      c.scrollTop = atual.offsetTop - c.clientHeight / 3;
    }
  });

  const instrucoes = useMemo(() => (maq ? [...maq.m.pcLinha.entries()].sort((a, b) => a[0] - b[0]) : []), [maq]);
  const linhasFonte = useMemo(() => codigo.current.split('\n'), [maq]); // eslint-disable-line react-hooks/exhaustive-deps
  const rotuloEm = useMemo(() => {
    const r = new Map<number, string[]>();
    for (const [n, a] of maq?.m.rotulos ?? []) r.set(a, [...(r.get(a) ?? []), n]);
    return r;
  }, [maq]);

  const status = descreverParada(parada ?? maq?.parada ?? null, maq);
  const enderecosMem = (): number[] => {
    if (!maq) return [];
    if (regiao === 'dados') {
      const fim = Math.max(maq.m.fimDados, LAYOUT.data + 32);
      return Array.from({ length: Math.min(256, Math.ceil((fim - LAYOUT.data) / 4)) }, (_, i) => LAYOUT.data + 4 * i);
    }
    const sp = maq.reg[2]! >>> 0;
    const inicio = Math.max(LAYOUT.data, Math.min(sp, LAYOUT.mem - 32) & ~3) - 16;
    return Array.from({ length: Math.min(128, (LAYOUT.mem - inicio) / 4) }, (_, i) => inicio + 4 * i).filter((a) => a < LAYOUT.mem);
  };
  const ascii = (a: number) => Array.from({ length: 4 }, (_, k) => {
    const b = maq!.mem[a + k]!;
    return b >= 32 && b < 127 ? String.fromCharCode(b) : '·';
  }).join('');

  return (
    <div className={`rv-sim${compacto ? ' compacto' : ''}`}>
      <div className="rv-barra linha" role="toolbar" aria-label="Simulador">
        <button className="botao primario pequeno" onClick={executar} title="Monta (se precisar) e roda até o fim ou o próximo breakpoint">▶ Executar</button>
        <button className="botao pequeno" onClick={passo} title="Executa uma instrução">Passo ⤼</button>
        <button className="botao pequeno" onClick={voltar} disabled={!maq?.podeVoltar} title="Desfaz a última instrução">⤺ Voltar</button>
        <button className="botao pequeno" onClick={reiniciar} disabled={!maq} title="Volta ao começo, com a mesma montagem">⟲ Reiniciar</button>
        {extras}
        <button className="botao pequeno" onClick={naPlaca}
          title="Abre o simulador DE0-CV numa aba nova, com este programa num processador RISC-V escrito em SystemVerilog">⛶ Processador da placa</button>
      </div>
      {avisoPlaca.length > 0 && <ul className="rv-avisos-placa">{avisoPlaca.map((a) => <li key={a}>{a}</li>)}</ul>}
      <p className={`rv-status ${status.classe}`} aria-live="polite">{status.texto}</p>

      <div className="rv-grade">
        <div className="rv-esquerda">
          <div className="rv-abas" role="tablist">
            <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Código</button>
            <button role="tab" aria-selected={aba === 'execucao'} onClick={() => (maq ? setAba('execucao') : montar())}>Execução</button>
          </div>
          <div hidden={aba !== 'codigo'}>
            <Editor ref={editorRef} valorInicial={codigoInicial} linguagem="riscv" rotulo={rotulo}
              aoMudar={(c) => { codigo.current = c; aoMudar?.(c); if (maq) { setMaq(null); setParada(null); } }}
              aoRodar={executar} diagnosticos={erros.length ? erros : diagnosticos}
              alturaMin={compacto ? '140px' : '260px'} alturaMax={compacto ? '40vh' : '60vh'} />
          </div>
          {aba === 'execucao' && maq && (
            <div className="rv-listagem" ref={lista} role="table" aria-label="Instruções montadas">
              <div role="row" className="rv-linha cab">
                <span role="columnheader" title="Breakpoint">●</span><span role="columnheader">Endereço</span>
                <span role="columnheader">Código</span><span role="columnheader">Instrução</span><span role="columnheader">Fonte</span>
              </div>
              {instrucoes.map(([a, linha], i) => {
                const w = maq.palavra(a) >>> 0;
                const primeira = instrucoes[i - 1]?.[1] !== linha;
                return (
                  <div key={a} role="row" className={`rv-linha${a === maq.pc ? ' atual' : ''}`}>
                    <span role="cell">
                      <button className={`rv-bp${breakpoints.has(a) ? ' ligado' : ''}`} aria-pressed={breakpoints.has(a)}
                        aria-label={`Breakpoint em ${hex8(a)}`}
                        onClick={() => setBreakpoints((b) => { const n = new Set(b); if (n.has(a)) n.delete(a); else n.add(a); return n; })} />
                    </span>
                    <span role="cell" className="mono">{(rotuloEm.get(a) ?? []).map((r) => <b key={r}>{r}: </b>)}{hex8(a).slice(2)}</span>
                    <span role="cell" className="mono muted">{w.toString(16).padStart(8, '0')}</span>
                    <span role="cell" className="mono">{riscv.desmontar(w, a)}</span>
                    <span role="cell" className="mono muted" title={`linha ${linha}`}>{primeira ? `${linha}: ${linhasFonte[linha - 1]?.trim()}` : ''}</span>
                  </div>
                );
              })}
            </div>
          )}
          <details className="rv-console" open>
            <summary>Console</summary>
            <pre className="saida" aria-label="Saída das ecalls">{maq?.saida || <span className="muted">(a saída das ecalls aparece aqui)</span>}</pre>
            <label className="rv-entrada">
              <span className="rotulo">Entrada (para as ecalls de leitura)</span>
              <textarea rows={2} value={entrada} onChange={(e) => { setEntrada(e.target.value); if (maq) maq.entrada = e.target.value; }} />
            </label>
          </details>
        </div>

        <div className="rv-direita">
          <div className="rv-painel">
            <div className="linha rv-painel-titulo">
              <strong>Registradores</strong>
              <span className="espaco" />
              <span className="muted mono">pc = {hex8(maq?.pc ?? 0)}</span>
              <select aria-label="Base dos valores" value={base} onChange={(e) => setBase(e.target.value as Base)}>
                <option value="dec">decimal</option><option value="hex">hexa</option><option value="bin">binário</option>
              </select>
            </div>
            <div className={`rv-regs base-${base}`}>
              {ABI.map((nome, i) => {
                const v = maq?.reg[i] ?? (i === 2 ? LAYOUT.mem : i === 3 ? LAYOUT.data : 0);
                return (
                  <div key={nome} className={`rv-reg${maq?.mudou.reg === i ? ' mudou' : ''}${v === 0 ? ' zero' : ''}`}>
                    <span className="nome">{nome}<small>x{i}</small></span>
                    <span className="mono valor">{formatar(v, base)}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rv-painel">
            <div className="linha rv-painel-titulo">
              <strong>Memória</strong>
              <span className="espaco" />
              <div className="rv-abas pequenas" role="tablist">
                <button role="tab" aria-selected={regiao === 'dados'} onClick={() => setRegiao('dados')}>.data</button>
                <button role="tab" aria-selected={regiao === 'pilha'} onClick={() => setRegiao('pilha')}>pilha</button>
              </div>
            </div>
            {!maq ? <p className="muted" style={{ fontSize: 13 }}>Monte o programa para ver a memória.</p> : (
              <div className="rv-mem" role="table" aria-label={regiao === 'dados' ? 'Memória a partir de .data' : 'Pilha'}>
                {enderecosMem().map((a) => {
                  const mudou = maq.mudou.mem !== undefined && maq.mudou.mem >= a && maq.mudou.mem < a + 4;
                  const sp = regiao === 'pilha' && (maq.reg[2]! >>> 0) === a;
                  return (
                    <div key={a} role="row" className={`rv-linha-mem${mudou ? ' mudou' : ''}${sp ? ' sp' : ''}`}>
                      <span role="cell" className="mono muted">{hex8(a).slice(6)}</span>
                      <span role="cell" className="rotulo-mem">{sp ? '← sp' : (rotuloEm.get(a) ?? []).join(' ')}</span>
                      <span role="cell" className="mono">{formatar(maq.palavra(a), base)}</span>
                      <span role="cell" className="mono muted">{ascii(a)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <details className="rv-painel">
            <summary><strong>Placa</strong> <span className="muted" style={{ fontSize: 13 }}>LEDs, displays, chaves e botões</span></summary>
            <Placa maq={maq} aoMudar={atualizar} />
          </details>
        </div>
      </div>
    </div>
  );
}

