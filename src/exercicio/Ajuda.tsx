import { useState } from 'react';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { som } from '../moldura/notificacoes';

/** Dicas progressivas: uma por vez, na ordem. */
export function Dicas({ dicas, vistas, aoVer }: { dicas: string[]; vistas: number; aoVer: (n: number) => void }) {
  if (!dicas.length) return null;
  return (
    <section style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 17 }}>Dicas</h2>
      {dicas.slice(0, vistas).map((d, i) => (
        <div key={i} className="dica"><strong>Dica {i + 1}.</strong> <Markdown texto={d} inline /></div>
      ))}
      {vistas < dicas.length && (
        <button className="botao pequeno" onClick={() => { som('dica'); aoVer(vistas + 1); }}>
          {vistas === 0 ? 'Mostrar uma dica' : 'Mostrar a próxima dica'} ({vistas + 1} de {dicas.length})
        </button>
      )}
    </section>
  );
}

interface PropsSolucao {
  codigo: string;
  linguagem: string;
  /** Submissões erradas que faltam para liberar (0 = liberada). */
  faltam: number;
  resolvido: boolean;
  vista: boolean;
  aoVer: () => void;
  /** Sem isto (Git), não há botão de copiar. */
  aoCopiar?: (codigo: string) => void;
}

/** Solução de referência: liberada ao acertar ou depois de N tentativas. Ver fica registrado. */
export function Solucao({ codigo, linguagem, faltam, resolvido, vista, aoVer, aoCopiar }: PropsSolucao) {
  const [aberta, setAberta] = useState(false);
  const mostrar = aberta || (vista && resolvido);
  return (
    <section style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 17 }}>Solução</h2>
      {faltam > 0 && (
        <p className="muted" style={{ fontSize: 14 }}>
          Libera quando você acertar ou depois de mais {faltam} {faltam === 1 ? 'envio' : 'envios'}.
        </p>
      )}
      {faltam === 0 && !mostrar && (
        <>
          {!resolvido && <p className="muted" style={{ fontSize: 14 }}>Já dá para ver a solução. Fica registrado que você viu antes de acertar.</p>}
          <button className="botao pequeno" onClick={() => { som('dica'); setAberta(true); aoVer(); }}>
            {resolvido ? 'Comparar com a solução de referência' : 'Ver a solução'}
          </button>
        </>
      )}
      {faltam === 0 && mostrar && (
        <>
          <CodigoEstatico codigo={codigo} linguagem={linguagem} />
          {!resolvido && aoCopiar && <button className="botao pequeno" onClick={() => aoCopiar(codigo)}>Copiar para o editor</button>}
        </>
      )}
    </section>
  );
}

