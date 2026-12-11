// Decodificador interativo: digite uma instrução (ou a palavra em hexa/binário) e veja o formato bit a bit.
// Clicar num bit troca o valor e mostra a instrução que a palavra nova representa ("e vice-versa" da especificação).
import { useState } from 'react';
import { campos, imediato, lerPalavra } from './formato';
import { riscv } from './index';
import '../styles/aoc.css';

/** Monta uma linha só (no endereço 0) e devolve a primeira palavra, ou a mensagem de erro. */
function montarLinha(linha: string): { palavra: number } | { erro: string } {
  const m = riscv.montar(`.text\n${linha}\n`);
  if (m.erros.length) return { erro: m.erros[0]!.mensagem };
  if (m.fimTexto < 4) return { erro: 'Nenhuma instrução nessa linha.' };
  return { palavra: (m.mem[0]! | (m.mem[1]! << 8) | (m.mem[2]! << 16) | (m.mem[3]! << 24)) >>> 0 };
}

export function Decodificador({ inicial = 'add a0, a1, a2' }: { inicial?: string }) {
  const [texto, setTexto] = useState(inicial);
  const [palavra, setPalavra] = useState<number | null>(() => {
    const r = lerPalavra(inicial) ?? montarLinha(inicial);
    return typeof r === 'number' ? r : 'palavra' in r ? r.palavra : null;
  });
  const [erro, setErro] = useState('');

  const ler = (t: string) => {
    setTexto(t);
    if (!t.trim()) { setErro(''); return; }
    const w = lerPalavra(t);
    if (w !== null) { setPalavra(w); setErro(''); return; }
    const r = montarLinha(t);
    if ('erro' in r) setErro(r.erro);
    else { setPalavra(r.palavra); setErro(''); }
  };
  const trocarBit = (i: number) => {
    if (palavra === null) return;
    const w = (palavra ^ (1 << i)) >>> 0;
    setPalavra(w);
    setTexto(riscv.desmontar(w, 0));
    setErro('');
  };

  if (palavra === null) {
    return (
      <div className="rv-dec">
        <input className="rv-dec-entrada mono" value={texto} onChange={(e) => ler(e.target.value)} aria-label="Instrução ou palavra" />
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>
    );
  }
  const d = campos(palavra);
  const tipoDoBit = (i: number) => d.campos.find((c) => i <= c.hi && i >= c.lo)!;
  const imm = d.formato ? imediato(palavra, d.formato) : null;
  return (
    <div className="rv-dec">
      <label className="rv-dec-rotulo">
        <span className="rotulo">Instrução (ex.: <code>lw t0, 8(sp)</code>) ou palavra (<code>0x00a50533</code> ou 32 bits)</span>
        <input className="rv-dec-entrada mono" value={texto} onChange={(e) => ler(e.target.value)} spellCheck={false} />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <p className="rv-dec-resumo">
        <span className="mono"><strong>{riscv.desmontar(palavra, 0)}</strong></span>
        <span className="muted mono">0x{palavra.toString(16).padStart(8, '0')}</span>
        <span>{d.formato ? `formato ${d.formato}` : 'opcode desconhecido'}</span>
        {imm !== null && <span>imediato = <span className="mono">{imm}</span></span>}
      </p>
      <div className="rv-bits" role="group" aria-label="Bits da palavra (clique para trocar)">
        {Array.from({ length: 32 }, (_, k) => 31 - k).map((i) => {
          const c = tipoDoBit(i);
          return (
            <button key={i} className={`rv-bit c-${c.tipo}${i === c.lo && i > 0 ? ' fim-campo' : ''}`}
              aria-label={`bit ${i} (${c.nome}) = ${(palavra >>> i) & 1}`} title={`bit ${i} — ${c.nome}`}
              onClick={() => trocarBit(i)}>
              <small>{i}</small>{(palavra >>> i) & 1}
            </button>
          );
        })}
      </div>
      <table className="rv-campos">
        <thead><tr><th>Campo</th><th>Bits</th><th>Valor</th><th>Significado</th></tr></thead>
        <tbody>
          {d.campos.map((c) => (
            <tr key={c.nome}>
              <td><span className={`rv-marca c-${c.tipo}`} />{c.nome}</td>
              <td className="mono">{c.hi === c.lo ? c.hi : `${c.hi}–${c.lo}`}</td>
              <td className="mono">{c.valor.toString(2).padStart(c.hi - c.lo + 1, '0')} = {c.valor}</td>
              <td>{c.sentido}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
