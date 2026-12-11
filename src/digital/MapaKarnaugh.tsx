// Mapa de Karnaugh de 2 a 4 variáveis: clicar numa célula alterna 0 → 1 → X (don't care). Os grupos do mínimo
// aparecem como marcas coloridas nas células, com o termo da mesma cor na lista. Teoria e página da trilha.
import { useMemo, useState } from 'react';
import { cuboCobre, layoutMapa, minimizarSOP, produto, somaDeProdutos } from './booleana';
import '../styles/aoc.css';

export type Valor = 0 | 1 | 'X';

interface Props {
  nomes: string[];
  inicial?: Valor[];
  /** Esconde o mínimo (num exercício, a resposta). */
  semResposta?: boolean;
  aoMudar?: (v: Valor[]) => void;
}

export function MapaKarnaugh({ nomes, inicial, semResposta, aoMudar }: Props) {
  const n = nomes.length;
  const [valores, setValores] = useState<Valor[]>(() => inicial ?? Array<Valor>(1 << n).fill(0));
  const [verGrupos, setVerGrupos] = useState(!semResposta);
  const lay = layoutMapa(n);
  const min = useMemo(() => {
    const uns = valores.flatMap((v, m) => (v === 1 ? [m] : []));
    const dcs = valores.flatMap((v, m) => (v === 'X' ? [m] : []));
    return minimizarSOP(n, uns, dcs);
  }, [valores, n]);

  const trocar = (m: number) => {
    const v = [...valores];
    v[m] = v[m] === 0 ? 1 : v[m] === 1 ? 'X' : 0;
    setValores(v);
    aoMudar?.(v);
  };
  const nomesLinha = nomes.slice(0, lay.bitsLinha).join('');
  const nomesColuna = nomes.slice(lay.bitsLinha).join('');

  return (
    <div className="kmapa">
      <table className="kmapa-grade" aria-label={`Mapa de Karnaugh de ${nomes.join(', ')}`}>
        <thead>
          <tr>
            <th className="kmapa-canto"><span>{nomesLinha}</span><span>{nomesColuna}</span></th>
            {Array.from({ length: lay.colunas }, (_, c) => <th key={c} scope="col" className="mono">{lay.codigoColuna(c)}</th>)}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: lay.linhas }, (_, l) => (
            <tr key={l}>
              <th scope="row" className="mono">{lay.codigoLinha(l)}</th>
              {Array.from({ length: lay.colunas }, (_, c) => {
                const m = lay.celula(l, c);
                const v = valores[m]!;
                return (
                  <td key={c}>
                    <button className={`kmapa-celula v${v}`} onClick={() => trocar(m)}
                      aria-label={`mintermo ${m}: ${v === 'X' ? 'não importa' : v}`}>
                      <small>{m}</small>
                      <span className="mono">{v}</span>
                      {verGrupos && (
                        <span className="kmapa-marcas" aria-hidden>
                          {min.melhor.map((cubo, g) => cuboCobre(cubo, m) && <i key={cubo} className={`g${g % 6}`} />)}
                        </span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="kmapa-lado">
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Clique numa célula: 0 → 1 → X (não importa).</p>
        {semResposta && (
          <label className="linha" style={{ gap: 6, fontSize: 14 }}>
            <input type="checkbox" checked={verGrupos} onChange={(e) => setVerGrupos(e.target.checked)} /> mostrar o mínimo
          </label>
        )}
        {verGrupos && (
          <div aria-live="polite">
            <p style={{ margin: '4px 0' }}>F = <strong className="mono">{somaDeProdutos(min.melhor, nomes)}</strong></p>
            <ul className="kmapa-termos">
              {min.melhor.map((cubo, g) => (
                <li key={cubo}><i className={`g${g % 6}`} /> <span className="mono">{produto(cubo, nomes)}</span>
                  <span className="muted"> — cobre {valores.flatMap((_, m) => (cuboCobre(cubo, m) ? [m] : [])).join(', ')}</span></li>
              ))}
            </ul>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>{min.termos} termo(s), {min.literais} literal(is).</p>
          </div>
        )}
      </div>
    </div>
  );
}
