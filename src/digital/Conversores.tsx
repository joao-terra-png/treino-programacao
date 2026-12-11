// Conversores da representação de dados (blocos ":::bases", ":::ieee754" e ":::bytes"): o aluno digita um valor ou
// clica nos bits e vê as outras formas. Os bits usam as mesmas células do decodificador de instruções.
import { useState } from 'react';
import {
  binario, bytesNaMemoria, cabe, comSinal, float32, float32DaPalavra, hex2, lerInteiro, mantissa, semSinal, utf8,
} from './representacao';
import '../styles/aoc.css';

function Bits({ valor, n, classe, aoTrocar }: { valor: number; n: number; classe: (i: number) => string; aoTrocar: (i: number) => void }) {
  return (
    <div className="rv-bits" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, maxWidth: n * 34 }} role="group" aria-label="Bits (clique para trocar)">
      {Array.from({ length: n }, (_, k) => n - 1 - k).map((i) => {
        const b = Math.floor(semSinal(valor, n) / 2 ** i) % 2;
        return (
          <button key={i} className={`rv-bit ${classe(i)}`} aria-label={`bit ${i} = ${b}`} onClick={() => aoTrocar(i)}>
            <small>{i}</small>{b}
          </button>
        );
      })}
    </div>
  );
}

export function ConversorBases({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial || '42');
  const [n, setN] = useState(8);
  const lido = lerInteiro(texto);
  const v = lido ?? 0;
  const u = semSinal(v, n);
  const trocar = (i: number) => setTexto(String(Math.floor(u / 2 ** i) % 2 ? u - 2 ** i : u + 2 ** i));
  const termos = Array.from({ length: n }, (_, k) => n - 1 - k).filter((i) => Math.floor(u / 2 ** i) % 2);
  return (
    <div className="conv">
      <div className="linha" style={{ gap: 8, flexWrap: 'wrap' }}>
        <label className="rv-dec-rotulo">
          <span className="rotulo">Número (decimal, 0x…, 0b… ou 0o…)</span>
          <input className="rv-dec-entrada mono" value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
        </label>
        <label className="rv-dec-rotulo">
          <span className="rotulo">Bits</span>
          <select value={n} onChange={(e) => setN(Number(e.target.value))}>{[4, 8, 16, 32].map((x) => <option key={x}>{x}</option>)}</select>
        </label>
      </div>
      {lido === null ? <p className="erro">Não entendi o número.</p> : (
        <>
          {!cabe(v, n) && <p className="aviso">Não cabe em {n} bits: sobram só os {n} bits de baixo (o resto é descartado, como num estouro).</p>}
          <Bits valor={v} n={n} classe={(i) => (i === n - 1 ? 'c-funct' : 'c-op')} aoTrocar={trocar} />
          <table className="conv-tabela">
            <tbody>
              <tr><th scope="row">Binário</th><td className="mono">{binario(v, n)}</td></tr>
              <tr><th scope="row">Hexadecimal</th><td className="mono">0x{u.toString(16).toUpperCase().padStart(n / 4, '0')}</td></tr>
              <tr><th scope="row">Octal</th><td className="mono">0o{u.toString(8)}</td></tr>
              <tr><th scope="row">Sem sinal</th><td className="mono">{u}</td></tr>
              <tr><th scope="row">Com sinal (complemento de 2)</th><td className="mono">{comSinal(v, n)}</td></tr>
            </tbody>
          </table>
          <p className="muted conv-soma">
            {u === 0 ? '0' : termos.map((i) => `2${sobrescrito(i)}`).join(' + ')} = {u}
            {comSinal(v, n) < 0 && <> · com sinal, o bit {n - 1} vale −2{sobrescrito(n - 1)}: {u} − {2 ** n} = {comSinal(v, n)}</>}
          </p>
        </>
      )}
    </div>
  );
}

const SOBRESCRITO = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sobrescrito = (i: number) => [...String(i)].map((d) => SOBRESCRITO[Number(d)]).join('');

