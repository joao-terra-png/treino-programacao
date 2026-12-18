import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { indice } from '../conteudo/indice-conteudo';
import { resolvidosNaTrilha, topicoCompleto } from './progresso';
import { useConfig } from '../config';
import { Icone, Sigla } from './visual';

export const FERRAMENTAS = [
  { rota: '/problemas', nome: 'Problemas gerais', icone: 'problemas' },
  { rota: '/visualizacoes', nome: 'Visualizações', icone: 'visualizacoes' },
  { rota: '/laboratorio', nome: 'Laboratório', icone: 'laboratorio' },
  { rota: '/git', nome: 'Guia de Git', icone: 'trilha-git' },
  { rota: '/riscv', nome: 'Simulador RISC-V', icone: 'trilha-aoc' },
  { rota: '/processador', nome: 'Processador e memória', icone: 'trilha-aoc' },
  { rota: '/circuitos', nome: 'Simulador de circuitos', icone: 'trilha-eletronica' },
  { rota: '/arduino', nome: 'Arduino', icone: 'trilha-eletronica' },
  { rota: '/robotica', nome: 'Robótica', icone: 'trilha-eletronica' },
  { rota: '/configuracoes', nome: 'Configurações', icone: 'configuracoes' },
];

/** Painel de navegação. Dentro de uma trilha mostra os tópicos e os exercícios do tópico aberto. */
export function Lateral({ resolvidos }: { resolvidos: Set<string> | undefined }) {
  const { pathname } = useLocation();
  const { carreira } = useConfig();
  const [, raiz, trilhaId, topicoId, exercicioId] = pathname.split('/');
  const trilha = raiz === 'trilha' && trilhaId ? indice.trilhas[trilhaId] : undefined;
  const feito = (id: string) => resolvidos?.has(id) ?? false;
  const painel = useRef<HTMLElement>(null);
  // Mostra o tópico aberto (numa trilha longa ele pode estar lá embaixo).
  useEffect(() => { painel.current?.querySelector('[aria-expanded="true"]')?.scrollIntoView({ block: 'nearest' }); }, [topicoId]);

  return (
    <nav ref={painel} className="lateral" aria-label="Navegação">
      <h2><Icone nome="dica" tamanho={16} />Atalhos</h2>
      <NavLink to="/" end className="no"><Icone nome="inicio" />Início</NavLink>
      <NavLink to="/estatisticas" className="no"><Icone nome="estatisticas" />Estatísticas</NavLink>
      {carreira && <NavLink to="/carreira" className="no"><Icone nome="conquista" />Modo Carreira</NavLink>}
      {trilha && trilhaId ? (
        <>
          <h2><Sigla trilha={trilhaId} />
            <Link to={`/trilha/${trilhaId}`}>{trilha.titulo}</Link>
            <small>{resolvidos ? resolvidosNaTrilha(resolvidos, trilhaId) : 0}/{trilha.topicos.reduce((n, t) => n + t.exercicios.length, 0)}</small>
          </h2>
          <ul className="arvore">
            {trilha.topicos.map((tp) => {
              const aberto = tp.id === topicoId;
              const feitos = tp.exercicios.filter(([id]) => feito(id)).length;
              const completo = !!resolvidos && topicoCompleto(resolvidos, trilhaId, tp);
              return (
                <li key={tp.id}>
                  <NavLink to={`/trilha/${trilhaId}/${tp.id}`} end className="no" aria-expanded={aberto}>
                    <span className={`estado-topico${completo ? ' completo' : ''}`} aria-label={completo ? 'completo' : undefined} />
                    <span className="no-texto">{tp.titulo}</span>
                    {tp.exercicios.length > 0 && <small>{feitos}/{tp.exercicios.length}</small>}
                  </NavLink>
                  {aberto && (
                    <ul>
                      {tp.exercicios.map(([id, titulo]) => (
                        <li key={id}>
                          <NavLink to={`/trilha/${trilhaId}/${tp.id}/${id}`} className="no" aria-current={id === exercicioId ? 'page' : undefined}>
                            <span className={`estado-ex${feito(id) ? ' feito' : ''}`} aria-label={feito(id) ? 'resolvido' : 'não resolvido'} />
                            <span className="no-texto">{titulo}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      <h2><Icone nome="configuracoes" tamanho={16} />Ferramentas</h2>
      {FERRAMENTAS.map((f) => <NavLink key={f.rota} to={f.rota} className="no"><Icone nome={f.icone} />{f.nome}</NavLink>)}
    </nav>
  );
}
