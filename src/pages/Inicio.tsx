import { Link } from 'react-router-dom';
import { TRILHAS } from '../trilhas';

export function Inicio() {
  return (
    <>
      <h1 style={{ marginTop: 0 }}>Treino de Programação</h1>
      <p className="muted">Trilhas, exercícios e simuladores para Ciência da Computação — tudo roda no navegador, inclusive offline.</p>

      <div className="grade" style={{ marginBlock: 24 }}>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Continuar de onde parei</h2>
          <p className="muted">Nada por aqui ainda. Os exercícios chegam na Fase 1.</p>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Revisar hoje</h2>
          <p className="muted">A revisão espaçada aparece depois das primeiras submissões.</p>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Laboratório dos runners</h2>
          <p className="muted">Teste Python, C, C++ e C# rodando direto no navegador.</p>
          <Link className="botao primario" to="/laboratorio">Abrir</Link>
        </section>
      </div>

      <h2>Trilhas</h2>
      <div className="grade">
        {TRILHAS.map((t) => (
          <article key={t.id} className="cartao">
            <h3 style={{ marginTop: 0, fontSize: 17 }}>{t.titulo}</h3>
            <p className="muted" style={{ marginBottom: 8 }}>{t.descricao}</p>
            <span className="etiqueta">em breve · Fase {t.fase}</span>
          </article>
        ))}
      </div>
    </>
  );
}
