import { fecharAviso, useAvisos } from './notificacoes';
import { Icone } from './visual';

const ICONE = { aceito: 'aceito', erro: 'erro', info: 'info' } as const;

/** Balões no canto inferior direito, acima da bandeja. */
export function Avisos() {
  const avisos = useAvisos();
  return (
    <div className="avisos" role="status" aria-live="polite">
      {avisos.map((a) => (
        <div key={a.id} className={`aviso-balao ${a.tipo}`}>
          <b><Icone nome={ICONE[a.tipo]} tamanho={24} />{a.titulo}</b>
          <p>{a.texto}</p>
          <button type="button" className="fechar" aria-label="Fechar aviso" onClick={() => fecharAviso(a.id)}>×</button>
        </div>
      ))}
    </div>
  );
}
