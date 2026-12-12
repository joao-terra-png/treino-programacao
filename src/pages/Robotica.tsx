// #/robotica: o robô programado com o Arduino da Fase 16 numa arena 2D. Arenas prontas (cada uma com um sketch que
// resolve), "Minha arena" com o editor e o replay. Sketch e arena ficam no navegador.
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Editor, type EditorHandle } from '../editor/Editor';
import { EXEMPLOS_ROBO } from '../robotica/exemplos';
import { SimuladorRobo } from '../robotica/SimuladorRobo';
import { EditorArena } from '../robotica/EditorArena';
import type { Diagnostic, RunResult } from '../runners/types';

const CHAVE = 'robotica-sketch';
const CHAVE_ARENA = 'robotica-arena';
const CHAVE_MINHA = 'robotica-minha-arena';
const MINHA = -1;
const ARENA_INICIAL_MINHA = 'arena 200 120\ninicio 30 60 0\nchegada 170 60 10\ntempo 20s\nobjetivo chegar\nobjetivo batidas 0\n';

export function Robotica() {
  const codigo = useRef(localStorage.getItem(CHAVE) ?? EXEMPLOS_ROBO[0]!.sketch);
  const editor = useRef<EditorHandle>(null);
  const [escolha, setEscolha] = useState(() => Number(localStorage.getItem(CHAVE_ARENA) ?? 0));
  const [minha, setMinha] = useState(() => localStorage.getItem(CHAVE_MINHA) ?? ARENA_INICIAL_MINHA);
  const [editando, setEditando] = useState(false);
  const [pedido, setPedido] = useState(0);
  const [diagnosticos, setDiagnosticos] = useState<Diagnostic[]>([]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const arena = escolha === MINHA ? minha : (EXEMPLOS_ROBO[escolha] ?? EXEMPLOS_ROBO[0]!).arena;

  const mudarCodigo = (c: string) => {
    codigo.current = c;
    clearTimeout(t.current);
    t.current = setTimeout(() => localStorage.setItem(CHAVE, c), 400);
  };
  const escolher = (i: number) => {
    setEscolha(i);
    localStorage.setItem(CHAVE_ARENA, String(i));
    if (i === MINHA) return;
    setEditando(false);
    const ex = EXEMPLOS_ROBO[i];
    if (ex && ex.sketch !== codigo.current && confirm(`Trocar o sketch pelo exemplo de "${ex.nome}"?`)) {
      editor.current?.definir(ex.sketch);
      mudarCodigo(ex.sketch);
    }
  };
  const mudarMinha = (texto: string) => { setMinha(texto); localStorage.setItem(CHAVE_MINHA, texto); };
  const editar = () => {
    if (escolha !== MINHA) {
      // Começa a minha arena a partir da que está na tela.
      if (!confirm('Copiar esta arena para "Minha arena" e editar? A sua arena anterior será trocada.')) return;
      mudarMinha(arena);
      setEscolha(MINHA);
      localStorage.setItem(CHAVE_ARENA, String(MINHA));
    }
    setEditando((e) => !e || escolha !== MINHA);
  };
  // Rodar sai do editor: o simulador volta e roda na arena editada.
  const rodar = () => { setEditando(false); setPedido((p) => p + 1); };
  const aoResultado = useCallback((r: RunResult | null) => setDiagnosticos(r?.diagnostics ?? []), []);

  return (
    <div>
      <h1 className="instrucao">Robótica</h1>
      <p className="muted">
        Um robô de duas rodas com sensores de linha, ultrassom, para-choque e encoders, programado com o Arduino (biblioteca
        <code> Robo.h</code>). A simulação roda com o relógio simulado e depois o replay mostra o que aconteceu. Teoria e exercícios na trilha{' '}
        <Link to="/trilha/eletronica">Eletrônica, Arduino e Robótica</Link>.
      </p>
      <div className="linha robo-barra-topo">
        <label>Arena{' '}
          <select value={escolha} onChange={(e) => escolher(Number(e.target.value))}>
            {EXEMPLOS_ROBO.map((ex, i) => <option key={ex.nome} value={i}>{ex.nome}</option>)}
            <option value={MINHA}>Minha arena</option>
          </select>
        </label>
        <button className="botao" onClick={rodar} aria-keyshortcuts="Control+Enter">▶ Rodar</button>
        <button className="botao" aria-pressed={editando && escolha === MINHA} onClick={editar}>Editar arena</button>
      </div>
      <div className="robo-pagina">
        <section className="cartao" aria-label="Sketch do robô">
          <Editor ref={editor} valorInicial={codigo.current} linguagem="arduino" rotulo="Sketch do robô" aoMudar={mudarCodigo}
            aoRodar={rodar} diagnosticos={diagnosticos} alturaMin="300px" alturaMax="70vh" />
        </section>
        <section className="cartao" aria-label={editando && escolha === MINHA ? 'Editor de arena' : 'Arena e replay'}>
          {editando && escolha === MINHA
            ? <EditorArena texto={minha} aoMudar={mudarMinha} />
            : <SimuladorRobo codigo={() => codigo.current} arena={arena} pedidoRodar={pedido} aoResultado={aoResultado} />}
        </section>
      </div>
      <details className="cartao" style={{ marginTop: 16 }}>
        <summary>Os pinos do robô</summary>
        <p className="muted" style={{ fontSize: 14 }}>Os de um kit com ponte H L298N, então o mesmo sketch roda num robô de verdade ligado assim.</p>
        <ul style={{ fontSize: 14 }}>
          <li>Motor esquerdo: velocidade em <code>D5</code> (PWM), sentido em <code>D4</code> e <code>D7</code>.</li>
          <li>Motor direito: velocidade em <code>D6</code>, sentido em <code>D8</code> e <code>D9</code>.</li>
          <li>Encoders nas interrupções <code>D2</code> (esquerdo) e <code>D3</code> (direito): 40 bordas por volta, uns 0,51 cm cada.</li>
          <li>Cinco sensores de linha em <code>A0</code> (esquerda) a <code>A4</code> (direita): branco ≈ 100, preto ≈ 900.</li>
          <li>Ultrassom: trig em <code>D11</code>, echo em <code>D12</code>. Para-choque em <code>D10</code> (LOW quando bate).</li>
        </ul>
      </details>
    </div>
  );
}
