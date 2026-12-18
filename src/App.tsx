import { lazy, Suspense } from 'react';
import { Route, Routes, useMatch } from 'react-router-dom';
import { Moldura } from './moldura/Moldura';
import { Inicio } from './pages/Inicio';

// Páginas com editor/teoria em pedaços separados: a tela inicial abre sem baixar o CodeMirror.
const Laboratorio = lazy(() => import('./pages/Laboratorio').then((m) => ({ default: m.Laboratorio })));
const Trilha = lazy(() => import('./pages/Trilha').then((m) => ({ default: m.Trilha })));
const Topico = lazy(() => import('./pages/Topico').then((m) => ({ default: m.Topico })));
const Exercicio = lazy(() => import('./pages/Exercicio').then((m) => ({ default: m.Exercicio })));
const Problemas = lazy(() => import('./pages/Problemas').then((m) => ({ default: m.Problemas })));
const Problema = lazy(() => import('./pages/Problema').then((m) => ({ default: m.Problema })));
const Estatisticas = lazy(() => import('./pages/Estatisticas').then((m) => ({ default: m.Estatisticas })));
const Visualizacoes = lazy(() => import('./pages/Visualizacoes').then((m) => ({ default: m.Visualizacoes })));
const Visualizacao = lazy(() => import('./pages/Visualizacoes').then((m) => ({ default: m.Visualizacao })));
const Configuracoes = lazy(() => import('./pages/Configuracoes').then((m) => ({ default: m.Configuracoes })));
const GuiaGit = lazy(() => import('./pages/GuiaGit').then((m) => ({ default: m.GuiaGit })));
const SimuladorRiscv = lazy(() => import('./pages/SimuladorRiscv').then((m) => ({ default: m.SimuladorRiscv })));
const Processador = lazy(() => import('./pages/Processador').then((m) => ({ default: m.Processador })));
const Circuitos = lazy(() => import('./pages/Circuitos').then((m) => ({ default: m.Circuitos })));
const Arduino = lazy(() => import('./pages/Arduino').then((m) => ({ default: m.Arduino })));
const Robotica = lazy(() => import('./pages/Robotica').then((m) => ({ default: m.Robotica })));
const Carreira = lazy(() => import('./pages/Carreira').then((m) => ({ default: m.Carreira })));
const AtenderChamado = lazy(() => import('./pages/AtenderChamado').then((m) => ({ default: m.AtenderChamado })));
const Historico = lazy(() => import('./pages/Historico').then((m) => ({ default: m.Historico })));

export function App() {
  // A página do exercício usa a largura toda (enunciado e editor lado a lado).
  const exercicioDeTrilha = useMatch('/trilha/:trilha/:topico/:exercicio');
  const problema = useMatch('/problemas/:id');
  const visualizacao = useMatch('/visualizacoes/:id');
  const chamado = useMatch('/carreira/:chamado/atender');
  const largo = exercicioDeTrilha !== null || problema !== null || visualizacao !== null || chamado !== null;
  return (
    <Moldura largo={largo}>
      <Suspense fallback={<p className="muted">Carregando…</p>}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/laboratorio" element={<Laboratorio />} />
          <Route path="/trilha/:trilha" element={<Trilha />} />
          <Route path="/trilha/:trilha/:topico" element={<Topico />} />
          <Route path="/trilha/:trilha/:topico/:exercicio" element={<Exercicio />} />
          <Route path="/problemas" element={<Problemas />} />
          <Route path="/problemas/:id" element={<Problema />} />
          <Route path="/estatisticas" element={<Estatisticas />} />
          <Route path="/historico/:id" element={<Historico />} />
          <Route path="/visualizacoes" element={<Visualizacoes />} />
          <Route path="/visualizacoes/:id" element={<Visualizacao />} />
          <Route path="/git" element={<GuiaGit />} />
          <Route path="/riscv" element={<SimuladorRiscv />} />
          <Route path="/processador" element={<Processador />} />
          <Route path="/circuitos" element={<Circuitos />} />
          <Route path="/arduino" element={<Arduino />} />
          <Route path="/robotica" element={<Robotica />} />
          <Route path="/carreira" element={<Carreira />} />
          <Route path="/carreira/:chamado" element={<Carreira />} />
          <Route path="/carreira/:chamado/atender" element={<AtenderChamado />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<p>Página não encontrada.</p>} />
        </Routes>
      </Suspense>
    </Moldura>
  );
}
