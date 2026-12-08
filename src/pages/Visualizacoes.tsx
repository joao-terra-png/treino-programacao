import { Link, useParams } from 'react-router-dom';
import { VISUALIZACAO, VISUALIZACOES } from '../visualizacao/registro';
import { VisualizacaoAlgoritmo } from '../visualizacao/VisualizacaoAlgoritmo';

/** Galeria: #/visualizacoes */
export function Visualizacoes() {
  return (
    <>
      <h1 style={{ marginTop: 0 }}>Visualizações de algoritmos</h1>
      <p className="muted">
        Cada visualização roda o algoritmo passo a passo com a entrada que você escolher. Use os botões ou, com o foco nela,
        <kbd>←</kbd> e <kbd>→</kbd>. O código aparece em pseudocódigo, C, Python e C#, com a linha atual marcada.
      </p>
      <div className="grade" style={{ marginTop: 20 }}>
        {VISUALIZACOES.map((v) => (
          <Link key={v.id} to={`/visualizacoes/${v.id}`} className="cartao cartao-link">
            <h2 style={{ marginTop: 0, fontSize: 17 }}>{v.titulo}</h2>
            <p className="muted" style={{ marginBottom: 0 }}>{v.resumo}</p>
          </Link>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 24, fontSize: 14 }}>
        Mais visualizações (memória, listas, árvores, grafos, programação dinâmica, recursão) chegam com as trilhas de C e de
        Algoritmos e Estruturas de Dados.
      </p>
    </>
  );
}

/** Uma visualização: #/visualizacoes/:id */
export function Visualizacao() {
  const { id = '' } = useParams();
  const vis = VISUALIZACAO.get(id);
  if (!vis) return <p>Visualização não encontrada. <Link to="/visualizacoes">Ver todas</Link></p>;
  return (
    <>
      <nav className="migalhas" aria-label="Você está em"><Link to="/visualizacoes">Visualizações</Link> › <span>{vis.titulo}</span></nav>
      <h1 style={{ margin: '8px 0 4px', fontSize: 24 }}>{vis.titulo}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{vis.resumo}</p>
      <VisualizacaoAlgoritmo key={vis.id} vis={vis} />
    </>
  );
}
