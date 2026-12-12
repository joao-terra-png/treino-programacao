// Ferramentas da trilha de Eletrônica que não são o editor: código de cores, protoboard e calculadora do resistor do
// LED; os blocos da teoria (:::eletrico, :::cores-resistor, :::protoboard, :::led) e o cenário dos exercícios
// "simulacao" com os simuladores circuito, cores e protoboard.
import { useState, type ReactNode } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { formatar, lerValor, MODELOS_DIODO } from './circuito';
import { COR_CSS, CORES, comercialAcima, coresDoValor, TOLERANCIAS, valorDasCores } from './cores';
import { EditorEletrico, type Ferramenta } from './EditorEletrico';
import { COLUNAS, furosLigados, LINHAS } from './protoboard';
import '../styles/eletronica.css';

export function DesenhoResistor({ cores }: { cores: string[] }) {
  const n = cores.length;
  // Faixas de valor juntas à esquerda; a de tolerância mais afastada, à direita.
  const xs = cores.map((_, i) => (i === n - 1 && n >= 4 ? 148 : 64 + i * 20));
  return (
    <svg className="el-resistor" viewBox="0 0 220 54" role="img" aria-label={`Resistor com as faixas ${cores.join(', ')}`}>
      <line x1={0} y1={27} x2={220} y2={27} stroke="var(--cor-texto-2)" strokeWidth={3} />
      <rect x={40} y={8} width={140} height={38} rx={14} fill="#e6cf9f" stroke="#a8895a" />
      {cores.map((c, i) => <rect key={i} x={xs[i]} y={8} width={11} height={38} fill={COR_CSS[c] ?? 'transparent'} />)}
    </svg>
  );
}

const ALGARISMOS = [...CORES];
const MULTIPLICADORES = [...CORES, 'ouro', 'prata'];
const TOLS = Object.keys(TOLERANCIAS);

