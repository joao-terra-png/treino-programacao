// #/arduino: editor de sketch livre, a placa simulada com os componentes escolhidos, exemplos e o monitor serial de uma
// placa de verdade (Web Serial). O sketch e os componentes ficam no navegador.
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Editor, type EditorHandle } from '../editor/Editor';
import { SimuladorArduino } from '../arduino/SimuladorArduino';
import { SerialReal } from '../arduino/SerialReal';
import { EXEMPLOS_ARDUINO } from '../arduino/exemplos';
import { ErroComponentes, TIPOS_COMPONENTE, lerComponentes, type Componente } from '../arduino/componentes';
import type { Diagnostic, RunResult } from '../runners/types';

const CHAVE = 'arduino-sketch';
const CHAVE_COMP = 'arduino-componentes';

/** O que o menu "Adicionar" acrescenta (o aluno troca os pinos no texto). */
const MODELO_COMPONENTE: Record<keyof typeof TIPOS_COMPONENTE, string> = {
  led: 'led D13 vermelho', rgb: 'rgb D9 D10 D11', botao: 'botao D2', pot: 'pot A0', ldr: 'ldr A1', temperatura: 'temperatura A2',
  buzzer: 'buzzer D8', servo: 'servo D9', lcd: 'lcd D12 D11 D5 D4 D3 D2', seg7: 'seg7 D2 D3 D4 D5 D6 D7 D8', ultrassom: 'ultrassom D7 D6',
  motor: 'motor D5 D6 D7',
};

export function Arduino() {
  const codigo = useRef(localStorage.getItem(CHAVE) ?? EXEMPLOS_ARDUINO[0]!.codigo);
  const [textoComp, setTextoComp] = useState(localStorage.getItem(CHAVE_COMP) ?? EXEMPLOS_ARDUINO[0]!.componentes);
  const editor = useRef<EditorHandle>(null);
  const [diagnosticos, setDiagnosticos] = useState<Diagnostic[]>([]);
  const [pedido, setPedido] = useState(0);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);

  const lido = useMemo((): { componentes: Componente[]; erro: string } => {
    try { return { componentes: lerComponentes(textoComp), erro: '' }; } catch (e) {
      return { componentes: [], erro: e instanceof ErroComponentes ? e.message : String(e) };
    }
  }, [textoComp]);

  const mudarCodigo = (c: string) => {
    codigo.current = c;
    clearTimeout(t.current);
    t.current = setTimeout(() => localStorage.setItem(CHAVE, c), 400);
  };
  const mudarComp = (c: string) => { setTextoComp(c); localStorage.setItem(CHAVE_COMP, c); };
  const carregar = (i: number) => {
    const ex = EXEMPLOS_ARDUINO[i];
    if (!ex || !confirm(`Trocar o sketch atual pelo exemplo "${ex.nome}"?`)) return;
    editor.current?.definir(ex.codigo);
    mudarCodigo(ex.codigo);
    mudarComp(ex.componentes);
  };
  const aoResultado = useCallback((r: RunResult | null) => setDiagnosticos(r?.diagnostics ?? []), []);

  return (
    <div>
      <h1 className="instrucao">Arduino</h1>
      <p className="muted">
        Escreva o sketch, escolha os componentes e rode: o programa compila de verdade (C++ com a API do Arduino) e roda numa placa
        simulada. Teoria e exercícios na trilha <Link to="/trilha/eletronica">Eletrônica, Arduino e Robótica</Link>.
      </p>
      <div className="ard-pagina">
        <section className="cartao" aria-label="Sketch">
          <div className="linha" style={{ gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            <select aria-label="Exemplos" value="" onChange={(e) => carregar(Number(e.target.value))}>
              <option value="" disabled>Exemplos…</option>
              {EXEMPLOS_ARDUINO.map((ex, i) => <option key={ex.nome} value={i}>{ex.nome}</option>)}
            </select>
            <span className="espaco" />
            <span className="muted" style={{ fontSize: 13 }}>Ctrl+Enter roda</span>
          </div>
          <Editor ref={editor} valorInicial={codigo.current} linguagem="arduino" rotulo="Sketch do Arduino" aoMudar={mudarCodigo}
            aoRodar={() => setPedido((p) => p + 1)} diagnosticos={diagnosticos} alturaMin="260px" alturaMax="60vh" />
          <div className="ard-componentes" style={{ marginTop: 12 }}>
            <div className="linha" style={{ gap: 6 }}>
              <label htmlFor="ard-comp"><b>Componentes</b> <span className="muted">(um por linha: tipo e pinos)</span></label>
              <span className="espaco" />
              <select aria-label="Adicionar componente" value="" onChange={(e) => {
                const m = MODELO_COMPONENTE[e.target.value as keyof typeof MODELO_COMPONENTE];
                if (m) mudarComp(textoComp.trim() ? `${textoComp.trimEnd()}\n${m}` : m);
              }}>
                <option value="" disabled>Adicionar…</option>
                {Object.entries(TIPOS_COMPONENTE).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
              </select>
            </div>
            <textarea id="ard-comp" value={textoComp} onChange={(e) => mudarComp(e.target.value)} spellCheck={false} />
            {lido.erro && <p className="ard-erro" role="alert">{lido.erro}</p>}
          </div>
        </section>
        <section className="cartao" aria-label="Placa simulada">
          <SimuladorArduino codigo={() => codigo.current} componentes={lido.componentes} aoResultado={aoResultado} pedidoRodar={pedido} />
        </section>
      </div>
      <section className="cartao" style={{ marginTop: 16 }} aria-label="Placa de verdade">
        <h2 style={{ fontSize: 17, marginTop: 0 }}>Placa de verdade</h2>
        <p className="muted" style={{ fontSize: 14 }}>Grave o sketch pela IDE do Arduino e converse com a placa pelo USB aqui (o mesmo monitor serial).</p>
        <SerialReal />
      </section>
    </div>
  );
}
