import { useState } from 'react';
import { Link } from 'react-router-dom';
import { carregarTrilha } from '../conteudo/carregar';
import { TAGS, type Tag } from '../conteudo/schema';
import { VEREDITO_TEXTO } from '../conteudo/correcao';
import { useCarregar } from '../components/useCarregar';
import { db, useConsulta } from '../dados/db';
import {
  agrupar, atividadePorDia, distribuicaoErros, porLinguagem, porTopico, porTrilha, resumo, revisarHoje, sequencias,
  topicosMaisFracos, TIPOS_ERRO, type Grupo,
} from '../dados/estatisticas';
import { rotaDaTrilha, rotaDoExercicio, TRILHA_PROBLEMAS } from '../dados/rotas';
import { LANG_LABEL } from '../runners';
import type { Lang } from '../runners/types';
import { TRILHAS } from '../trilhas';
import { Calendario } from '../estatisticas/Calendario';
import { Dados } from '../estatisticas/Dados';
import { RevisarHoje } from '../estatisticas/RevisarHoje';
import { dataHora, duracao, plural, porcento, umaCasa } from '../estatisticas/formato';

const tituloTrilha = (id: string) => TRILHAS.find((t) => t.id === id)?.titulo ?? id;

/** Títulos dos tópicos ("python/lacos" -> "Laços"), lidos dos trilha.json das trilhas que aparecem nos dados. */
function useTitulosTopicos(trilhas: string[]): Map<string, string> {
  const carga = useCarregar(async () => {
    const m = new Map<string, string>();
    for (const id of trilhas) {
      if (id === TRILHA_PROBLEMAS) {
        for (const [tag, titulo] of Object.entries(TAGS)) m.set(`${id}/${tag}`, titulo);
        continue;
      }
      try {
        for (const t of (await carregarTrilha(id)).topicos) m.set(`${id}/${t.id}`, t.titulo);
      } catch { /* trilha que saiu do site: fica o id */ }
    }
    return m;
  }, [trilhas.join()]);
  return carga.estado === 'ok' ? carga.valor : new Map();
}

