// Grades para preencher: teste de mesa e tabela-verdade. Usadas nos blocos da teoria e nos exercícios
// especiais. Conferir marca as células erradas, sem mostrar o valor certo (decisão 13); o valor certo só
// aparece ao acertar ou com "Revelar resposta".
import { useState } from 'react';
import { COLUNA_CONDICAO, COLUNA_SAIDA, valorCorreto, type TesteDeMesa } from '../pseudo/teste-de-mesa';
import type { TabelaVerdade } from '../pseudo/tabela-verdade';

export type Marca = 'certa' | 'errada' | 'revelada' | undefined;
/** Novo valor de uma célula, ou uma função do valor atual (para o V/F alternar certo mesmo com toques rápidos). */
export type NovoValor = string | ((atual: string) => string);
const aplicar = (v: NovoValor, atual: string) => (typeof v === 'function' ? v(atual) : v);
const alternarVF = (atual: string) => (atual === '' ? 'V' : atual === 'V' ? 'F' : '');

const VF = (b: boolean) => (b ? 'V' : 'F');

/** Célula V/F: tocar alterna vazio → V → F; no teclado, V, F ou Backspace. */
export function CampoVF({ valor, aoMudar, desabilitado, rotulo }: { valor: string; aoMudar: (v: NovoValor) => void; desabilitado?: boolean; rotulo: string }) {
  return (
    <button type="button" className={`botao pequeno vf-botao${valor === 'V' ? ' v' : valor === 'F' ? ' f' : ''}`} disabled={desabilitado}
      aria-label={`${rotulo}: ${valor === 'V' ? 'verdadeiro' : valor === 'F' ? 'falso' : 'vazio'} (tocar alterna)`}
      onClick={() => aoMudar(alternarVF)}
      onKeyDown={(e) => {
        const k = e.key.toLowerCase();
        if (k === 'v' || k === 'f') { e.preventDefault(); aoMudar(k.toUpperCase()); }
        else if (k === 'backspace' || k === 'delete') { e.preventDefault(); aoMudar(''); }
      }}>
      {valor || '?'}
    </button>
  );
}

/** Estado de uma grade para conferir: respostas, marcas por célula, tentativas e revelação. */
export function useConferencia(certos: string[], compara: (certo: string, resp: string) => boolean, iniciais?: string[]) {
  const [respostas, setRespostas] = useState<string[]>(() => certos.map((_, k) => iniciais?.[k] ?? ''));
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [tentativas, setTentativas] = useState(0);
  const [revelado, setRevelado] = useState(false);
  const acertou = marcas.length === certos.length && marcas.every((m) => m === 'certa');
  const encerrado = acertou || revelado;
  return {
    respostas, marcas, tentativas, revelado, acertou, encerrado,
    preenchidas: respostas.filter((r) => r.trim()).length,
    mudar(k: number, v: NovoValor) {
      if (encerrado) return;
      setRespostas((r) => r.map((x, j) => (j === k ? aplicar(v, x) : x)));
      setMarcas((m) => m.map((x, j) => (j === k ? undefined : x)));
    },
    /** Confere tudo; devolve quantas estão certas. */
    conferir(): number {
      const ms = certos.map((c, k) => (compara(c, respostas[k] ?? '') ? 'certa' : 'errada') as Marca);
      setMarcas(ms);
      setTentativas((t) => t + 1);
      return ms.filter((m) => m === 'certa').length;
    },
    revelar() {
      setRevelado(true);
      setMarcas((m) => certos.map((_, k) => (m[k] === 'certa' ? 'certa' : 'revelada')));
      setRespostas(certos);
    },
    recomecar() {
      setRespostas(certos.map(() => ''));
      setMarcas([]);
      setRevelado(false);
    },
  };
}

export function GradeMesa({ mesa, respostas, marcas, aoMudar, travada }: {
  mesa: TesteDeMesa;
  respostas: string[];
  marcas: Marca[];
  aoMudar: (k: number, v: NovoValor) => void;
  travada: boolean;
}) {
  return (
    <div className="rolagem-x">
      <table className="mesa">
        <thead>
          <tr>
            <th title="Linha do código">lin.</th>
            <th>comando</th>
            {mesa.colunas.map((c, k) => <th key={c} className={k === 0 ? 'sep' : undefined}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {mesa.linhas.map((l, k) => (
            <tr key={k}>
              <td>{l.linha}</td>
              <td className="mesa-cmd">{l.comando}</td>
              {mesa.colunas.map((c, j) => {
                const sep = j === 0 ? ' sep' : '';
                if (c !== l.coluna) return <td key={c} className={`mesa-vazia${sep}`} />;
                const rotulo = `${c} na linha ${k + 1} da tabela (${l.comando})`;
                return (
                  <td key={c} className={`${marcas[k] ?? ''}${sep}`}>
                    {c === COLUNA_CONDICAO
                      ? <CampoVF valor={respostas[k] ?? ''} aoMudar={(v) => aoMudar(k, v)} desabilitado={travada} rotulo={rotulo} />
                      : <input value={respostas[k] ?? ''} onChange={(e) => aoMudar(k, e.target.value)} disabled={travada}
                          aria-label={rotulo} aria-invalid={marcas[k] === 'errada' || undefined} spellCheck={false} autoComplete="off"
                          style={c === COLUNA_SAIDA ? { width: `${Math.max(8, l.valor.length + 2)}ch` } : undefined} />}
                    {marcas[k] === 'errada' && <span className="sr-only"> (errada)</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Valores certos da tabela-verdade, linha por linha (só as colunas das subexpressões). */
export const certosVerdade = (t: TabelaVerdade) => t.linhas.flatMap((l) => l.colunas.map(VF));

export function GradeVerdade({ t, respostas, marcas, aoMudar, travada, mostrar = false }: {
  t: TabelaVerdade;
  respostas?: string[];
  marcas?: Marca[];
  aoMudar?: (k: number, v: NovoValor) => void;
  travada?: boolean;
  /** Só mostra a tabela pronta. */
  mostrar?: boolean;
}) {
  const nc = t.colunas.length;
  return (
    <div className="rolagem-x">
      <table className="mesa">
        <thead>
          <tr>
            {t.variaveis.map((v) => <th key={v}>{v}</th>)}
            {t.colunas.map((c, k) => <th key={k} className={k === 0 ? 'sep' : undefined}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {t.linhas.map((l, r) => (
            <tr key={r}>
              {l.variaveis.map((v, k) => <td key={k} className={v ? 'v' : 'f'}>{VF(v)}</td>)}
              {l.colunas.map((v, c) => {
                const k = r * nc + c;
                const sep = c === 0 ? ' sep' : '';
                if (mostrar) return <td key={c} className={`${v ? 'v' : 'f'}${sep}`}>{VF(v)}</td>;
                return (
                  <td key={c} className={`${marcas?.[k] ?? ''}${sep}`}>
                    <CampoVF valor={respostas?.[k] ?? ''} aoMudar={(x) => aoMudar?.(k, x)} desabilitado={travada}
                      rotulo={`${t.colunas[c]} quando ${t.variaveis.map((n, j) => `${n} = ${VF(l.variaveis[j]!)}`).join(', ')}`} />
                    {marcas?.[k] === 'errada' && <span className="sr-only"> (errada)</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { aplicar as aplicarNovoValor };
export const compararVF = (certo: string, resp: string) => certo === resp.trim().toUpperCase();
export { valorCorreto };
