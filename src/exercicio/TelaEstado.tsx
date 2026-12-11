// Tela dos exercícios "qual o estado depois de…?" (correcao: "estado"). O aluno vê o código, o estado inicial
// e escreve o vetor/lista/pilha/fila depois de cada marco; o resto é a tela comum de perguntas (TelaPerguntas).
import { useMemo } from 'react';
import { CodigoEstatico } from '../components/Markdown';
import type { Exercicio, Linguagem } from '../conteudo/schema';
import { Desenho } from '../visualizacao/Desenho';
import { compararEstado, respostasEstado } from '../visualizacao/estado';
import { VISUALIZACAO } from '../visualizacao/registro';
import { lerEntradaTexto, lerRotulos, type LinguagemVis } from '../visualizacao/tipos';
import { VisualizacaoAlgoritmo } from '../visualizacao/VisualizacaoAlgoritmo';
import type { ContextoExercicio } from './TelaExercicio';
import { TelaPerguntas } from './TelaPerguntas';

export function TelaEstado({ ex, contexto, rascunho }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }) {
  const vis = VISUALIZACAO.get(ex.visualizacao ?? '');
  const entrada = useMemo(() => (vis ? lerEntradaTexto(vis, ex.entrada) : null), [vis, ex.entrada]);
  const r = useMemo(() => (vis && entrada ? respostasEstado(vis, entrada, ex.perguntas ?? []) : { erro: `visualização "${ex.visualizacao}" não existe` }), [vis, entrada, ex]);
  if (!vis || !entrada || 'erro' in r) return <p className="erro">Exercício com problema: {'erro' in r ? r.erro : ''}</p>;
  const linguagem = ((ex.linguagens.find((l) => vis.codigos[l as LinguagemVis]) ?? Object.keys(vis.codigos)[0]) as Linguagem);
  const codigo = lerRotulos(vis.codigos[linguagem as LinguagemVis] ?? '').linhas.join('\n');
  return (
    <TelaPerguntas ex={ex} contexto={contexto} rascunho={rascunho} linguagem={linguagem} certas={r.certas} rotulos={r.rotulos}
      comparar={compararEstado} etiqueta="Estado depois do passo" descricao={`${ex.titulo} (${vis.titulo})`}
      placeholder="valores separados por espaço"
      ajuda="Escreva os valores na ordem, separados por espaço (lista: do início ao fim; pilha: da base ao topo; fila: do início ao fim; árvore: em pré-ordem — raiz, subárvore esquerda, subárvore direita; na rubro-negra, cada chave com V ou P, como 10P 5V)."
      dicaErro="Simule no papel a partir do último estado certo."
      painelRotulo="a visualização com esta entrada"
      painel={() => <VisualizacaoAlgoritmo vis={vis} entradaInicial={entrada} />}
      cabecalho={<>
        <details className="estado-codigo">
          <summary>Código de {vis.titulo}</summary>
          <CodigoEstatico codigo={codigo} linguagem={linguagem} />
        </details>
        <div className="vis-subtitulo" style={{ marginTop: 12 }}>Estado inicial</div>
        {r.inicial.desenhos.filter((d) => d.tipo !== 'grafico').map((d, k) => <Desenho key={k} d={d} />)}
      </>} />
  );
}
