// Bloco :::arduino da teoria: o sketch num editor pequeno e a placa simulada com os componentes do bloco.
import { useCallback, useMemo, useRef, useState } from 'react';
import { Markdown } from '../components/Markdown';
import { Editor } from '../editor/Editor';
import type { BlocoTeoria } from '../conteudo/teoria';
import type { Diagnostic, RunResult } from '../runners/types';
import { SimuladorArduino } from './SimuladorArduino';
import { lerComponentes } from './componentes';

type Bloco = Extract<BlocoTeoria, { tipo: 'arduino' }>;

export function BlocoArduino({ bloco }: { bloco: Bloco }) {
  const codigo = useRef(bloco.codigo);
  const [diag, setDiag] = useState<Diagnostic[]>([]);
  const [pedido, setPedido] = useState(0);
  const componentes = useMemo(() => { try { return lerComponentes(bloco.componentes); } catch { return []; } }, [bloco.componentes]);
  const aoResultado = useCallback((r: RunResult | null) => setDiag(r?.diagnostics ?? []), []);
  return (
    <div className="bloco ard-bloco">
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <Editor valorInicial={bloco.codigo} linguagem="arduino" rotulo="Sketch do Arduino" aoMudar={(c) => { codigo.current = c; }}
        aoRodar={() => setPedido((p) => p + 1)} diagnosticos={diag} alturaMax="420px" />
      <SimuladorArduino codigo={() => codigo.current} componentes={componentes} roteiro={bloco.roteiro} aoResultado={aoResultado} pedidoRodar={pedido} />
    </div>
  );
}
