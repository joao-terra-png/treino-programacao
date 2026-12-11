// Tela comum dos exercícios de perguntas com a resposta calculada: "estado" (o estado depois de um marco de uma
// visualização) e "simulacao" (ciclos, acertos, sinais… de um simulador da AOC). O aluno responde cada pergunta,
// errar só marca quais estão erradas (decisão 13) e cada envio vira uma submissão (as respostas como texto).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import type { Exercicio, Linguagem } from '../conteudo/schema';
import { db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta } from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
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

export interface PropsPerguntas {
  ex: Exercicio;
  contexto: ContextoExercicio;
  rascunho: string | undefined;
  linguagem: Linguagem;
  certas: string[][];
  rotulos: string[];
  comparar: (certa: string[], resposta: string) => boolean;
  /** Resposta certa como texto (para "Preencher com a resposta"). */
  mostrar?: (certa: string[]) => string;
  etiqueta: string;
  /** Primeira linha do texto da submissão ("// título (o quê)"). */
  descricao: string;
  /** O que aparece entre o enunciado e as perguntas (código, estado inicial, cenário). */
  cabecalho: ReactNode;
  /** Como escrever as respostas. */
  ajuda: string;
  placeholder: string;
  /** Mensagem quando há erradas. */
  dicaErro: string;
  /** Botão e painel da resposta ("a visualização com esta entrada"). */
  painelRotulo: string;
  painel: () => ReactNode;
}

export function TelaPerguntas(p: PropsPerguntas) {
  const { ex, contexto, rascunho, linguagem, certas, rotulos, comparar } = p;
  const { local, anterior, proximo, rotaDe } = contexto;
  const n = certas.length;
  const [respostas, setRespostas] = useState(() => lerRascunho(rascunho, n));
  const [marcas, setMarcas] = useState<('certa' | 'errada' | 'revelada' | undefined)[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState<{ certas: number; aceito: boolean } | null>(null);
  const [verPainel, setVerPainel] = useState(false);
  const inicio = useRef(Date.now());
  const mexeu = useRef(false);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);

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
    `// ${p.descricao}`,
    ...(ex.entrada ? [`// entrada: ${ex.entrada.replaceAll('\n', ' ⏎ ')}`] : []),
    ...rotulos.map((rot, k) => `// ${rot}: ${respostas[k]?.trim() || '?'}`),
  ].join('\n');

  const enviar = async () => {
    setEnviando(true);
    const ok = certas.map((c, k) => comparar(c, respostas[k] ?? ''));
    const acertos = ok.filter(Boolean).length;
    const aceito = acertos === n;
    const resultado: ResultadoCorrecao = {
      veredito: aceito ? 'aceito' : 'resposta_errada',
      casos: ok.map((v, k) => ({ indice: k, oculto: false, veredito: v ? 'aceito' : 'resposta_errada', entrada: '', esperado: '', obtido: respostas[k] ?? '', stderr: '', timeMs: 0 })),
      naoExecutados: 0, timeMs: 0, diagnostics: [],
    };
    setMarcas(ok.map((v) => (v ? 'certa' : 'errada')));
    setUltimo({ certas: acertos, aceito });
    try {
      await registrarSubmissao(local, { linguagem, codigo: comoTexto(), resultado, tempoGastoMs: Date.now() - inicio.current });
      void avisarEnvio(resultado, ex.titulo, local);
    } finally {
      setEnviando(false);
    }
  };

  const verResposta = () => {
    void registrarSolucaoVista(local);
    setMarcas(certas.map((c, k) => (comparar(c, respostas[k] ?? '') ? 'certa' : 'revelada')));
    setRespostas(certas.map((c) => (p.mostrar ? p.mostrar(c) : c.join(' '))));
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
        <span className="etiqueta">{p.etiqueta}</span>
        {resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Suas respostas em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <section className="cartao" style={{ maxWidth: 1000 }}>
        <Markdown texto={ex.enunciado} />
        {p.cabecalho}

        <div className="estado-perguntas">
          {rotulos.map((rot, k) => (
            <label key={k} className={`estado-pergunta${marcas[k] ? ` ${marcas[k]}` : ''}`}>
              <span>{rot}</span>
              <input value={respostas[k] ?? ''} onChange={(e) => mudar(k, e.target.value)} disabled={enviando} spellCheck={false}
                placeholder={p.placeholder} autoComplete="off" inputMode="text"
                aria-invalid={marcas[k] === 'errada' || undefined} />
              {marcas[k] === 'errada' && <span className="estado-marca">✗ errada</span>}
              {marcas[k] === 'certa' && <span className="estado-marca ok">✓</span>}
            </label>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13 }}>{p.ajuda}</p>
        <div className="linha" style={{ marginTop: 8 }}>
          <button className="botao primario" onClick={() => void enviar()} disabled={enviando || !preenchidas}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          <span className="muted" style={{ fontSize: 13 }}>{preenchidas} de {n} respondidas</span>
        </div>
        <div aria-live="polite">
          {ultimo && !ultimo.aceito && (
            <div className="retorno errado"><strong>Ainda não.</strong> {ultimo.certas} de {n} certas; as erradas estão marcadas. {p.dicaErro}</div>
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
                <button className="botao pequeno" onClick={() => setVerPainel((v) => !v)}>{verPainel ? 'Esconder' : 'Ver'} {p.painelRotulo}</button>
                {!resolvido && <span className="muted" style={{ fontSize: 13 }}>Fica registrado que você viu a resposta.</span>}
              </div>
            )}
          {verPainel && <div style={{ marginTop: 12 }}>{p.painel()}</div>}
        </section>
      </section>
    </div>
  );
}
