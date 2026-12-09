import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { TRILHAS } from '../trilhas';
import { trilhaDisponivel } from '../conteudo/indice';
import { totalDaTrilha } from '../conteudo/indice-conteudo';
import { Avisos } from './Avisos';
import { Busca } from './Busca';
import { caminhoDe } from './caminho';
import { Gadgets } from './Gadgets';
import { Lateral } from './Lateral';
import { som } from './notificacoes';
import { resolvidosNaTrilha, useResolvidos } from './progresso';
import { Doca, Tarefas } from './Tarefas';
import { Logo } from './visual';

/**
 * A "área de trabalho": papel de parede, janela de vidro (título, caminho, busca, lateral e conteúdo),
 * barra de tarefas no desktop e doca no celular. O conteúdo rola dentro da janela.
 */
export function Moldura({ largo, children }: { largo: boolean; children: ReactNode }) {
  const { pathname } = useLocation();
  const conteudo = useRef<HTMLElement>(null);
  const resolvidos = useResolvidos();
  const caminho = caminhoDe(pathname);
  const titulo = caminho[caminho.length - 1]!.rotulo;
  const inicio = pathname === '/';

  const primeiraRota = useRef(true);
  useEffect(() => {
    conteudo.current?.scrollTo(0, 0);
    document.title = inicio ? 'Linha de Código' : `${titulo} - Linha de Código`;
    if (primeiraRota.current) primeiraRota.current = false;
    else som('clique', 0.5);
  }, [pathname, titulo, inicio]);

  // Som de abertura no primeiro toque do dia (antes de um gesto o navegador não deixa tocar nada).
  useEffect(() => {
    const abrir = () => {
      try {
        const hoje = new Date().toDateString();
        if (localStorage.getItem('abertura') === hoje) return;
        localStorage.setItem('abertura', hoje);
        som('abrir');
      } catch { /* modo privado */ }
    };
    addEventListener('pointerdown', abrir, { once: true });
    return () => removeEventListener('pointerdown', abrir);
  }, []);

  const disponiveis = TRILHAS.filter((t) => trilhaDisponivel(t.id));
  const total = disponiveis.reduce((n, t) => n + totalDaTrilha(t.id), 0);
  const feitos = resolvidos ? disponiveis.reduce((n, t) => n + resolvidosNaTrilha(resolvidos, t.id), 0) : 0;

  return (
    <div className="area-de-trabalho">
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); conteudo.current?.focus(); }}>Pular para o conteúdo</a>
      <div className={`janela${inicio ? ' com-gadgets' : ''}`}>
        <header className="titulo-janela">
          <Link to="/" className="marca-app"><span className="marca-orbe"><Logo tamanho={14} /></span>Linha de Código</Link>
          <span className="titulo-pagina">{inicio ? 'treino de programação' : titulo}</span>
        </header>
        <div className="barra-end">
          <nav className="caminho" aria-label="Você está em">
            <Link to="/" className="seg">Linha de Código</Link>
            {!inicio && caminho.map((s, i) => (
              <Fragment key={s.rota}>
                <span className="separador" aria-hidden="true">▸</span>
                {i === caminho.length - 1 ? <span className="seg ult" aria-current="page">{s.rotulo}</span> : <Link to={s.rota} className="seg">{s.rotulo}</Link>}
              </Fragment>
            ))}
          </nav>
          <Busca />
        </div>
        <div className="corpo-janela">
          <Lateral resolvidos={resolvidos} />
          <main ref={conteudo} id="conteudo" tabIndex={-1} className={`conteudo${largo ? ' largo' : ''}`}>{children}</main>
        </div>
      </div>
      {inicio && <Gadgets resolvidos={feitos} total={total} />}
      <Tarefas resolvidos={resolvidos} />
      <Doca />
      <Avisos />
    </div>
  );
}
