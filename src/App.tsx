import { lazy, Suspense } from 'react';
import { NavLink, Route, Routes, useMatch } from 'react-router-dom';
import { SeletorTema } from './components/SeletorTema';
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
const Historico = lazy(() => import('./pages/Historico').then((m) => ({ default: m.Historico })));

export function App() {
  // A página do exercício usa a largura toda (enunciado e editor lado a lado).
  const exercicioDeTrilha = useMatch('/trilha/:trilha/:topico/:exercicio');
  const problema = useMatch('/problemas/:id');
  const visualizacao = useMatch('/visualizacoes/:id');
  const largo = exercicioDeTrilha !== null || problema !== null || visualizacao !== null;
  return (
    <>
      <header className="topo">
        <div className={`container${largo ? ' largo' : ''}`}>
          <NavLink to="/" className="marca">
            <img src={`${import.meta.env.BASE_URL}icone.svg`} width={24} height={24} alt="" />
            <span className="marca-texto">Treino de Programação</span>
          </NavLink>
          <nav>
            <NavLink to="/" end className="so-largo">Início</NavLink>
            <NavLink to="/trilha/python">Python</NavLink>
            <NavLink to="/trilha/csharp">C#</NavLink>
            <NavLink to="/trilha/c" className="so-largo">C</NavLink>
            <NavLink to="/trilha/logica" className="so-largo">Lógica</NavLink>
            <NavLink to="/trilha/aed" className="so-largo" title="Algoritmos e Estruturas de Dados">AED</NavLink>
            <NavLink to="/problemas">Problemas</NavLink>
            <NavLink to="/estatisticas" title="Estatísticas"><span className="so-largo">Estatísticas</span><span className="so-estreito" aria-label="Estatísticas">📊</span></NavLink>
            <SeletorTema />
          </nav>
        </div>
      </header>
      <main className={`container${largo ? ' largo' : ''}`} style={{ paddingBlock: 20 }}>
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
            <Route path="*" element={<p>Página não encontrada.</p>} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}
