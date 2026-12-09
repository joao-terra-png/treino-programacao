import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TRILHAS } from '../trilhas';
import { trilhaDisponivel } from '../conteudo/indice';
import { db, lerUltimoLugar, useConsulta } from '../dados/db';
import { revisarHoje } from '../dados/estatisticas';
import { rotaDaTrilha } from '../dados/rotas';
import { RevisarHoje } from '../estatisticas/RevisarHoje';

export function Inicio() {
  const ultimo = useConsulta(() => lerUltimoLugar(), []);
  const progresso = useConsulta(() => db.progresso.toArray(), []);
  const subs = useConsulta(() => db.submissoes.toArray(), []);
  const [agora] = useState(() => Date.now());
  const resolvidosPorTrilha = new Map<string, number>();
  for (const p of progresso ?? []) if (p.resolvido) resolvidosPorTrilha.set(p.trilha, (resolvidosPorTrilha.get(p.trilha) ?? 0) + 1);
  // Repetição espaçada simples (src/dados/estatisticas.ts): não resolvidos e revisões vencidas.
  const revisar = subs ? revisarHoje(subs, agora) : [];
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
                <Link className="botao primario" to="/trilha/logica/algoritmos-e-pseudocodigo">Lógica</Link>
                <Link className="botao" to="/problemas">Problemas gerais</Link>
              </div>
            </>
          )}
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Revisar hoje</h2>
          {subs && <RevisarHoje itens={revisar} agora={agora} limite={5} />}
        </section>
      </div>

      <h2>Trilhas</h2>
      <div className="grade">
        {disponiveis.map((t) => (
          <Link key={t.id} to={rotaDaTrilha(t.id)} className="cartao cartao-link">
            <h3 style={{ marginTop: 0, fontSize: 17 }}>{t.titulo}</h3>
            <p className="muted" style={{ marginBottom: 8 }}>{t.descricao}</p>
            <span className="etiqueta ok">
              {resolvidosPorTrilha.get(t.id) ?? 0} {t.id === 'problemas' ? 'problema' : 'exercício'}{resolvidosPorTrilha.get(t.id) === 1 ? ' resolvido' : 's resolvidos'}
            </span>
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

      <div className="grade" style={{ marginTop: 24 }}>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Estatísticas e backup</h2>
          <p className="muted">Acertos por trilha e tópico, tipos de erro, calendário de atividade e o histórico de cada exercício. Exporte seus dados para levar a outro aparelho.</p>
          <Link className="botao" to="/estatisticas">Ver estatísticas</Link>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Visualizações de algoritmos</h2>
          <p className="muted">Veja algoritmos rodando passo a passo, com a sua entrada, o código em quatro linguagens e as variáveis.</p>
          <Link className="botao" to="/visualizacoes">Abrir</Link>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Laboratório dos runners</h2>
          <p className="muted">Teste Python, C, C++, C# e pseudocódigo rodando direto no navegador.</p>
          <Link className="botao" to="/laboratorio">Abrir</Link>
        </section>
      </div>
    </>
  );
}
