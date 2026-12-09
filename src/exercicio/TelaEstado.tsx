// Tela dos exercícios "qual o estado depois de…?" (correcao: "estado"). O aluno vê o código, o estado inicial
// e escreve o vetor/lista/pilha/fila depois de cada marco. Cada envio vira uma submissão (a resposta como texto),
// e errar só marca quais perguntas estão erradas (decisão 13).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import type { Exercicio, Linguagem } from '../conteudo/schema';
import { db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta } from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { Desenho } from '../visualizacao/Desenho';
import { compararEstado, respostasEstado, type RespostasEstado } from '../visualizacao/estado';
import { VISUALIZACAO } from '../visualizacao/registro';
import { lerEntradaTexto, lerRotulos, type LinguagemVis, type Visualizacao } from '../visualizacao/tipos';
import { VisualizacaoAlgoritmo } from '../visualizacao/VisualizacaoAlgoritmo';
import { Dicas } from './Ajuda';
import type { ContextoExercicio } from './TelaExercicio';
import { avisarEnvio } from '../moldura/notificacoes';

function lerRascunho(r: string | undefined, n: number): string[] {
  try {
    const v: unknown = r ? JSON.parse(r) : null;
    if (Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'string')) return v as string[];
  } catch { /* outro formato */ }
  return Array.from({ length: n }, () => '');
}

export function TelaEstado({ ex, contexto, rascunho }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }) {
  const vis = VISUALIZACAO.get(ex.visualizacao ?? '');
  const r = useMemo(() => (vis ? respostasEstado(vis, lerEntradaTexto(vis, ex.entrada), ex.perguntas ?? []) : { erro: `visualização "${ex.visualizacao}" não existe` }), [vis, ex]);
  if (!vis || 'erro' in r) return <p className="erro">Exercício com problema: {'erro' in r ? r.erro : ''}</p>;
  return <Tela ex={ex} contexto={contexto} rascunho={rascunho} vis={vis} r={r} />;
}