export function CodigoDeCores({ inicial = '1k' }: { inicial?: string }) {
  const [faixas, setFaixas] = useState(() => {
    const v = lerValor(inicial);
    try { return v !== null ? coresDoValor(v) : inicial.split(/[\s,]+/); } catch { return ['marrom', 'preto', 'vermelho', 'ouro']; }
  });
  const [texto, setTexto] = useState('');
  let leitura = '';
  try {
    const r = valorDasCores(faixas);
    leitura = `${formatar(r.ohms, 'Ω')} ± ${String(r.tolerancia).replace('.', ',')}%  (de ${formatar(r.ohms * (1 - r.tolerancia / 100), 'Ω')} a ${formatar(r.ohms * (1 + r.tolerancia / 100), 'Ω')})`;
  } catch (e) { leitura = e instanceof Error ? e.message : String(e); }
  const cinco = faixas.length === 5;
  const opcoes = (i: number) => (i < (cinco ? 3 : 2) ? ALGARISMOS : i === (cinco ? 3 : 2) ? MULTIPLICADORES : TOLS);
  const doValor = (t: string) => {
    setTexto(t);
    const v = lerValor(t);
    if (v === null) return;
    try { setFaixas(coresDoValor(v, cinco ? 5 : 4)); } catch { /* valor que não cabe nas faixas: deixa como está */ }
  };
  return (
    <div className="el-editor">
      <DesenhoResistor cores={faixas} />
      <div className="el-faixas">
        {faixas.map((c, i) => (
          <label key={i}>
            <span className="el-amostra" style={{ background: COR_CSS[c] }} />{' '}
            <select aria-label={`Faixa ${i + 1}`} value={c} onChange={(e) => setFaixas(faixas.map((x, j) => (j === i ? e.target.value : x)))}>
              {opcoes(i).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        ))}
        <button className="botao pequeno" onClick={() => setFaixas(cinco ? coresDoValorSeguro(faixas, 4) : coresDoValorSeguro(faixas, 5))}>
          {cinco ? 'Usar 4 faixas' : 'Usar 5 faixas'}
        </button>
      </div>
      <p className="mono" aria-live="polite" style={{ margin: 0 }}><strong>{leitura}</strong></p>
      <label className="el-campo">Ou digite um valor <input className="mono" value={texto} size={8} placeholder="4k7" onChange={(e) => doValor(e.target.value)} /></label>
    </div>
  );
}

function coresDoValorSeguro(faixas: string[], n: 4 | 5): string[] {
  try {
    const r = valorDasCores(faixas);
    return coresDoValor(r.ohms, n, n === 5 ? 1 : 5);
  } catch { return n === 5 ? ['marrom', 'preto', 'preto', 'marrom', 'marrom'] : ['marrom', 'preto', 'vermelho', 'ouro']; }
}

const PX = 18;

export function Protoboard({ interativo = true }: { interativo?: boolean }) {
  const [escolhido, setEscolhido] = useState<string | null>(interativo ? 'c5' : null);
  const ligados = new Set(escolhido ? furosLigados(escolhido) : []);
  const y: Record<string, number> = { 'S+': 14, 'S-': 30 };
  LINHAS.forEach((l, i) => { y[l] = 62 + i * PX + (i >= 5 ? 22 : 0); });
  y['I+'] = y.j! + 34; y['I-'] = y['I+'] + 16;
  const xDe = (c: number) => 40 + (c - 1) * PX + Math.floor((c - 1) / 5) * 4;
  const largura = xDe(COLUNAS) + 30, altura = y['I-'] + 20;
  const furo = (linha: string, c: number) => {
    const nome = `${linha}${c}`;
    return (
      <circle key={nome} className={`pb-furo${ligados.has(nome) ? ' pb-ligado' : ''}${escolhido === nome ? ' pb-escolhido' : ''}`}
        cx={xDe(c)} cy={y[linha]} r={4.5} onClick={interativo ? () => setEscolhido(nome) : undefined}>
        <title>{nome}</title>
      </circle>
    );
  };
  return (
    <div className="el-editor">
      <div className="el-placa-rolagem">
        <svg className="el-protoboard" viewBox={`0 0 ${largura} ${altura}`} role="img"
          aria-label="Protoboard: furos a a e de cada coluna ligados, f a j também; trilhas + e − ligadas no comprimento">
          <rect className="pb-fundo" x={4} y={2} width={largura - 8} height={altura - 4} rx={8} />
          <rect className="pb-vao" x={20} y={y.e! + 9} width={largura - 40} height={y.f! - y.e! - 18} rx={3} />
          {(['S+', 'S-', 'I+', 'I-'] as const).map((t) => (
            <g key={t}>
              <line className={t.endsWith('+') ? 'pb-mais' : 'pb-menos'} x1={30} y1={y[t]! + (t.endsWith('+') ? -8 : 8)} x2={largura - 30} y2={y[t]! + (t.endsWith('+') ? -8 : 8)} />
              <text x={10} y={y[t]! + 4}>{t.endsWith('+') ? '+' : '−'}</text>
            </g>
          ))}
          {LINHAS.map((l) => <text key={l} x={22} y={y[l]! + 4}>{l}</text>)}
          {Array.from({ length: COLUNAS }, (_, i) => i + 1).filter((c) => c === 1 || c % 5 === 0).map((c) => (
            <text key={c} x={xDe(c)} y={y.a! - 10} textAnchor="middle">{c}</text>
          ))}
          {Array.from({ length: COLUNAS }, (_, i) => i + 1).flatMap((c) => [...LINHAS, 'S+', 'S-', 'I+', 'I-'].map((l) => furo(l, c)))}
        </svg>
      </div>
      {interativo && (
        <p aria-live="polite" style={{ margin: 0, fontSize: 14 }}>
          {escolhido
            ? <>Furo <b className="mono">{escolhido.replace('-', '−')}</b>: ligado a {ligados.size - 1} outros ({escolhido.length > 3 || /^[SI]/.test(escolhido) ? 'a trilha inteira' : `${[...ligados].join(', ')}`}).</>
            : 'Clique num furo.'}
        </p>
      )}
    </div>
  );
}

export function CalculadoraLed() {
  const [fonte, setFonte] = useState('5');
  const [cor, setCor] = useState('vermelho');
  const [corrente, setCorrente] = useState('15');
  const v = lerValor(fonte), i = lerValor(corrente);
  const vf = MODELOS_DIODO[cor]!.vf;
  let saida: ReactNode;
  if (v === null || i === null || !(i > 0)) saida = <p className="erro">Use números: fonte em volts e corrente em mA.</p>;
  else if (v <= vf) saida = <p className="erro">A fonte precisa ter mais que {String(vf).replace('.', ',')} V para o LED {cor} acender.</p>;
  else {
    const r = (v - vf) / (i / 1000);
    const com = comercialAcima(r);
    const ic = (v - vf) / com;
    saida = (
      <div className="el-calc">
        <span>R = (V − V<sub>LED</sub>) / I</span><output>({String(v).replace('.', ',')} − {String(vf).replace('.', ',')}) / {String(i).replace('.', ',')} mA = {formatar(r, 'Ω')}</output>
        <span>Valor comercial (E12) acima</span><output>{formatar(com, 'Ω')}</output>
        <span>Corrente com ele</span><output>{formatar(ic, 'A')}</output>
        <span>Potência no resistor</span><output>{formatar(ic * ic * com, 'W')}</output>
      </div>
    );
  }
  return (
    <div className="el-editor">
      <div className="el-calc">
        <label htmlFor="led-fonte">Fonte (V)</label><input id="led-fonte" className="mono" value={fonte} onChange={(e) => setFonte(e.target.value)} />
        <label htmlFor="led-cor">LED</label>
        <select id="led-cor" value={cor} onChange={(e) => setCor(e.target.value)}>
          {Object.entries(MODELOS_DIODO).filter(([k]) => k !== 'diodo').map(([k, m]) => <option key={k} value={k}>{m.nome} ({String(m.vf).replace('.', ',')} V)</option>)}
        </select>
        <label htmlFor="led-i">Corrente (mA)</label><input id="led-i" className="mono" value={corrente} onChange={(e) => setCorrente(e.target.value)} />
      </div>
      {saida}
    </div>
  );
}

type BlocoEl = Extract<BlocoTeoria, { tipo: 'eletrico' | 'cores-resistor' | 'protoboard' | 'led' }>;
const TITULO = { eletrico: '⚡ Simulador de circuitos', 'cores-resistor': '🎨 Código de cores', protoboard: '▦ Protoboard', led: '💡 Resistor para o LED' } as const;

export function BlocoEletronica({ bloco }: { bloco: BlocoEl }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">{TITULO[bloco.tipo]}</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      {bloco.tipo === 'eletrico' && (
        <EditorEletrico inicial={bloco.circuito} editavel={!bloco.estatico} {...(bloco.escala ? { escala: bloco.escala } : {})}
          {...(bloco.pecas.length ? { pecas: bloco.pecas as Ferramenta[] } : {})} />
      )}
      {bloco.tipo === 'cores-resistor' && <CodigoDeCores {...(bloco.valor ? { inicial: bloco.valor } : {})} />}
      {bloco.tipo === 'protoboard' && <Protoboard />}
      {bloco.tipo === 'led' && <CalculadoraLed />}
    </div>
  );
}

/** Cenário dos exercícios "simulacao" de eletrônica (sem valores: as respostas são o exercício). */
export function CenarioEletronica({ simulador, entrada }: { simulador: string; entrada: string }) {
  if (simulador === 'circuito') return <EditorEletrico inicial={entrada} editavel={false} medir={false} />;
  if (simulador === 'cores') {
    const v = lerValor(entrada);
    return v !== null ? <p>Resistor de <b>{formatar(v, 'Ω')}</b>.</p> : <DesenhoResistor cores={entrada.split(/[\s,]+/).filter(Boolean)} />;
  }
  return <Protoboard interativo={false} />;
}

/** As ferramentas abertas depois de responder: o circuito ao vivo, o código de cores, a protoboard clicável. */
export function PainelEletronica({ simulador, entrada }: { simulador: string; entrada: string }) {
  if (simulador === 'circuito') return <EditorEletrico inicial={entrada} />;
  if (simulador === 'cores') return <CodigoDeCores inicial={entrada} />;
  return <Protoboard />;
}
