// Guia de Git: #/git — um terminal livre (repositório de exemplo com ramo e remoto) e a cola de comandos pesquisável.
// Clicar num exemplo da cola põe o comando na linha do terminal (sem rodar: o aluno lê e aperta Enter).
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GRUPOS_COLA, PREPARACAO_GUIA, buscarNaCola } from '../git/cola';
import { Terminal, type TerminalHandle } from '../git/Terminal';

export function GuiaGit() {
  const t = useRef<TerminalHandle>(null);
  const [busca, setBusca] = useState('');
  const itens = useMemo(() => buscarNaCola(busca), [busca]);
  const grupos = GRUPOS_COLA.map((g) => [g, itens.filter((i) => i.grupo === g)] as const).filter(([, l]) => l.length);

  return (
    <div className="guia-git">
      <h1 style={{ marginTop: 0 }}>Guia de Git</h1>
      <p className="muted">
        Um terminal com Git de verdade (rodando no navegador) e um repositório de exemplo em <code>~/projeto</code>, com um ramo
        <code> feature</code> e um remoto. Pode quebrar à vontade: <strong>Recomeçar</strong> volta tudo. Clique num exemplo da cola
        para levá-lo ao terminal. Para aprender do zero, siga a <Link to="/trilha/git">trilha de Git</Link>.
      </p>
      <div className="bloco">
        <div className="bloco-titulo linha">
          <span>⌨ Terminal livre</span>
          <span className="espaco" />
          <button className="botao pequeno" onClick={() => t.current?.recomecar()}>Recomeçar</button>
        </div>
        <Terminal ref={t} preparacao={PREPARACAO_GUIA} pasta="~/projeto" rotulo="Terminal de Git" />
      </div>

      <h2 id="cola" style={{ marginBottom: 6 }}>Cola de comandos</h2>
      <input
        type="search" className="busca" placeholder="Buscar: merge, desfazer, remoto, conflito…" aria-label="Buscar na cola"
        value={busca} onChange={(e) => setBusca(e.target.value)}
      />
      {!grupos.length && <p className="muted">Nada encontrado para “{busca}”.</p>}
      {grupos.map(([g, lista]) => (
        <section key={g}>
          <h3 className="guia-grupo">{g}</h3>
          <div className="guia-cola">
            {lista.map((i) => (
              <article key={i.comando} className="cartao guia-item">
                <h4><code>{i.comando}</code></h4>
                <p>{i.descricao}</p>
                <ul className="guia-exemplos">
                  {i.exemplos.map((x) => (
                    <li key={x}>
                      <button className="guia-exemplo" title="Levar para o terminal" onClick={() => t.current?.sugerir(x)}>
                        <code>{x}</code>
                      </button>
                    </li>
                  ))}
                </ul>
                {i.erros && (
                  <ul className="guia-erros">
                    {i.erros.map((e) => <li key={e}>⚠ {e}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
