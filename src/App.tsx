import { lazy, Suspense } from 'react';
import { NavLink, Route, Routes, useMatch } from 'react-router-dom';
import { SeletorTema } from './components/SeletorTema';
import { Inicio } from './pages/Inicio';

// Páginas com editor/teoria em pedaços separados: a tela inicial abre sem baixar o CodeMirror.
const Laboratorio = lazy(() => import('./pages/Laboratorio').then((m) => ({ default: m.Laboratorio })));
const Trilha = lazy(() => import('./pages/Trilha').then((m) => ({ default: m.Trilha })));
const Topico = lazy(() => import('./pages/Topico').then((m) => ({ default: m.Topico })));
const Exercicio = lazy(() => import('./pages/Exercicio').then((m) => ({ default: m.Exercicio })));

export function App() {
  // A página do exercício usa a largura toda (enunciado e editor lado a lado).
  const largo = useMatch('/trilha/:trilha/:topico/:exercicio') !== null;
  return (
    <>
      <header className="topo">
        <div className={`container${largo ? ' largo' : ''}`}>
          <NavLink to="/" className="marca">
            <img src={`${import.meta.env.BASE_URL}icone.svg`} width={24} height={24} alt="" />
            <span className="marca-texto">Treino de Programação</span>
          </NavLink>
          <nav>
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/trilha/python">Python</NavLink>
            <NavLink to="/trilha/csharp">C#</NavLink>
            <NavLink to="/laboratorio">Runners</NavLink>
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
            <Route path="*" element={<p>Página não encontrada.</p>} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}
