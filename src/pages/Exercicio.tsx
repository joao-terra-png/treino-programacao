import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { acharTopico, carregarExercicios } from '../conteudo/carregar';
import type { Exercicio as ExercicioT } from '../conteudo/schema';
import { useCarregar } from '../components/useCarregar';
import { prepararExercicio, TelaExercicio, type ContextoExercicio } from '../exercicio/TelaExercicio';
import { TelaTabela } from '../exercicio/TelaTabela';
import { TelaEstado } from '../exercicio/TelaEstado';
import { TelaWeb } from '../exercicio/TelaWeb';
import { TelaSql } from '../exercicio/TelaSql';


// O terminal de Git traz o isomorphic-git: só baixa nos exercícios de Git.
// Simulador RISC-V, editores de lógica digital e o de circuitos elétricos (correção "medidas").
const TelaAoc = lazy(() => import('../exercicio/TelaAoc').then((m) => ({ default: m.TelaAoc })));
// Verilog: a placa do simulador DE0-CV num iframe (src/de0).
const TelaVerilog = lazy(() => import('../exercicio/TelaVerilog').then((m) => ({ default: m.TelaVerilog })));
// Caminho de dados, pipeline, cache e desempenho: perguntas que a simulação responde (src/organizacao).
const TelaSimulacao = lazy(() => import('../exercicio/TelaSimulacao').then((m) => ({ default: m.TelaSimulacao })));
const TelaGit = lazy(() => import('../exercicio/TelaGit').then((m) => ({ default: m.TelaGit })));
const TelaArduino = lazy(() => import('../exercicio/TelaArduino').then((m) => ({ default: m.TelaArduino })));
const TelaRobo = lazy(() => import('../exercicio/TelaRobo').then((m) => ({ default: m.TelaRobo })));

/** Exercício de uma trilha: #/trilha/:trilha/:topico/:exercicio */
export function Exercicio() {
  const { trilha = '', topico = '', exercicio = '' } = useParams();
  const carga = useCarregar(async () => {
    const t = await acharTopico(trilha, topico);
    const exercicios = await carregarExercicios(trilha, t.topico);
    const indice = exercicios.findIndex((e) => e.id === exercicio);
    if (indice < 0) throw new Error(`Exercício "${exercicio}" não encontrado em ${t.topico.titulo}.`);
    return { ...t, exercicios, indice, ...(await prepararExercicio(exercicios[indice]!)) };
  }, [trilha, topico, exercicio]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const { trilha: t, topico: tp, exercicios, indice, lang, rascunho } = carga.valor;
  const ex = exercicios[indice]!;
  const rotaDe = (e: ExercicioT) => `/trilha/${t.id}/${tp.id}/${e.id}`;
  const contexto: ContextoExercicio = {
    local: { trilha: t.id, topico: tp.id, exercicioId: ex.id, titulo: ex.titulo },
    migalhas: (
      <>
        <Link to={`/trilha/${t.id}`}>{t.titulo}</Link> › <Link to={`/trilha/${t.id}/${tp.id}`}>{tp.titulo}</Link>
        › <span>Exercício {indice + 1} de {exercicios.length}</span>
      </>
    ),
    rotaDe,
    anterior: exercicios[indice - 1],
    proximo: exercicios[indice + 1],
    descricao: `${t.titulo} · ${tp.titulo}`,
    voltar: { rota: `/trilha/${t.id}`, texto: 'Voltar à trilha' },
  };
  // Teste de mesa, tabela-verdade e "estado depois do passo" não têm editor: outras telas.
  if (ex.correcao === 'git') return <Suspense fallback={<p className="muted">Carregando o terminal…</p>}><TelaGit key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  if (ex.correcao === 'riscv' || ex.correcao === 'expressao' || ex.correcao === 'circuito' || ex.correcao === 'fsm' || ex.correcao === 'medidas') {
    return <Suspense fallback={<p className="muted">Carregando…</p>}><TelaAoc key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  }
  if (ex.correcao === 'verilog') return <Suspense fallback={<p className="muted">Carregando…</p>}><TelaVerilog key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  if (ex.correcao === 'robo') return <Suspense fallback={<p className="muted">Carregando…</p>}><TelaRobo key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  if (ex.correcao === 'arduino') return <Suspense fallback={<p className="muted">Carregando…</p>}><TelaArduino key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  if (ex.correcao === 'sql') return <TelaSql key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} />;
  if (ex.correcao === 'dom') return <TelaWeb key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} />;
  if (ex.correcao === 'simulacao') return <Suspense fallback={<p className="muted">Carregando…</p>}><TelaSimulacao key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} /></Suspense>;
  if (ex.correcao === 'estado') return <TelaEstado key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} />;
  return ex.correcao === 'saida'
    ? <TelaExercicio key={ex.id} ex={ex} lang={lang} rascunho={rascunho} contexto={contexto} />
    : <TelaTabela key={ex.id} ex={ex} rascunho={rascunho} contexto={contexto} />;
}