function Tela({ ex, contexto, rascunho, vis, r }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined; vis: Visualizacao; r: RespostasEstado }) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const linguagem = ((ex.linguagens.find((l) => vis.codigos[l as LinguagemVis]) ?? Object.keys(vis.codigos)[0]) as Linguagem);
  const codigo = lerRotulos(vis.codigos[linguagem as LinguagemVis] ?? '').linhas.join('\n');
  const n = r.certas.length;
  const [respostas, setRespostas] = useState(() => lerRascunho(rascunho, n));
  const [marcas, setMarcas] = useState<('certa' | 'errada' | 'revelada' | undefined)[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState<{ certas: number; aceito: boolean } | null>(null);
  const [verVis, setVerVis] = useState(false);
  const inicio = useRef(Date.now());
  const mexeu = useRef(false);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const entrada = useMemo(() => lerEntradaTexto(vis, ex.entrada), [vis, ex.entrada]);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mexeu.current) return;
    const t = setTimeout(() => void salvarRascunho(ex.id, linguagem, JSON.stringify(respostas)), 500);
    return () => clearTimeout(t);
  }, [respostas, ex.id, linguagem]);

  const mudar = (k: number, v: string) => {
    mexeu.current = true;
    setRespostas((a) => a.map((x, j) => (j === k ? v : x)));
    setMarcas((m) => m.map((x, j) => (j === k ? undefined : x)));
    setUltimo(null);
  };

  const comoTexto = () => [
    `// ${ex.titulo} (${vis.titulo})`,
    ...(ex.entrada ? [`// entrada: ${ex.entrada.replaceAll('\n', ' ⏎ ')}`] : []),
    ...r.rotulos.map((rot, k) => `// ${rot}: ${respostas[k]?.trim() || '?'}`),
  ].join('\n');

  const enviar = async () => {
    setEnviando(true);
    const ok = r.certas.map((c, k) => compararEstado(c, respostas[k] ?? ''));
    const certas = ok.filter(Boolean).length;
    const aceito = certas === n;
    const resultado: ResultadoCorrecao = {
      veredito: aceito ? 'aceito' : 'resposta_errada',
      casos: ok.map((v, k) => ({ indice: k, oculto: false, veredito: v ? 'aceito' : 'resposta_errada', entrada: '', esperado: '', obtido: respostas[k] ?? '', stderr: '', timeMs: 0 })),
      naoExecutados: 0, timeMs: 0, diagnostics: [],
    };
    setMarcas(ok.map((v) => (v ? 'certa' : 'errada')));
    setUltimo({ certas, aceito });
    try {
      await registrarSubmissao(local, { linguagem, codigo: comoTexto(), resultado, tempoGastoMs: Date.now() - inicio.current });
      void avisarEnvio(resultado, ex.titulo, local);
    } finally {
      setEnviando(false);
    }
  };

  const verResposta = () => {
    void registrarSolucaoVista(local);
    setMarcas(r.certas.map((c, k) => (compararEstado(c, respostas[k] ?? '') ? 'certa' : 'revelada')));
    setRespostas(r.certas.map((c) => c.join(' ')));
    setUltimo(null);
  };

  const resolvido = progresso?.resolvido ?? false;
  const preenchidas = respostas.filter((x) => x.trim()).length;

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">{contexto.migalhas}</nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        <span className="etiqueta">Estado depois do passo</span>
        {resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Suas respostas em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <section className="cartao" style={{ maxWidth: 1000 }}>
        <Markdown texto={ex.enunciado} />
        <details className="estado-codigo">
          <summary>Código de {vis.titulo}</summary>
          <CodigoEstatico codigo={codigo} linguagem={linguagem} />
        </details>
        <div className="vis-subtitulo" style={{ marginTop: 12 }}>Estado inicial</div>
        {r.inicial.desenhos.filter((d) => d.tipo !== 'grafico').map((d, k) => <Desenho key={k} d={d} />)}

        <div className="estado-perguntas">
          {r.rotulos.map((rot, k) => (
            <label key={k} className={`estado-pergunta${marcas[k] ? ` ${marcas[k]}` : ''}`}>
              <span>{rot}</span>
              <input value={respostas[k] ?? ''} onChange={(e) => mudar(k, e.target.value)} disabled={enviando} spellCheck={false}
                placeholder="valores separados por espaço" autoComplete="off" inputMode="text"
                aria-invalid={marcas[k] === 'errada' || undefined} />
              {marcas[k] === 'errada' && <span className="estado-marca">✗ errada</span>}
              {marcas[k] === 'certa' && <span className="estado-marca ok">✓</span>}
            </label>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13 }}>Escreva os valores na ordem, separados por espaço (lista: do início ao fim; pilha: da base ao topo; fila: do início ao fim; árvore: em pré-ordem — raiz, subárvore esquerda, subárvore direita; na rubro-negra, cada chave com V ou P, como 10P 5V).</p>
        <div className="linha" style={{ marginTop: 8 }}>
          <button className="botao primario" onClick={() => void enviar()} disabled={enviando || !preenchidas}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          <span className="muted" style={{ fontSize: 13 }}>{preenchidas} de {n} respondidas</span>
        </div>
        <div aria-live="polite">
          {ultimo && !ultimo.aceito && (
            <div className="retorno errado"><strong>Ainda não.</strong> {ultimo.certas} de {n} certas; as erradas estão marcadas. Simule no papel a partir do último estado certo.</div>
          )}
          {ultimo?.aceito && (
            <div className="retorno certo linha">
              <span>Exercício resolvido!</span>
              <span className="espaco" />
              {proximo ? <Link className="botao sucesso" to={rotaDe(proximo)}>Próximo →</Link> : <Link className="botao sucesso" to={contexto.voltar.rota}>{contexto.voltar.texto}</Link>}
            </div>
          )}
        </div>

        <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(x) => void registrarDicas(local, x)} />

        <section style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 17 }}>Resposta</h2>
          {faltam > 0 && !resolvido
            ? <p className="muted" style={{ fontSize: 14 }}>Libera quando você acertar ou depois de mais {faltam} {faltam === 1 ? 'envio' : 'envios'}.</p>
            : (
              <div className="linha">
                {!resolvido && <button className="botao pequeno" onClick={verResposta}>Preencher com a resposta</button>}
                <button className="botao pequeno" onClick={() => setVerVis((v) => !v)}>{verVis ? 'Esconder' : 'Ver'} a visualização com esta entrada</button>
                {!resolvido && <span className="muted" style={{ fontSize: 13 }}>Fica registrado que você viu a resposta.</span>}
              </div>
            )}
          {verVis && <div style={{ marginTop: 12 }}><VisualizacaoAlgoritmo vis={vis} entradaInicial={entrada} /></div>}
        </section>
      </section>
    </div>
  );
}
