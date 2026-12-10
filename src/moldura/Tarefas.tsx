import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ORDEM_DE_ESTUDO, TRILHAS } from '../trilhas';
import { trilhaDisponivel } from '../conteudo/indice';
import { totalDaTrilha } from '../conteudo/indice-conteudo';
import { mudarConfig, useConfig } from '../config';
import { resolvidosNaTrilha } from './progresso';
import { FERRAMENTAS } from './Lateral';
import { Icone, Logo, Sigla } from './visual';

// O brilho do botão segue o mouse, como na barra de tarefas do Windows 7.
const seguir = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
};

function useRelogio() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  return agora;
}

/** Barra de tarefas (desktop): orbe do início, uma linha por trilha com o progresso, ferramentas e bandeja. */
export function Tarefas({ resolvidos }: { resolvidos: Set<string> | undefined }) {
  const { pathname } = useLocation();
  const { sons } = useConfig();
  const agora = useRelogio();
  const [offline, setOffline] = useState(() => !navigator.onLine);
  useEffect(() => {
    const f = () => setOffline(!navigator.onLine);
    addEventListener('online', f);
    addEventListener('offline', f);
    return () => { removeEventListener('online', f); removeEventListener('offline', f); };
  }, []);
  const ativa = pathname.startsWith('/trilha/') ? pathname.split('/')[2] : pathname.startsWith('/problemas') ? 'problemas' : null;

  return (
    <nav className="tarefas" aria-label="Trilhas">
      <Link to="/" className="orbe-inicio" title="Início" aria-label="Início"><Logo /></Link>
      {ORDEM_DE_ESTUDO.filter(trilhaDisponivel).map((id) => TRILHAS.find((t) => t.id === id)!).map((t) => {
        const total = totalDaTrilha(t.id);
        const feitos = resolvidos ? resolvidosNaTrilha(resolvidos, t.id) : 0;
        return (
          <Link key={t.id} to={t.id === 'problemas' ? '/problemas' : `/trilha/${t.id}`} onPointerMove={seguir}
            className={`tb${ativa === t.id ? ' ativo' : ''}`} title={`${t.titulo}: ${feitos} de ${total} resolvidos`}
            aria-current={ativa === t.id ? 'page' : undefined} style={{ '--p': `${total ? (100 * feitos) / total : 0}%` } as CSSProperties}>
            <span className="prog" />
            <Sigla trilha={t.id} grande />
            <span className="tb-nome">{t.curto}</span>
          </Link>
        );
      })}
      <span className="tb-sep" />
      {FERRAMENTAS.slice(1, 3).map((f) => (
        <NavLink key={f.rota} to={f.rota} className="tb so-icone" title={f.nome} aria-label={f.nome} onPointerMove={seguir}><Icone nome={f.icone} tamanho={26} /></NavLink>
      ))}
      <div className="bandeja">
        {offline && <span title="Sem internet: o que você já abriu continua funcionando"><Icone nome="offline" tamanho={18} /></span>}
        <button type="button" className={`bandeja-som${sons ? '' : ' mudo'}`} aria-pressed={sons} title={sons ? 'Sons ligados' : 'Sons desligados'}
          aria-label="Sons" onClick={() => mudarConfig({ sons: !sons })}><Icone nome="som" tamanho={18} /></button>
        <Link to="/configuracoes" title="Tema e papel de parede" aria-label="Tema e papel de parede"><Icone nome="tema" tamanho={18} /></Link>
        <time className="relogio" dateTime={agora.toISOString()}>
          {agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}<br />{agora.toLocaleDateString('pt-BR')}
        </time>
      </div>
    </nav>
  );
}

/** Doca do celular: os atalhos principais ao alcance do polegar. */
export function Doca() {
  const itens = [{ rota: '/', nome: 'Início', icone: 'inicio' }, FERRAMENTAS[0]!, FERRAMENTAS[1]!, { rota: '/estatisticas', nome: 'Estatísticas', icone: 'estatisticas' }, FERRAMENTAS.find((f) => f.rota === '/configuracoes')!];
  return (
    <nav className="doca" aria-label="Atalhos">
      {itens.map((i) => (
        <NavLink key={i.rota} to={i.rota} end={i.rota === '/'}><Icone nome={i.icone} tamanho={28} /><span>{i.nome.replace(' gerais', '')}</span></NavLink>
      ))}
    </nav>
  );
}
