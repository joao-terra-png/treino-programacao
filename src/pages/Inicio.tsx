import { Link } from 'react-router-dom';
import { TRILHAS } from '../trilhas';
import { trilhaDisponivel } from '../conteudo/indice';
import { db, lerUltimoLugar, useConsulta } from '../dados/db';

export function Inicio() {
  const ultimo = useConsulta(() => lerUltimoLugar(), []);
  const progresso = useConsulta(() => db.progresso.toArray(), []);
  const resolvidosPorTrilha = new Map<string, number>();
  for (const p of progresso ?? []) if (p.resolvido) resolvidosPorTrilha.set(p.trilha, (resolvidosPorTrilha.get(p.trilha) ?? 0) + 1);
  // "Revisar hoje" simples (a repetição espaçada de verdade chega com as estatísticas, Fase 3):
  // exercícios tentados e ainda não resolvidos, dos mais recentes para os mais antigos.
  const pendentes = (progresso ?? []).filter((p) => !p.resolvido && p.tentativas > 0).sort((a, b) => b.atualizadoEm - a.atualizadoEm).slice(0, 5);
  const disponiveis = TRILHAS.filter((t) => trilhaDisponivel(t.id));
  const emBreve = TRILHAS.filter((t) => !trilhaDisponivel(t.id));

  return (
    <>
      <h1 style={{ marginTop: 0 }}>Treino de Programação</h1>
      <p className="muted">Trilhas, exercícios e simuladores para Ciência da Computação — tudo roda no navegador, inclusive offline.</p>

      <div className="grade" style={{ marginBlock: 24 }}>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Continuar de onde parei</h2>
          {ultimo ? (
            <>
              <p style={{ margin: '0 0 4px' }}><strong>{ultimo.titulo}</strong></p>
              <p className="muted" style={{ margin: '0 0 10px', fontSize: 14 }}>{ultimo.contexto}</p>
              <Link className="botao primario" to={ultimo.rota}>Continuar</Link>
            </>
          ) : (
            <>
              <p className="muted">Nada por aqui ainda. Por onde quer começar?</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link className="botao primario" to="/trilha/python/sintaxe-e-tipos">Python</Link>
                <Link className="botao primario" to="/trilha/csharp/variaveis-e-tipos">C#</Link>
              </div>
            </>
          )}
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Revisar hoje</h2>
          {pendentes.length ? (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {pendentes.map((p) => (
                <li key={p.exercicioId}>
                  <Link to={`/trilha/${p.trilha}/${p.topico}/${p.exercicioId}`}>{p.titulo}</Link>{' '}
                  <span className="muted" style={{ fontSize: 13 }}>· {p.tentativas} {p.tentativas === 1 ? 'tentativa' : 'tentativas'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Os exercícios que você tentou e ainda não acertou aparecem aqui.</p>
          )}
        </section>
      </div>

      <h2>Trilhas</h2>
      <div className="grade">
        {disponiveis.map((t) => (
          <Link key={t.id} to={`/trilha/${t.id}`} className="cartao cartao-link">
            <h3 style={{ marginTop: 0, fontSize: 17 }}>{t.titulo}</h3>
            <p className="muted" style={{ marginBottom: 8 }}>{t.descricao}</p>
            <span className="etiqueta ok">{resolvidosPorTrilha.get(t.id) ?? 0} exercícios resolvidos</span>
          </Link>
        ))}
        {emBreve.map((t) => (
          <article key={t.id} className="cartao" style={{ opacity: 0.75 }}>
            <h3 style={{ marginTop: 0, fontSize: 17 }}>{t.titulo}</h3>
            <p className="muted" style={{ marginBottom: 8 }}>{t.descricao}</p>
            <span className="etiqueta">em breve · Fase {t.fase}</span>
          </article>
        ))}
      </div>

      <section className="cartao" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Laboratório dos runners</h2>
        <p className="muted">Teste Python, C, C++ e C# rodando direto no navegador.</p>
        <Link className="botao" to="/laboratorio">Abrir</Link>
      </section>
    </>
  );
}
