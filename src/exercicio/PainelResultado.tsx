import { VEREDITO_TEXTO, type ResultadoCaso, type ResultadoCorrecao, type Veredito } from '../conteudo/correcao';

const CLASSE: Record<Veredito, string> = {
  aceito: 'ok', resposta_errada: 'erro', compile_error: 'erro', runtime_error: 'erro', timeout: 'aviso',
};

const ICONE: Record<Veredito, string> = {
  aceito: '✓', resposta_errada: '✗', compile_error: '✗', runtime_error: '✗', timeout: '⏱',
};

const mostrar = (s: string | null) => (s === null ? '(fim da saída)' : s === '' ? '(linha vazia)' : s);

function Caso({ c, aberto }: { c: ResultadoCaso; aberto: boolean }) {
  const nome = c.oculto ? `Caso oculto ${c.indice + 1}` : `Caso ${c.indice + 1}`;
  return (
    <details className="caso" open={aberto && !c.oculto}>
      <summary>
        <span className={CLASSE[c.veredito]} aria-hidden>{ICONE[c.veredito]}</span>
        <span>{nome}</span>
        <span className={`${CLASSE[c.veredito]}`} style={{ fontSize: 14 }}>{VEREDITO_TEXTO[c.veredito]}</span>
        <span className="espaco" />
        <span className="muted" style={{ fontSize: 13 }}>{c.timeMs} ms</span>
      </summary>
      {c.oculto ? (
        <div className="corpo"><p className="muted" style={{ margin: 0, fontSize: 14 }}>
          A entrada deste caso fica escondida. {c.veredito !== 'aceito' && 'Pense em casos especiais: zero, negativos, valores repetidos, o maior e o menor possível…'}
        </p>{c.stderr && c.veredito !== 'resposta_errada' && <pre className="saida erro" style={{ gridColumn: '1 / -1' }}>{c.stderr}</pre>}</div>
      ) : (
        <div className="corpo">
          {c.diferenca && (
            <div className="diferenca">
              Linha {c.diferenca.linha}: esperado <code>{mostrar(c.diferenca.esperado)}</code>, seu programa imprimiu <code>{mostrar(c.diferenca.obtido)}</code>.
              {c.diferenca.dica && <> {c.diferenca.dica}</>}
            </div>
          )}
          <div><span className="rotulo">Entrada</span><pre className="saida">{c.entrada || <span className="muted">(vazia)</span>}</pre></div>
          <div><span className="rotulo">Saída esperada</span><pre className="saida">{c.esperado}</pre></div>
          <div><span className="rotulo">Sua saída</span><pre className="saida">{c.obtido || <span className="muted">(nada)</span>}</pre></div>
          {c.stderr && <pre className="saida erro" style={{ gridColumn: '1 / -1' }}>{c.stderr}</pre>}
        </div>
      )}
    </details>
  );
}

export function PainelResultado({ r, envio }: { r: ResultadoCorrecao; envio: boolean }) {
  const aprovados = r.casos.filter((c) => c.veredito === 'aceito').length;
  const total = r.casos.length + r.naoExecutados;
  const primeiraFalha = r.casos.findIndex((c) => c.veredito !== 'aceito');
  return (
    <div className="resultado" aria-live="polite">
      <div className="linha">
        <span className={`veredito ${CLASSE[r.veredito]}`}>
          {r.veredito === 'aceito' && envio ? '🎉 Aceito!' : VEREDITO_TEXTO[r.veredito]}
        </span>
        <span className="muted" style={{ fontSize: 14 }}>
          {envio ? 'Envio' : 'Teste com os casos visíveis'} · {aprovados} de {total} casos · {r.timeMs} ms
        </span>
      </div>
      {r.veredito === 'aceito' && !envio && (
        <p className="muted" style={{ fontSize: 14, margin: '4px 0' }}>Passou nos casos visíveis. Agora envie para rodar os casos ocultos também.</p>
      )}
      {r.casos.map((c) => <Caso key={c.indice} c={c} aberto={c.indice === primeiraFalha} />)}
      {r.naoExecutados > 0 && (
        <p className="muted" style={{ fontSize: 14 }}>
          {r.naoExecutados} caso(s) não rodaram: a correção para no primeiro erro de sintaxe ou tempo esgotado.
        </p>
      )}
    </div>
  );
}
