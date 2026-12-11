// As quatro ferramentas da página "Processador e memória" (#/processador), também usadas nos blocos da teoria e no
// painel de resposta dos exercícios "simulacao": caminho de dados, pipeline, cache e desempenho. Todas recebem o
// programa RISC-V e rodam a CPU do site (src/riscv/cpu.ts); as contas são as funções puras desta pasta.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Editor } from '../editor/Editor';
import { Maquina } from '../riscv/cpu';
import { riscv } from '../riscv/index';
import { Grafico } from '../visualizacao/Grafico';
import { datapath, type Datapath } from './datapath';
import { DesenhoDatapath, TabelaSinais } from './DesenhoDatapath';
import { lerDoCodigo, rastrear, type Rastro } from './rastro';
import {
  CICLOS_MULTICICLO, ciclosMulticiclo, ESTAGIOS, noCiclo, PREDICOES, simularPipeline, nomeReg, type OpcoesPipeline, type Predicao,
} from './pipeline';
import {
  bitsDoEndereco, hexEndereco, lerAcessos, nomeDoMapeamento, simularCache, validarCache, type Acesso, type ConfigCache,
} from './cache';
import { amdahl, cpiMedio, lerMix, limiteAmdahl, numeroBr, tempoCpu, tempoLegivel } from './desempenho';
import '../styles/aoc.css';
import '../styles/processador.css';

const pct = (a: number, b: number) => (b ? `${numeroBr((100 * a) / b, 1)}%` : '—');

/** Programa editável (teoria): o editor e a ferramenta abaixo, que recebe o código 400 ms depois de parar de digitar. */
export function ComPrograma({ inicial, children, aberto = false }: { inicial: string; children: (codigo: string) => ReactNode; aberto?: boolean }) {
  const [codigo, setCodigo] = useState(inicial);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <>
      <details className="pr-programa" open={aberto}>
        <summary>Programa RISC-V (edite para ver mudar)</summary>
        <Editor valorInicial={inicial} linguagem="riscv" rotulo="Programa RISC-V" alturaMin="120px" alturaMax="40vh"
          aoMudar={(c) => { clearTimeout(t.current); t.current = setTimeout(() => setCodigo(c), 400); }} />
      </details>
      {children(codigo)}
    </>
  );
}

function Resumo({ itens }: { itens: [ReactNode, string, string?][] }) {
  return (
    <div className="pr-resumo">
      {itens.map(([v, r, t], i) => <div key={i} title={t}><b>{v}</b>{r}</div>)}
    </div>
  );
}

// ---------------------------------------------------------------- caminho de dados

