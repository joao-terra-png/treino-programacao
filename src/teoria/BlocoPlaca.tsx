// Bloco :::placa da teoria: Verilog editável (com abas quando há vários arquivos) e "Rodar na placa", que abre o
// simulador DE0-CV embaixo e sintetiza. O iframe só aparece quando o aluno pede (uma página pode ter vários blocos).
import { useRef, useState } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { EditorArquivos } from '../editor/EditorArquivos';
import { PlacaDe0 } from '../de0/PlacaDe0';
import { carregarNaPlaca, type SimuladorDe0 } from '../de0/cliente';
import { errosDeSintese } from '../de0/correcao';
import type { Diagnostic } from '../runners/types';

export function BlocoPlaca({ bloco }: { bloco: Extract<BlocoTeoria, { tipo: 'placa' }> }) {
  const codigo = useRef(bloco.codigo);
  const placa = useRef<SimuladorDe0 | null>(null);
  const [aberta, setAberta] = useState(false);
  const [estado, setEstado] = useState<{ ocupado: boolean; erro?: string; diagnostics?: Diagnostic[]; rodando?: boolean }>({ ocupado: false });

  const rodar = async () => {
    setAberta(true);
    setEstado({ ocupado: true });
    // O cliente aparece quando o iframe monta (logo depois de abrir).
    for (let i = 0; !placa.current && i < 50; i++) await new Promise((r) => setTimeout(r, 50));
    if (!placa.current) { setEstado({ ocupado: false, erro: 'O simulador não abriu.' }); return; }
    const r = await carregarNaPlaca(placa.current, codigo.current, 'Exemplo da teoria', true);
    if (!r.ok) setEstado({ ocupado: false, erro: r.erro ?? 'O simulador recusou o projeto.' });
    else if (!r.sintetizado) { const e = errosDeSintese(r.erros ?? []); setEstado({ ocupado: false, erro: e.texto, diagnostics: e.diagnostics }); }
    else setEstado({ ocupado: false, rodando: true });
  };

  return (
    <div className="bloco">
      <div className="bloco-titulo">▶ Experimente na placa</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <EditorArquivos valorInicial={bloco.codigo} linguagem="verilog" rotulo="Exemplo em SystemVerilog"
        aoMudar={(c) => { codigo.current = c; }} aoRodar={() => void rodar()} diagnosticos={estado.diagnostics} />
      <div className="linha" style={{ marginTop: 8 }}>
        <button className="botao" onClick={() => void rodar()} disabled={estado.ocupado}>{estado.ocupado ? 'Sintetizando…' : '▶ Rodar na placa'}</button>
        {estado.rodando && <span className="muted" style={{ fontSize: 13 }}>Rodando: mexa nas chaves e nos botões da placa.</span>}
      </div>
      {estado.erro && <pre className="saida erro">{estado.erro}</pre>}
      {aberta && <div style={{ marginTop: 8 }}><PlacaDe0 aoCliente={(c) => { placa.current = c; }} altura="560px" paineis="placa,circuito" /></div>}
    </div>
  );
}
