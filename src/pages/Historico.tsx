import { Link, useParams } from 'react-router-dom';
import { VEREDITO_TEXTO } from '../conteudo/correcao';
import { CodigoEstatico } from '../components/Markdown';
import { db, useConsulta } from '../dados/db';
import { rotaDoExercicio } from '../dados/rotas';
import { LANG_LABEL } from '../runners';
import { dataHora, duracao } from '../estatisticas/formato';

/** Histórico de um exercício: cada envio, com o código daquela tentativa. #/historico/:id */
export function Historico() {
  const { id = '' } = useParams();
  const subs = useConsulta(async () => (await db.submissoes.where('exercicioId').equals(id).toArray()).sort((a, b) => b.criadoEm - a.criadoEm), [id]);
  if (!subs) return <p className="muted">Carregando…</p>;
  const ultima = subs[0];

  return (
    <>
      <nav className="migalhas"><Link to="/estatisticas">Estatísticas</Link> ›</nav>
      <h1 style={{ margin: '4px 0' }}>Histórico{ultima ? `: ${ultima.titulo}` : ''}</h1>
      {!ultima ? (
        <p className="muted">Nenhum envio deste exercício ainda.</p>
      ) : (
        <>
          <p className="muted" style={{ marginTop: 0 }}>
            {subs.length} {subs.length === 1 ? 'envio' : 'envios'}, do mais recente para o mais antigo ·{' '}
            <Link to={rotaDoExercicio(ultima)}>Abrir o exercício</Link>
          </p>
          <ol className="historico" reversed>
            {subs.map((s) => (
              <li key={s.id ?? s.criadoEm} className="cartao">
                <details open={s === ultima}>
                  <summary className="linha">
                    <strong>Tentativa {s.tentativa}</strong>
                    <span className={s.veredito === 'aceito' ? 'ok' : 'erro'}>{VEREDITO_TEXTO[s.veredito]}</span>
                    <span className="etiqueta">{LANG_LABEL[s.linguagem]}</span>
                    <span className="muted" style={{ fontSize: 14 }}>{s.casosAprovados}/{s.casosTotal} casos</span>
                    <span className="espaco" />
                    <span className="muted" style={{ fontSize: 14 }}>{dataHora(s.criadoEm)}</span>
                  </summary>
                  <p className="muted" style={{ fontSize: 13, margin: '8px 0' }}>
                    Execução: {s.timeMs} ms · tempo no exercício: {duracao(s.tempoGastoMs)}
                    {s.dicasVistas > 0 && ` · ${s.dicasVistas} ${s.dicasVistas === 1 ? 'dica vista' : 'dicas vistas'}`}
                    {s.viuSolucao && ' · já tinha visto a solução'}
                  </p>
                  <CodigoEstatico codigo={s.codigo} linguagem={s.linguagem} />
                </details>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
