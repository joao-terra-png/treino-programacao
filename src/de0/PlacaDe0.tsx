// A placa do simulador DE0-CV num iframe (modo embutido, sem o editor dele: o código fica no editor do site).
// Quem usa recebe o cliente em `aoCliente` e manda os comandos (src/de0/cliente.ts).
import { useEffect, useRef, useState } from 'react';
import { SimuladorDe0 } from './cliente';
import { URL_SIMULADOR } from './link';
import '../styles/aoc.css';

interface Props {
  aoCliente: (c: SimuladorDe0 | null) => void;
  /** Abas do simulador; a primeira abre. */
  paineis?: string;
  altura?: string;
}

/** Sem o "ready" em tanto tempo, avisa (na primeira visita o simulador precisa de internet). */
const PACIENCIA_MS = 25_000;

export function PlacaDe0({ aoCliente, paineis = 'placa,circuito,ondas', altura = '700px' }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'demorou'>('carregando');
  const [tentativa, setTentativa] = useState(0);
  const cb = useRef(aoCliente);
  cb.current = aoCliente;

  useEffect(() => {
    const c = new SimuladorDe0(frame.current!);
    let vivo = true;
    const t = setTimeout(() => { if (vivo) setEstado((e) => (e === 'pronto' ? e : 'demorou')); }, PACIENCIA_MS);
    void c.pronto.then(() => { if (vivo) setEstado('pronto'); });
    cb.current(c);
    return () => { vivo = false; clearTimeout(t); c.destruir(); cb.current(null); };
  }, [tentativa]);

  return (
    <div className="placa-de0">
      {estado !== 'pronto' && (
        <p className={estado === 'demorou' ? 'aviso-placa erro' : 'aviso-placa muted'} role="status">
          {estado === 'carregando'
            ? 'Abrindo o simulador da DE0-CV…'
            : <>O simulador não respondeu. Na primeira vez ele precisa de internet (depois funciona sem). {' '}
              <button className="botao pequeno" onClick={() => { setEstado('carregando'); setTentativa((n) => n + 1); }}>Tentar de novo</button></>}
        </p>
      )}
      <iframe key={tentativa} ref={frame} title="Simulador DE0-CV" style={{ height: altura }}
        src={`${URL_SIMULADOR}?embed=1&paineis=${paineis}`} allow="clipboard-write" />
    </div>
  );
}