export function ConversorIeee754({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial || '-6.25');
  const [palavra, setPalavra] = useState(() => float32(Number((inicial || '-6.25').replace(',', '.'))).palavra);
  const f = float32DaPalavra(palavra);
  const ler = (t: string) => {
    setTexto(t);
    const x = Number(t.trim().replace(',', '.'));
    if (t.trim() && !Number.isNaN(x)) setPalavra(float32(x).palavra);
    else if (/^nan$/i.test(t.trim())) setPalavra(0x7fc00000);
  };
  const trocar = (i: number) => { const w = (palavra ^ (1 << i)) >>> 0; setPalavra(w); setTexto(String(float32DaPalavra(w).valor)); };
  const digitado = Number(texto.replace(',', '.'));
  const formula = {
    normal: `(−1)${sobrescrito(f.sinal)} × ${mantissa(f)}₂ × 2^${f.expoenteReal}`,
    subnormal: `(−1)${sobrescrito(f.sinal)} × ${mantissa(f)}₂ × 2^−126 (subnormal: expoente 0, sem o 1 implícito)`,
    zero: `zero ${f.sinal ? 'negativo' : 'positivo'} (expoente e fração zerados)`,
    infinito: `${f.sinal ? '−' : '+'}infinito (expoente 255, fração 0)`,
    NaN: 'NaN, "não é um número" (expoente 255, fração ≠ 0)',
  }[f.tipo];
  return (
    <div className="conv">
      <label className="rv-dec-rotulo">
        <span className="rotulo">Número real (float de 32 bits)</span>
        <input className="rv-dec-entrada mono" value={texto} onChange={(e) => ler(e.target.value)} spellCheck={false} />
      </label>
      <Bits valor={palavra} n={32} classe={(i) => (i === 31 ? 'c-funct' : i >= 23 ? 'c-reg' : 'c-imm')} aoTrocar={trocar} />
      <table className="conv-tabela">
        <tbody>
          <tr><th scope="row"><span className="rv-marca c-funct" />Sinal (bit 31)</th><td className="mono">{f.sinal} ({f.sinal ? 'negativo' : 'positivo'})</td></tr>
          <tr><th scope="row"><span className="rv-marca c-reg" />Expoente (bits 30–23)</th>
            <td className="mono">{f.expoente.toString(2).padStart(8, '0')} = {f.expoente}{f.tipo === 'normal' && ` → ${f.expoente} − 127 = ${f.expoenteReal}`}</td></tr>
          <tr><th scope="row"><span className="rv-marca c-imm" />Fração (bits 22–0)</th><td className="mono">{f.fracao.toString(2).padStart(23, '0')}</td></tr>
          <tr><th scope="row">Palavra</th><td className="mono">0x{palavra.toString(16).toUpperCase().padStart(8, '0')}</td></tr>
          <tr><th scope="row">Valor</th><td className="mono">{formula}</td></tr>
          <tr><th scope="row">Guardado de fato</th><td className="mono">{f.tipo === 'NaN' ? 'NaN' : f.valor.toPrecision(12).replace(/\.?0+$/, '')}</td></tr>
        </tbody>
      </table>
      {texto.trim() && Number.isFinite(digitado) && f.valor !== digitado && f.tipo !== 'NaN' && (
        <p className="aviso">{texto} não tem representação exata em binário: fica guardado o mais próximo, com erro de {Math.abs(f.valor - digitado).toExponential(2)}.</p>
      )}
    </div>
  );
}

export function ConversorBytes({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial || 'Olá!');
  const [numero, setNumero] = useState('0x12345678');
  const chars = utf8(texto);
  const total = chars.reduce((s, c) => s + c.bytes.length, 0);
  const v = lerInteiro(numero);
  return (
    <div className="conv">
      <label className="rv-dec-rotulo">
        <span className="rotulo">Texto → bytes em UTF-8</span>
        <input className="rv-dec-entrada" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <div className="conv-chars">
        {chars.map((c, i) => (
          <div key={i} className="conv-char">
            <strong>{c.caractere === ' ' ? '␠' : c.caractere}</strong>
            <small className="muted">U+{c.codigo.toString(16).toUpperCase().padStart(4, '0')}</small>
            <span className="mono">{c.bytes.map(hex2).join(' ')}</span>
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>{[...texto].length} caractere(s), {total} byte(s){total > chars.length && ': acentos e símbolos ocupam mais de um byte'}.</p>

      <label className="rv-dec-rotulo" style={{ marginTop: 10 }}>
        <span className="rotulo">Palavra de 32 bits → bytes na memória</span>
        <input className="rv-dec-entrada mono" value={numero} onChange={(e) => setNumero(e.target.value)} spellCheck={false} />
      </label>
      {v === null ? <p className="erro">Não entendi o número.</p> : (
        <table className="conv-tabela mono">
          <thead><tr><th />{[0, 1, 2, 3].map((k) => <th key={k}>endereço +{k}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">little-endian (RISC-V, x86)</th>{bytesNaMemoria(v, 'little').map((b, k) => <td key={k}>{hex2(b)}</td>)}</tr>
            <tr><th scope="row">big-endian (rede)</th>{bytesNaMemoria(v, 'big').map((b, k) => <td key={k}>{hex2(b)}</td>)}</tr>
          </tbody>
        </table>
      )}
    </div>
  );
}
