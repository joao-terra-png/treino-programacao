import { NavLink, Route, Routes } from 'react-router-dom';
import { SeletorTema } from './components/SeletorTema';
import { Inicio } from './pages/Inicio';
import { Laboratorio } from './pages/Laboratorio';

export function App() {
  return (
    <>
      <header className="topo">
        <div className="container">
          <NavLink to="/" className="marca">
            <img src={`${import.meta.env.BASE_URL}icone.svg`} width={24} height={24} alt="" />
            <span className="marca-texto">Treino de Programação</span>
          </NavLink>
          <nav>
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/laboratorio">Runners</NavLink>
            <SeletorTema />
          </nav>
        </div>
      </header>
      <main className="container" style={{ paddingBlock: 24 }}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/laboratorio" element={<Laboratorio />} />
          <Route path="*" element={<p>Página não encontrada.</p>} />
        </Routes>
      </main>
    </>
  );
}
