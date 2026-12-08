import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { acharTopico, carregarExercicios, type Topico, type Trilha } from '../conteudo/carregar';
import { corrigir, type ResultadoCorrecao } from '../conteudo/correcao';
import type { Exercicio as ExercicioT } from '../conteudo/schema';
import { useCarregar } from '../components/useCarregar';
import { Carregando, useExecucao } from '../components/useExecucao';
import { Markdown } from '../components/Markdown';
import { SaidaExecucao } from '../components/SaidaExecucao';
import { Dificuldade } from '../components/Dificuldade';
import { Editor, type EditorHandle } from '../editor/Editor';
import { Dicas, Solucao } from '../exercicio/Ajuda';
import { PainelResultado } from '../exercicio/PainelResultado';
import {
  apagarRascunho, db, lerRascunho, registrarDicas, registrarLugar, registrarSolucaoVista,
  registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao, type Local } from '../dados/progresso';
import { hostFor, run } from '../runners';
import type { RunResult } from '../runners/types';

export function Exercicio() {
  const { trilha = '', topico = '', exercicio = '' } = useParams();
  const carga = useCarregar(async () => {
    const t = await acharTopico(trilha, topico);
    const exercicios = await carregarExercicios(trilha, t.topico);
    const indice = exercicios.findIndex((e) => e.id === exercicio);
    if (indice < 0) throw new Error(`Exercício "${exercicio}" não encontrado em ${t.topico.titulo}.`);
    const ex = exercicios[indice]!;
    const rascunho = await lerRascunho(ex.id, ex.linguagens[0]!).catch(() => undefined);
    return { ...t, exercicios, indice, rascunho };
  }, [trilha, topico, exercicio]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const v = carga.valor;
  return <TelaExercicio key={v.exercicios[v.indice]!.id} {...v} />;
}

interface Props {
  trilha: Trilha;
  topico: Topico;
  exercicios: ExercicioT[];
  indice: number;
  rascunho: string | undefined;
}

type Resultado =
  | { tipo: 'correcao'; envio: boolean; r: ResultadoCorrecao }
  | { tipo: 'livre'; r: RunResult };

function TelaExercicio({ trilha, topico, exercicios, indice, rascunho }: Props) {
  const ex = exercicios[indice]!;
  const lang = ex.linguagens[0]!;
  const inicial = ex.codigoInicial[lang] ?? '';
  const local: Local = { trilha: trilha.id, topico: topico.id, exercicioId: ex.id, titulo: ex.titulo };
  const rota = (e: ExercicioT) => `/trilha/${trilha.id}/${topico.id}/${e.id}`;
  const anterior = exercicios[indice - 1];
  const proximo = exercicios[indice + 1];

  const editor = useRef<EditorHandle>(null);
  const codigo = useRef(rascunho ?? inicial);
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'teste' | 'envio' | 'livre'>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [entradaLivre, setEntradaLivre] = useState(ex.testes.find((t) => !t.oculto)?.entrada ?? '');
  const exec = useExecucao(lang);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);

  useEffect(() => {
    void registrarLugar({ rota: rota(ex), titulo: ex.titulo, contexto: `${trilha.titulo} · ${topico.titulo}` });
    // Começa a baixar o runtime enquanto o aluno lê o enunciado.
    hostFor(lang).load().catch(() => {});
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    codigo.current = c;
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, lang, c), 400);
  };

  const corrigirCasos = async (envio: boolean) => {
    if (ocupado) return;
    setAba('codigo');
    setOcupado(envio ? 'envio' : 'teste');
    try {
      if (!(await exec.preparar())) return;
      const casos = envio ? ex.testes : ex.testes.filter((t) => !t.oculto);
      const enviado = codigo.current;
      const r = await corrigir(casos, enviado, lang, run, ex.tempoLimiteMs);
      setResultado({ tipo: 'correcao', envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: lang, codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  const rodarLivre = async () => {
    if (ocupado) return;
    setOcupado('livre');
    try {
      const r = await exec.executar(codigo.current, entradaLivre, ex.tempoLimiteMs);
      if (r) setResultado({ tipo: 'livre', r });
    } finally {
      setOcupado(null);
    }
  };

  // Atalhos também com o foco fora do editor (o editor trata os dele e marca o evento).
  const atalhos = useRef({ rodar: () => {}, enviar: () => {} });
  atalhos.current = { rodar: () => void corrigirCasos(false), enviar: () => void corrigirCasos(true) };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.shiftKey) atalhos.current.enviar(); else atalhos.current.rodar();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const restaurar = () => {
    if (!confirm('Voltar ao código inicial? O que você escreveu será apagado.')) return;
    editor.current?.definir(inicial);
    void apagarRascunho(ex.id, lang);
  };

  const exemplos = ex.testes.filter((t) => !t.oculto);
  const aceitoAgora = resultado?.tipo === 'correcao' && resultado.envio && resultado.r.veredito === 'aceito';

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">
        <Link to={`/trilha/${trilha.id}`}>{trilha.titulo}</Link> › <Link to={`/trilha/${trilha.id}/${topico.id}`}>{topico.titulo}</Link>
        › <span>Exercício {indice + 1} de {exercicios.length}</span>
      </nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        {progresso?.resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {anterior && <Link className="botao pequeno" to={rota(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rota(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'enunciado'} onClick={() => setAba('enunciado')}>Enunciado</button>
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Código</button>
      </div>

      <div className="exercicio">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          {exemplos.length > 0 && (
            <>
              <h2 style={{ fontSize: 17, marginTop: 20 }}>Exemplos</h2>
              {exemplos.map((t, i) => (
                <div key={i} className="caso" style={{ padding: 8 }}>
                  <div className="corpo" style={{ padding: 0 }}>
                    <div><span className="rotulo">Entrada</span><pre className="saida">{t.entrada || <span className="muted">(vazia)</span>}</pre></div>
                    <div><span className="rotulo">Saída</span><pre className="saida">{t.saida}</pre></div>
                  </div>
                </div>
              ))}
            </>
          )}
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao[lang] ?? ''} linguagem={lang} faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever o código →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Código">
          <Editor ref={editor} valorInicial={codigo.current} linguagem={lang} rotulo={`Código em ${lang}`}
            aoMudar={aoMudar} aoRodar={() => void corrigirCasos(false)} aoEnviar={() => void corrigirCasos(true)}
            diagnosticos={resultado?.tipo === 'correcao' ? resultado.r.diagnostics : resultado?.r.diagnostics}
            alturaMin="260px" alturaMax="60vh" />
          <div className="linha" style={{ marginTop: 8 }}>
            <button className="botao" onClick={() => void corrigirCasos(false)} disabled={!!ocupado} aria-keyshortcuts="Control+Enter">
              {ocupado === 'teste' ? 'Testando…' : 'Rodar testes'}
            </button>
            <button className="botao primario" onClick={() => void corrigirCasos(true)} disabled={!!ocupado} aria-keyshortcuts="Control+Shift+Enter">
              {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
            </button>
            <span className="muted so-desktop" style={{ fontSize: 13 }}>
              <kbd>Ctrl</kbd>+<kbd>Enter</kbd> roda · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd> envia
            </span>
            <span className="espaco" />
            <button className="botao pequeno" onClick={restaurar}>Código inicial</button>
          </div>

          {exec.carregando && <Carregando progresso={exec.carregando} />}
          {exec.erroCarga && <p className="erro">{exec.erroCarga}</p>}
          {resultado?.tipo === 'correcao' && <PainelResultado r={resultado.r} envio={resultado.envio} />}
          {resultado?.tipo === 'livre' && <SaidaExecucao r={resultado.r} />}
          {aceitoAgora && (
            <div className="retorno certo linha" style={{ marginTop: 8 }}>
              <span>Exercício resolvido!</span>
              <span className="espaco" />
              {proximo
                ? <Link className="botao sucesso" to={rota(proximo)}>Próximo exercício →</Link>
                : <Link className="botao sucesso" to={`/trilha/${trilha.id}`}>Voltar à trilha</Link>}
            </div>
          )}

          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer' }}>Rodar com outra entrada</summary>
            <label className="rotulo" htmlFor="entrada-livre">Entrada (stdin)</label>
            <textarea id="entrada-livre" className="entrada" rows={4} value={entradaLivre} onChange={(e) => setEntradaLivre(e.target.value)} />
            <button className="botao pequeno" style={{ marginTop: 6 }} onClick={() => void rodarLivre()} disabled={!!ocupado}>
              {ocupado === 'livre' ? 'Rodando…' : 'Rodar com esta entrada'}
            </button>
          </details>
        </section>
      </div>
    </div>
  );
}