export function Estatisticas() {
  const subs = useConsulta(() => db.submissoes.toArray(), []);
  const progresso = useConsulta(() => db.progresso.toArray(), []);
  const [agora] = useState(() => Date.now());
  const trilhasComDados = [...new Set((subs ?? []).map((s) => s.trilha))].sort();
  const titulos = useTitulosTopicos(trilhasComDados);

  if (!subs || !progresso) return <p className="muted">Carregando…</p>;
  const r = resumo(subs, progresso);
  const atividade = atividadePorDia(subs);
  const seq = sequencias(atividade.keys(), agora);
  const topicos = agrupar(subs, porTopico);
  const fracos = topicosMaisFracos(topicos);
  const erros = distribuicaoErros(subs);
  const totalErros = TIPOS_ERRO.reduce((s, t) => s + erros[t], 0);
  const nomeTopico = (chave: string) => {
    const [trilha = '', topico = ''] = chave.split('/');
    return `${tituloTrilha(trilha)} · ${titulos.get(chave) ?? TAGS[topico as Tag] ?? topico}`;
  };

  return (
    <>
      <nav className="migalhas"><Link to="/">Início</Link> ›</nav>
      <h1 style={{ margin: '4px 0 16px' }}>Estatísticas</h1>

      {subs.length === 0 ? (
        <p className="cartao muted">
          Ainda não há envios. Resolva um exercício (botão <strong>Enviar</strong>) e o seu desempenho aparece aqui.
          Se você tem um backup de outro aparelho, importe-o em “Seus dados”, lá embaixo.
        </p>
      ) : (
        <>
          <div className="numeros">
            <Numero valor={String(r.resolvidos)} rotulo={r.resolvidos === 1 ? 'exercício resolvido' : 'exercícios resolvidos'} detalhe={`${r.resolvidosSemAjuda} sem dica nem solução`} />
            <Numero valor={porcento(r.taxaAcerto)} rotulo="taxa de acerto" detalhe={`${r.aceitas} de ${plural(r.submissoes, 'envio')}`} />
            <Numero valor={r.mediaTentativas === null ? '—' : umaCasa(r.mediaTentativas)} rotulo="envios até acertar" detalhe="média nos resolvidos" />
            <Numero valor={plural(seq.atual, 'dia')} rotulo="sequência atual" detalhe={`maior: ${seq.maior} · ${plural(r.diasAtivos, 'dia ativo', 'dias ativos')}`} />
            <Numero valor={duracao(r.tempoGastoMs)} rotulo="tempo nos exercícios" detalhe="somando os envios" />
          </div>

          <section className="cartao secao">
            <h2>Atividade</h2>
            <Calendario atividade={atividade} agora={agora} />
          </section>

          <div className="grade-2">
            <section className="cartao secao">
              <h2>Revisar hoje</h2>
              <RevisarHoje itens={revisarHoje(subs, agora)} agora={agora} />
            </section>
            <section className="cartao secao">
              <h2>Tópicos mais fracos</h2>
              {fracos.length ? (
                <ul className="lista-simples">
                  {fracos.map((g) => (
                    <li key={g.chave}>
                      <span>{nomeTopico(g.chave)}</span>
                      <span className="muted">{porcento(g.taxaAcerto)} de acerto · {g.resolvidos}/{g.tentados} resolvidos</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Nenhum tópico com acerto baixo (contam os tópicos com pelo menos 3 envios).</p>
              )}
            </section>
          </div>

          <div className="grade-2">
            <section className="cartao secao">
              <h2>Por trilha</h2>
              <TabelaGrupos grupos={agrupar(subs, porTrilha)} nome={(k) => <Link to={rotaDaTrilha(k)}>{tituloTrilha(k)}</Link>} />
            </section>
            <section className="cartao secao">
              <h2>Por linguagem</h2>
              <TabelaGrupos grupos={agrupar(subs, porLinguagem)} nome={(k) => LANG_LABEL[k as Lang] ?? k} />
            </section>
          </div>

          <section className="cartao secao">
            <h2>Tipos de erro</h2>
            {totalErros === 0 ? <p className="muted">Nenhum envio errado até agora.</p> : (
              <table className="tabela-barras">
                <tbody>
                  {TIPOS_ERRO.map((t) => (
                    <tr key={t}>
                      <th scope="row">{VEREDITO_TEXTO[t]}</th>
                      <td className="celula-barra"><Barra fracao={erros[t] / totalErros} /></td>
                      <td className="num">{erros[t]}</td>
                      <td className="num muted">{porcento(erros[t] / totalErros)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="cartao secao">
            <h2>Por tópico</h2>
            <TabelaGrupos grupos={topicos} nome={nomeTopico} />
          </section>

          <section className="cartao secao">
            <h2>Histórico dos exercícios</h2>
            <HistoricoExercicios progresso={progresso} nomeTopico={nomeTopico} />
          </section>
        </>
      )}

      <section className="cartao secao">
        <h2>Seus dados</h2>
        <Dados submissoes={subs} />
      </section>
    </>
  );
}

function Numero({ valor, rotulo, detalhe }: { valor: string; rotulo: string; detalhe: string }) {
  return (
    <div className="cartao numero">
      <div className="valor">{valor}</div>
      <div>{rotulo}</div>
      <div className="muted" style={{ fontSize: 13 }}>{detalhe}</div>
    </div>
  );
}

/** Barra horizontal de uma série só (magnitude): o número fica escrito ao lado. */
function Barra({ fracao }: { fracao: number }) {
  return <div className="barra-dado" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(1, fracao)) * 100}%` }} /></div>;
}

function TabelaGrupos({ grupos, nome }: { grupos: Grupo[]; nome: (chave: string) => React.ReactNode }) {
  return (
    <div className="rolagem-x">
      <table className="tabela-barras">
        <thead>
          <tr><th>Nome</th><th>Taxa de acerto</th><th className="num">Envios</th><th className="num">Resolvidos</th><th className="num" title="Média de envios até o primeiro acerto">Até acertar</th></tr>
        </thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={g.chave}>
              <th scope="row">{nome(g.chave)}</th>
              <td className="celula-barra"><span className="linha" style={{ flexWrap: 'nowrap' }}><Barra fracao={g.taxaAcerto} /><span className="num">{porcento(g.taxaAcerto)}</span></span></td>
              <td className="num">{g.submissoes}</td>
              <td className="num">{g.resolvidos}/{g.tentados}</td>
              <td className="num">{g.mediaTentativas === null ? '—' : umaCasa(g.mediaTentativas)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoricoExercicios({ progresso, nomeTopico }: { progresso: import('../dados/progresso').ProgressoExercicio[]; nomeTopico: (k: string) => string }) {
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const lista = progresso
    .filter((p) => p.tentativas > 0)
    .filter((p) => !termo || p.titulo.toLowerCase().includes(termo) || nomeTopico(`${p.trilha}/${p.topico}`).toLowerCase().includes(termo))
    .sort((a, b) => b.atualizadoEm - a.atualizadoEm);
  return (
    <>
      <input type="search" className="busca" placeholder="Buscar exercício ou tópico…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar no histórico" />
      <div className="rolagem-x">
        <table>
          <thead><tr><th>Exercício</th><th>Onde</th><th className="num">Envios</th><th>Situação</th><th>Último envio</th></tr></thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.exercicioId}>
                <td><Link to={`/historico/${p.exercicioId}`}>{p.titulo}</Link></td>
                <td className="muted"><Link to={rotaDoExercicio(p)} className="muted">{nomeTopico(`${p.trilha}/${p.topico}`)}</Link></td>
                <td className="num">{p.tentativas}</td>
                <td>{p.resolvido ? <span className="ok">✓ resolvido{p.viuSolucaoAntes ? ' (com a solução)' : ''}</span> : <span className="muted">não resolvido</span>}</td>
                <td className="muted">{dataHora(p.atualizadoEm)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lista.length === 0 && <p className="muted">Nada encontrado.</p>}
    </>
  );
}
