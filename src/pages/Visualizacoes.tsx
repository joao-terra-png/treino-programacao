import { Link, useParams } from 'react-router-dom';
import { VISUALIZACAO, VISUALIZACOES } from '../visualizacao/registro';
import { VisualizacaoAlgoritmo } from '../visualizacao/VisualizacaoAlgoritmo';
import { Corrida } from '../visualizacao/Corrida';
import type { Visualizacao as TVis } from '../visualizacao/tipos';

const ORDEM_GRUPOS = ['Primeiros algoritmos', 'Busca', 'Ordenação', 'Estruturas lineares', 'Memória em C'];

function Cartao({ para, titulo, resumo }: { para: string; titulo: string; resumo: string }) {
  return (
    <Link to={para} className="cartao cartao-link">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>{titulo}</h3>
      <p className="muted" style={{ marginBottom: 0, fontSize: 14 }}>{resumo}</p>
    </Link>
  );
}

/** Galeria: #/visualizacoes */
export function Visualizacoes() {
  const grupos = new Map<string, TVis[]>();
  for (const v of VISUALIZACOES) {
    const g = v.grupo ?? 'Primeiros algoritmos';
    grupos.set(g, [...(grupos.get(g) ?? []), v]);
  }
  const nomes = [...grupos.keys()].sort((x, y) => (ORDEM_GRUPOS.indexOf(x) + 99) % 99 - (ORDEM_GRUPOS.indexOf(y) + 99) % 99);
  return (
    <>
      <h1 style={{ marginTop: 0 }}>Visualizações de algoritmos</h1>
      <p className="muted">
        Cada visualização roda o algoritmo passo a passo com a entrada que você escolher. Use os botões ou, com o foco nela,
        <kbd>←</kbd> e <kbd>→</kbd>. O código aparece em pseudocódigo, C, Python e C# (as de memória, só em C), com a linha atual marcada.
      </p>
      {nomes.map((g) => (
        <section key={g} style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 19, marginBottom: 10 }}>{g}</h2>
          <div className="grade">
            {g === 'Ordenação' && <Cartao para="/visualizacoes/corrida" titulo="Corrida de ordenação" resumo="Dois algoritmos lado a lado com a mesma entrada: quem faz menos trabalho?" />}
            {grupos.get(g)!.map((v) => <Cartao key={v.id} para={`/visualizacoes/${v.id}`} titulo={v.titulo} resumo={v.resumo} />)}
          </div>
        </section>
      ))}
      <p className="muted" style={{ marginTop: 24, fontSize: 14 }}>
        Árvores, grafos, hashing, recursão e programação dinâmica chegam na parte 2 de Algoritmos e Estruturas de Dados.
      </p>
    </>
  );
}

/** Uma visualização: #/visualizacoes/:id (e a corrida em #/visualizacoes/corrida) */
export function Visualizacao() {
  const { id = '' } = useParams();
  if (id === 'corrida') {
    return (
      <>
        <nav className="migalhas" aria-label="Você está em"><Link to="/visualizacoes">Visualizações</Link> › <span>Corrida de ordenação</span></nav>
        <h1 style={{ margin: '8px 0 4px', fontSize: 24 }}>Corrida de ordenação</h1>
        <p className="muted" style={{ marginTop: 0 }}>Os dois algoritmos andam um passo por vez, com a mesma entrada. Troque os corredores e a entrada.</p>
        <Corrida />
      </>
    );
  }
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