/** Anda pelo programa instrução por instrução e desenha a atual no datapath. */
export function CaminhoDeDados({ codigo, passoInicial }: { codigo: string; passoInicial?: number }) {
  const [unica, setUnica] = useState('');
  const fonte = unica.trim() ? `.text\n${unica}\n` : codigo;
  const m = useMemo(() => riscv.montar(fonte), [fonte]);
  const [maq, setMaq] = useState<Maquina | null>(null);
  const [, setVersao] = useState(0);
  useEffect(() => {
    if (m.erros.length) { setMaq(null); return; }
    const nova = new Maquina(m);
    for (let k = 1; k < (passoInicial ?? 1) && !nova.parada; k++) nova.passo();
    setMaq(nova);
  }, [m, passoInicial]);
  const erro = m.erros[0];
  const noFim = !maq || maq.parada !== null || maq.pc >= m.fimTexto;
  const dp: Datapath | null = useMemo(() => {
    if (!maq || noFim) return null;
    return datapath(maq.palavra(maq.pc), maq.pc, (r) => maq.reg[r]!, (a, n, s) => {
      try { return maq.ler(a, n, s); } catch { return 0; }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maq, maq?.pc, maq?.passos, noFim]);
  const avancar = () => { if (maq && !noFim) { maq.passo(); setVersao((x) => x + 1); } };
  const voltar = () => { if (maq?.voltar()) setVersao((x) => x + 1); };
  const recomecar = () => setMaq(new Maquina(m));
  const linha = maq ? m.pcLinha.get(maq.pc) : undefined;

  return (
    <div className="pr-ferramenta">
      <div className="pr-barra" role="toolbar" aria-label="Caminho de dados">
        <button className="botao pequeno" onClick={recomecar} disabled={!maq}>⏮ Recomeçar</button>
        <button className="botao pequeno" onClick={voltar} disabled={!maq?.podeVoltar}>◀ Anterior</button>
        <button className="botao pequeno primario" onClick={avancar} disabled={noFim}>Próxima ▶</button>
        <span aria-live="polite">
          {erro ? <span className="erro">Linha {erro.linha}: {erro.mensagem}</span>
            : dp ? <>Instrução {maq!.passos + 1}: <code>{riscv.desmontar(dp.valores.instr, dp.valores.pc)}</code>{linha ? ` (linha ${linha})` : ''}</>
              : maq?.parada?.tipo === 'erro' ? <span className="erro">{maq.parada.mensagem}</span>
                : <span className="muted">Fim do programa ({maq?.passos ?? 0} instruções). Recomece para ver de novo.</span>}
        </span>
        <span className="espaco" />
        <label className="pr-unica">ou só uma instrução:
          <input value={unica} onChange={(e) => setUnica(e.target.value)} placeholder="ex.: lw t1, 4(t0)" spellCheck={false} />
        </label>
      </div>
      {dp && (
        <div className="pr-dp">
          <div className="pr-dp-desenho"><DesenhoDatapath dp={dp} /></div>
          <div className="pr-dp-lado">
            <TabelaSinais dp={dp} />
            <p className="pr-nota">{dp.resumo}</p>
            <p className="muted pr-legenda">Azul: fios usados por esta instrução, com o valor. Laranja: sinais de controle ligados.
              {unica.trim() ? ' Sozinha, a instrução vê os registradores zerados (sp e gp como no simulador).' : ''}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- pipeline

const MAX_LINHAS = 120;

export function DiagramaPipeline({ codigo, opcoesIniciais }: { codigo: string; opcoesIniciais?: Partial<OpcoesPipeline> }) {
  const [o, setO] = useState<OpcoesPipeline>({ forwarding: true, predicao: 'nao-tomado', ...opcoesIniciais });
  const [ciclo, setCiclo] = useState<number | null>(null);
  const rastro: Rastro = useMemo(() => rastrear(riscv, codigo, 20_000), [codigo]);
  const r = useMemo(() => (rastro.montagem ? simularPipeline(rastro.instrucoes, o, lerDoCodigo(riscv, rastro.montagem)) : null), [rastro, o]);
  if (!r) return <p className="erro">{rastro.erro}</p>;
  const linhas = r.linhas.slice(0, MAX_LINHAS);
  const ultimo = Math.max(0, ...linhas.map((l) => l.inicio + l.celulas.length - 1));
  const ciclos = Array.from({ length: ultimo }, (_, i) => i + 1);
  const atual = ciclo ?? null;
  const nesse = atual ? noCiclo(r, atual) : [];
  const n = r.instrucoes;

  return (
    <div className="pr-ferramenta">
      <div className="pr-barra">
        <label><input type="checkbox" checked={o.forwarding} onChange={(e) => setO({ ...o, forwarding: e.target.checked })} /> Forwarding</label>
        <label>Desvios:{' '}
          <select value={o.predicao} onChange={(e) => setO({ ...o, predicao: e.target.value as Predicao })}>
            {Object.entries(PREDICOES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
      </div>
      {rastro.erro && <p className="erro">O programa parou com erro: {rastro.erro} (o diagrama vai até a instrução anterior).</p>}
      {rastro.truncado && <p className="aviso">Programa longo: o diagrama usa as primeiras {n.toLocaleString('pt-BR')} instruções.</p>}
      <Resumo itens={[
        [n, 'instruções'],
        [r.ciclos, 'ciclos', 'Do primeiro IF ao último WB (inclui os 4 ciclos para encher o pipeline)'],
        [n ? numeroBr(r.ciclos / n, 2) : '—', 'CPI', 'ciclos ÷ instruções'],
        [r.bolhasDados, r.bolhasDados === 1 ? 'bolha (dados)' : 'bolhas (dados)'],
        [r.bolhasControle, 'ciclos perdidos com desvios', o.predicao === 'parar' ? 'esperando cada desvio sair do EX' : `${r.previsoesErradas} previsões erradas × 2 ciclos`],
        [r.adiantamentos.length, 'adiantamentos (forwarding)'],
        [ciclosMulticiclo(rastro.instrucoes), 'ciclos no multiciclo', `lw ${CICLOS_MULTICICLO.load}, sw ${CICLOS_MULTICICLO.store}, tipo R/I ${CICLOS_MULTICICLO.alu}, desvio ${CICLOS_MULTICICLO.desvio}, jal ${CICLOS_MULTICICLO.salto}`],
      ]} />
      {!n ? <p className="muted">O programa não executa nenhuma instrução.</p> : (
        <>
          <div className="pr-pipe-caixa">
            <table className="pr-pipe" aria-label="Diagrama de tempo do pipeline: instruções nas linhas, ciclos nas colunas">
              <thead>
                <tr>
                  <th scope="col" className="pr-instr">Instrução</th>
                  {ciclos.map((c) => (
                    <th key={c} scope="col" className={c === atual ? 'sel' : ''}>
                      <button onClick={() => setCiclo(c === atual ? null : c)} aria-pressed={c === atual} title={`O que acontece no ciclo ${c}`}>{c}</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, k) => (
                  <tr key={k} className={l.descartada ? 'descartada' : ''}>
                    <th scope="row" className="pr-instr" title={l.motivo ?? (l.descartada ? 'buscada no caminho errado e descartada (flush)' : `linha ${l.linha}`)}>
                      <span className="muted">{l.descartada ? '✕' : l.indice + 1}</span> {l.texto}{l.motivo ? ' ⚠' : ''}
                    </th>
                    {ciclos.map((c) => {
                      const cel = l.celulas[c - l.inicio];
                      const fw = cel?.estagio === 'EX' && !l.descartada && r.adiantamentos.some((a) => a.para === l.indice);
                      return (
                        <td key={c} className={`${cel ? `est-${cel.estagio}` : ''}${cel?.parado ? ' parado' : ''}${c === atual ? ' sel' : ''}`}>
                          {cel ? `${cel.estagio}${fw ? ' ⇠' : ''}` : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {r.linhas.length > MAX_LINHAS && <p className="muted">Mostrando as primeiras {MAX_LINHAS} linhas; os números acima contam o programa inteiro.</p>}
          <p className="pr-nota" aria-live="polite">
            {atual ? <><b>Ciclo {atual}:</b> {ESTAGIOS.map((e) => {
              const quem = nesse.filter((x) => x.celula.estagio === e);
              const txt = quem.length ? quem.map((x) => `${x.linha.descartada ? '(descartada) ' : ''}${x.linha.texto}${x.celula.parado ? ' (parada)' : ''}`).join(', ') : 'bolha / vazio';
              return `${e} = ${txt}`;
            }).join(' · ')}</>
              : 'Clique num número de ciclo para ver o que cada estágio faz nele. Passe o mouse numa instrução com ⚠ para ver por que ela parou.'}
          </p>
          {r.adiantamentos.length > 0 && (
            <details className="pr-detalhes">
              <summary>Adiantamentos (forwarding)</summary>
              <ul>{r.adiantamentos.slice(0, 40).map((a, i) => (
                <li key={i}>{nomeReg(a.reg)}: de "{rastro.instrucoes[a.de]!.texto}" ({a.de + 1}) para "{rastro.instrucoes[a.para]!.texto}" ({a.para + 1}) pelo caminho {a.caminho}</li>
              ))}</ul>
            </details>
          )}
          <p className="muted pr-legenda">Listrado: a instrução repete o estágio, parada. ✕: buscada no caminho errado e descartada. ⇠: recebe um operando
            adiantado. Modelo: operandos usados no EX, desvio resolvido no fim do EX, banco de registradores escreve antes de ler.</p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- cache

const TAMANHOS = [16, 32, 64, 128, 256, 512, 1024];
const BLOCOS = [4, 8, 16, 32, 64];

export function SimuladorCache({ codigo, enderecosIniciais = '0 4 16 64 0 E:20 132 4', configInicial, fonteInicial = 'enderecos' }: {
  codigo?: string; enderecosIniciais?: string; configInicial?: Partial<ConfigCache>; fonteInicial?: 'enderecos' | 'programa';
}) {
  const [c, setC] = useState<ConfigCache>({ tamanho: 64, bloco: 16, vias: 1, substituicao: 'LRU', escrita: 'write-back', ...configInicial });
  const [fonte, setFonte] = useState(codigo === undefined ? 'enderecos' : fonteInicial);
  const [texto, setTexto] = useState(enderecosIniciais);
  const [passo, setPasso] = useState<number | null>(null);
  const [tempos, setTempos] = useState({ acerto: 1, penalidade: 25 });
  const acessos: Acesso[] | string = useMemo(() => {
    if (fonte === 'enderecos') return lerAcessos(texto);
    const r = rastrear(riscv, codigo ?? '', 100_000);
    if (r.erro && !r.instrucoes.length) return r.erro;
    return r.instrucoes.flatMap((i) => (i.mem ? [{ endereco: i.mem.endereco, escrita: i.mem.escrita }] : []));
  }, [fonte, texto, codigo]);
  const erroCfg = validarCache(c);
  const lista = typeof acessos === 'string' ? [] : acessos;
  const total = useMemo(() => (erroCfg ? null : simularCache(c, lista)), [c, lista, erroCfg]);
  const k = passo === null ? lista.length : passo; // quantos acessos já aconteceram
  const r = useMemo(() => (erroCfg ? null : simularCache(c, lista.slice(0, k))), [c, lista, k, erroCfg]);
  useEffect(() => setPasso(null), [lista, c]);
  const linhas = c.tamanho / c.bloco;
  const bits = bitsDoEndereco(c);
  const ultimo = r?.acessos.at(-1);
  const mudar = (x: Partial<ConfigCache>) => {
    const n = { ...c, ...x };
    // Ao mudar tamanho ou bloco, as vias não podem passar do número de blocos.
    n.vias = Math.min(n.vias, Math.max(1, n.tamanho / n.bloco));
    setC(n);
  };
  const vias = Array.from({ length: Math.log2(Math.max(1, linhas)) + 1 }, (_, i) => 2 ** i);
  const bin = (v: number, b: number) => (b ? (v >>> 0).toString(2).padStart(b, '0').slice(-b) : '');

  return (
    <div className="pr-ferramenta">
      <div className="pr-barra">
        <label>Tamanho <select value={c.tamanho} onChange={(e) => mudar({ tamanho: Number(e.target.value) })}>{TAMANHOS.map((t) => <option key={t} value={t}>{t} B</option>)}</select></label>
        <label>Bloco <select value={c.bloco} onChange={(e) => mudar({ bloco: Number(e.target.value) })}>{BLOCOS.filter((b) => b <= c.tamanho).map((b) => <option key={b} value={b}>{b} B</option>)}</select></label>
        <label>Vias <select value={c.vias} onChange={(e) => mudar({ vias: Number(e.target.value) })}>
          {vias.map((v) => <option key={v} value={v}>{v}{v === 1 ? ' (direto)' : v === linhas ? ' (total)' : ''}</option>)}
        </select></label>
        <label><span className="sr-only">Substituição</span><select value={c.substituicao} onChange={(e) => mudar({ substituicao: e.target.value as ConfigCache['substituicao'] })}><option>LRU</option><option>FIFO</option></select></label>
        <label><span className="sr-only">Escrita</span><select value={c.escrita} onChange={(e) => mudar({ escrita: e.target.value as ConfigCache['escrita'] })}><option>write-back</option><option>write-through</option></select></label>
        {codigo !== undefined && (
          <label>Acessos <select value={fonte} onChange={(e) => setFonte(e.target.value as typeof fonte)}>
            <option value="enderecos">sequência de endereços</option><option value="programa">loads/stores do programa</option>
          </select></label>
        )}
      </div>
      <p className="muted pr-legenda">{nomeDoMapeamento(c)} · {linhas} blocos em {bits.conjuntos} {bits.conjuntos === 1 ? 'conjunto' : 'conjuntos'} ·
        endereço = tag ({bits.tag} bits) | índice ({bits.indice}) | deslocamento ({bits.deslocamento}) ·
        {c.escrita === 'write-back' ? ' write-back aloca o bloco na escrita' : ' write-through não aloca na escrita'}</p>
      {erroCfg && <p className="erro">{erroCfg}</p>}
      {fonte === 'enderecos' && (
        <label className="pr-enderecos">Endereços (E: = escrita):
          <input value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
        </label>
      )}
      {typeof acessos === 'string' && <p className="erro">{acessos}</p>}
      {fonte === 'programa' && !lista.length && typeof acessos !== 'string' && <p className="muted">O programa não faz load nem store fora da E/S.</p>}
      {r && total && lista.length > 0 && (
        <div className="pr-cache">
          <div>
            <div className="pr-acessos" aria-label="Acessos: H = acerto, M = falha">
              {total.acessos.slice(0, 300).map((a, i) => (
                <button key={i} className={`${i < k ? (a.acerto ? 'H' : 'M') : ''}${i === k - 1 ? ' atual' : ''}`} onClick={() => setPasso(i + 1)}
                  title={i < k ? `${a.acerto ? 'acerto' : `falha ${a.falha}`} (conjunto ${a.conjunto})` : 'ainda não aconteceu'}>
                  {a.escrita ? 'E:' : ''}{hexEndereco(a.endereco)}{i < k ? ` ${a.acerto ? 'H' : 'M'}` : ''}
                </button>
              ))}
              {total.acessos.length > 300 && <span className="muted"> … mais {total.acessos.length - 300}</span>}
            </div>
            <div className="pr-barra">
              <button className="botao pequeno" onClick={() => setPasso(0)} disabled={k === 0}>⏮</button>
              <button className="botao pequeno" onClick={() => setPasso(Math.max(0, k - 1))} disabled={k === 0}>◀</button>
              <button className="botao pequeno" onClick={() => setPasso(Math.min(lista.length, k + 1))} disabled={k >= lista.length}>▶</button>
              <button className="botao pequeno" onClick={() => setPasso(null)} disabled={k >= lista.length}>▶| Fim</button>
              <span>acesso {k} de {lista.length}</span>
            </div>
            {ultimo && (
              <p aria-live="polite">Acesso {k}: {ultimo.escrita ? 'escrita' : 'leitura'} em <code>{hexEndereco(ultimo.endereco)}</code>{' '}
                <span className="pr-endereco">
                  <span className="t" title="tag">{bin(ultimo.tag, Math.min(bits.tag, 12)) || '—'}{bits.tag > 12 ? '…' : ''}</span>
                  {bits.indice > 0 && <span className="i" title="índice">{bin(ultimo.conjunto, bits.indice)}</span>}
                  <span className="o" title="deslocamento">{bin(ultimo.deslocamento, bits.deslocamento)}</span>
                </span>{' '}
                → conjunto {ultimo.conjunto}, tag 0x{ultimo.tag.toString(16)}:{' '}
                {ultimo.acerto ? <b className="ok">acerto</b> : <b className="erro">falha {ultimo.falha}</b>}
                {ultimo.saiu ? ` (saiu o bloco de tag 0x${ultimo.saiu.tag.toString(16)}${ultimo.saiu.suja ? ', sujo: volta para a memória' : ''})` : ''}
                {ultimo.via === null ? ' (write-through: escreve só na memória, sem trazer o bloco)' : ''}.
              </p>
            )}
            <div className="pr-tabela-caixa">
              <table className="pr-tabela-cache">
                <thead><tr><th>Conjunto</th>{c.vias > 1 && <th>Via</th>}<th>V</th>{c.escrita === 'write-back' && <th>Suja</th>}<th>Tag</th><th>Bloco</th><th title={c.substituicao === 'LRU' ? 'acesso mais recente' : 'chegada'}>{c.substituicao === 'LRU' ? 'Uso' : 'Chegada'}</th></tr></thead>
                <tbody>
                  {r.conjuntos.slice(0, 64).flatMap((vs, s) => vs.map((v, w) => (
                    <tr key={`${s}-${w}`} className={ultimo && ultimo.conjunto === s && ultimo.via === w ? 'alvo' : ''}>
                      {w === 0 && <th scope="row" rowSpan={c.vias}>{s}</th>}
                      {c.vias > 1 && <td>{w}</td>}
                      <td>{v.valida ? 1 : 0}</td>
                      {c.escrita === 'write-back' && <td>{v.valida ? (v.suja ? 1 : 0) : ''}</td>}
                      <td className="mono">{v.valida ? `0x${v.tag.toString(16)}` : '—'}</td>
                      <td className="mono">{v.valida ? `${hexEndereco((v.tag * bits.conjuntos + s) * c.bloco)}–${hexEndereco((v.tag * bits.conjuntos + s + 1) * c.bloco - 1)}` : ''}</td>
                      <td>{v.valida ? (c.substituicao === 'LRU' ? v.uso : v.chegada) : ''}</td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <Resumo itens={[
              [`${r.acertos} de ${r.acessos.length}`, `acertos (${pct(r.acertos, r.acessos.length)})`],
              [r.falhas, `falhas: ${r.acessos.filter((a) => a.falha === 'compulsória').length} compulsórias, ${r.acessos.filter((a) => a.falha === 'conflito').length} de conflito, ${r.acessos.filter((a) => a.falha === 'capacidade').length} de capacidade`],
              [r.blocosLidos, 'blocos trazidos da memória'],
              [r.escritasMemoria, c.escrita === 'write-back' ? `blocos sujos escritos na memória (+${r.sujosNoFim} sujos ainda na cache)` : 'escritas na memória (cada store)'],
            ]} />
            <div className="pr-amat">
              <b>Tempo médio de acesso (AMAT)</b>
              <div className="linha">
                <label>acerto <input type="number" min={0} value={tempos.acerto} onChange={(e) => setTempos({ ...tempos, acerto: Number(e.target.value) })} /></label>
                <label>penalidade <input type="number" min={0} value={tempos.penalidade} onChange={(e) => setTempos({ ...tempos, penalidade: Number(e.target.value) })} /></label>
                <span>ciclos</span>
              </div>
              <p>{tempos.acerto} + {pct(r.falhas, r.acessos.length)} × {tempos.penalidade} = <b>{r.acessos.length ? numeroBr(tempos.acerto + (r.falhas / r.acessos.length) * tempos.penalidade, 2) : '—'} ciclos</b></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- desempenho

function Num({ rotulo, valor, aoMudar, passo = 'any', sufixo }: { rotulo: string; valor: number; aoMudar: (n: number) => void; passo?: string; sufixo?: string }) {
  return (
    <label className="pr-num">{rotulo} <input type="number" step={passo} min={0} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} />{sufixo ? ` ${sufixo}` : ''}</label>
  );
}

/** Monociclo × multiciclo × pipeline para o mesmo programa. */
function Comparacao({ codigo }: { codigo: string }) {
  const [periodo, setPeriodo] = useState({ mono: 800, multi: 200, pipe: 200 });
  const r = useMemo(() => rastrear(riscv, codigo, 20_000), [codigo]);
  const n = r.instrucoes.length;
  if (!n) return <p className="muted">{r.erro ?? 'O programa não executa nenhuma instrução.'}</p>;
  const multi = ciclosMulticiclo(r.instrucoes);
  const pipe = simularPipeline(r.instrucoes, { forwarding: true, predicao: 'nao-tomado' }).ciclos;
  const colunas = [
    { nome: 'Monociclo', ciclos: n, p: periodo.mono, k: 'mono' as const },
    { nome: 'Multiciclo', ciclos: multi, p: periodo.multi, k: 'multi' as const },
    { nome: 'Pipeline', ciclos: pipe, p: periodo.pipe, k: 'pipe' as const },
  ];
  const tempos = colunas.map((c) => c.ciclos * c.p * 1e-12);
  const melhor = Math.min(...tempos);
  return (
    <div className="pr-tabela-caixa">
      <table className="pr-comparacao">
        <thead><tr><th />{colunas.map((c) => <th key={c.k}>{c.nome}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Instruções</th>{colunas.map((c) => <td key={c.k}>{n}</td>)}</tr>
          <tr><th scope="row">Ciclos</th>{colunas.map((c) => <td key={c.k}>{c.ciclos}</td>)}</tr>
          <tr><th scope="row">CPI</th>{colunas.map((c) => <td key={c.k}>{numeroBr(c.ciclos / n, 2)}</td>)}</tr>
          <tr><th scope="row">Período do clock</th>{colunas.map((c) => (
            <td key={c.k}><input type="number" min={1} value={c.p} aria-label={`Período do ${c.nome} em ps`}
              onChange={(e) => setPeriodo({ ...periodo, [c.k]: Math.max(1, Number(e.target.value)) })} /> ps</td>
          ))}</tr>
          <tr><th scope="row">Tempo</th>{colunas.map((c, i) => <td key={c.k} className={tempos[i] === melhor ? 'melhor' : ''}>{tempoLegivel(tempos[i]!)}</td>)}</tr>
        </tbody>
      </table>
      <p className="muted pr-legenda">Pipeline com forwarding e prevendo "não tomado". O monociclo precisa de um clock longo (o lw passa por todos os
        blocos); o multiciclo e o pipeline dividem a instrução em etapas curtas.</p>
    </div>
  );
}

export function CalculadoraCpu() {
  const [a, setA] = useState({ instrucoes: 1e9, cpi: 2, ghz: 2 });
  const [b, setB] = useState({ instrucoes: 1e9, cpi: 1.2, ghz: 1.5 });
  const tA = tempoCpu(a.instrucoes, a.cpi, a.ghz * 1e9), tB = tempoCpu(b.instrucoes, b.cpi, b.ghz * 1e9);
  const lado = (x: typeof a, set: (v: typeof a) => void, nome: string, t: number) => (
    <fieldset className="pr-lado">
      <legend>{nome}</legend>
      <Num rotulo="Instruções" valor={x.instrucoes} aoMudar={(v) => set({ ...x, instrucoes: v })} />
      <Num rotulo="CPI" valor={x.cpi} aoMudar={(v) => set({ ...x, cpi: v })} />
      <Num rotulo="Clock" valor={x.ghz} aoMudar={(v) => set({ ...x, ghz: v })} sufixo="GHz" />
      <p>Tempo = {numeroBr(x.instrucoes, 0)} × {numeroBr(x.cpi)} ÷ {numeroBr(x.ghz)} GHz = <b>{tempoLegivel(t)}</b></p>
    </fieldset>
  );
  return (
    <div className="pr-ferramenta">
      <div className="pr-lados">{lado(a, setA, 'Máquina A', tA)}{lado(b, setB, 'Máquina B', tB)}</div>
      <p>{tA === tB ? 'As duas levam o mesmo tempo.' : `A máquina ${tA < tB ? 'A' : 'B'} é ${numeroBr(Math.max(tA, tB) / Math.min(tA, tB), 2)} vezes mais rápida (tempo da lenta ÷ tempo da rápida).`}</p>
    </div>
  );
}

export function CalculadoraMix({ inicial = 'alu 50% 1, load 20% 5, store 10% 4, desvio 20% 3' }: { inicial?: string }) {
  const [texto, setTexto] = useState(inicial);
  const mix = lerMix(texto);
  return (
    <div className="pr-ferramenta">
      <label className="pr-enderecos">Classes (nome, quanto aparece, CPI):
        <input value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
      </label>
      {typeof mix === 'string' ? <p className="erro">{mix}</p> : (
        <p>CPI médio = {mix.map((c) => `${numeroBr(c.peso)} × ${numeroBr(c.cpi)}`).join(' + ')}
          {Math.abs(mix.reduce((s, c) => s + c.peso, 0) - 1) > 1e-9 ? ` (÷ ${numeroBr(mix.reduce((s, c) => s + c.peso, 0))})` : ''} = <b>{numeroBr(cpiMedio(mix))}</b></p>
      )}
    </div>
  );
}

export function CalculadoraAmdahl({ fracao = 0.8, fator = 4 }: { fracao?: number; fator?: number }) {
  const [f, setF] = useState(fracao);
  const [s, setS] = useState(fator);
  const ganho = amdahl(f, s);
  const pontos: [number, number][] = Array.from({ length: 32 }, (_, i) => { const x = 1 + i; return [x, amdahl(f, x)]; });
  return (
    <div className="pr-ferramenta">
      <div className="linha">
        <label>Fração melhorada <input type="range" min={0} max={1} step={0.01} value={f} onChange={(e) => setF(Number(e.target.value))} /> {Math.round(f * 100)}%</label>
        <Num rotulo="fica" valor={s} aoMudar={(v) => setS(Math.max(1, v))} sufixo="vezes mais rápida" />
      </div>
      <p>Aceleração = 1 ÷ ((1 − {numeroBr(f, 2)}) + {numeroBr(f, 2)} ÷ {numeroBr(s)}) = <b>{numeroBr(ganho, 2)}×</b>. Mesmo com a parte melhorada
        instantânea, o limite é 1 ÷ (1 − {numeroBr(f, 2)}) = <b>{numeroBr(limiteAmdahl(f), 2)}×</b>.</p>
      <Grafico d={{
        tipo: 'grafico', eixoX: 'quantas vezes a parte fica mais rápida', eixoY: 'aceleração total',
        series: [
          { nome: 'aceleração', pontos, cor: 0 },
          ...(Number.isFinite(limiteAmdahl(f)) ? [{ nome: 'limite', pontos: [[1, limiteAmdahl(f)], [32, limiteAmdahl(f)]] as [number, number][], estilo: 'tracejada' as const, cor: 1 }] : []),
        ],
      }} />
    </div>
  );
}

export function Desempenho({ codigo }: { codigo?: string }) {
  return (
    <div className="pr-desempenho">
      {codigo !== undefined && <section><h3>Monociclo, multiciclo e pipeline</h3><Comparacao codigo={codigo} /></section>}
      <section><h3>Tempo de CPU = instruções × CPI ÷ frequência</h3><CalculadoraCpu /></section>
      <section><h3>CPI médio de um conjunto de instruções</h3><CalculadoraMix /></section>
      <section><h3>Lei de Amdahl</h3><CalculadoraAmdahl /></section>
    </div>
  );
}
