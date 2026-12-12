// Monitor serial de uma placa de verdade (Web Serial: Chrome e Edge no computador). O site não grava o sketch na placa:
// grave pela IDE do Arduino e use isto para ver e mandar texto. Pedir a porta precisa de um clique (o navegador pergunta).
import { useEffect, useRef, useState } from 'react';
import { MonitorSerial } from './MonitorSerial';

interface PortaSerial {
  open(o: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}
interface WebSerial { requestPort(): Promise<PortaSerial> }

const serial = (): WebSerial | undefined => (navigator as Navigator & { serial?: WebSerial }).serial;
const VELOCIDADES = [9600, 19200, 38400, 57600, 115200];

export function SerialReal() {
  const [texto, setTexto] = useState('');
  const [baud, setBaud] = useState(9600);
  const [estado, setEstado] = useState<'desligado' | 'conectando' | 'conectado'>('desligado');
  const [erro, setErro] = useState('');
  const porta = useRef<PortaSerial | null>(null);
  const leitor = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);

  const desconectar = async () => {
    try { await leitor.current?.cancel(); } catch { /* a porta já fechou */ }
    leitor.current = null;
    try { await porta.current?.close(); } catch { /* idem */ }
    porta.current = null;
    setEstado('desligado');
  };
  useEffect(() => () => { void desconectar(); }, []);

  const conectar = async () => {
    const s = serial();
    if (!s) return;
    setErro('');
    setEstado('conectando');
    try {
      const p = await s.requestPort();
      await p.open({ baudRate: baud });
      porta.current = p;
      setEstado('conectado');
      const dec = new TextDecoder();
      while (p.readable && porta.current === p) {
        const r = p.readable.getReader();
        leitor.current = r;
        try {
          for (;;) {
            const { value, done } = await r.read();
            if (done) break;
            setTexto((t) => (t + dec.decode(value, { stream: true })).slice(-200_000));
          }
        } finally { r.releaseLock(); }
      }
    } catch (e) {
      // Cancelar a escolha da porta não é erro.
      if (!(e instanceof DOMException && e.name === 'NotFoundError')) setErro(e instanceof Error ? e.message : String(e));
      await desconectar();
    }
  };

  const enviar = async (t: string) => {
    const w = porta.current?.writable?.getWriter();
    if (!w) return;
    try { await w.write(new TextEncoder().encode(t)); } finally { w.releaseLock(); }
  };

  if (!serial()) return <p className="muted">Este navegador não tem Web Serial: use o Chrome ou o Edge no computador para conversar com uma placa de verdade pelo USB.</p>;
  return (
    <div className="ard-serial">
      <div className="linha" style={{ gap: 6, flexWrap: 'wrap' }}>
        {estado === 'conectado'
          ? <button className="botao" onClick={() => void desconectar()}>Desconectar</button>
          : <button className="botao primario" onClick={() => void conectar()} disabled={estado === 'conectando'}>{estado === 'conectando' ? 'Conectando…' : 'Conectar à placa'}</button>}
        <label className="muted">Velocidade{' '}
          <select value={baud} onChange={(e) => setBaud(Number(e.target.value))} disabled={estado !== 'desligado'}>
            {VELOCIDADES.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <span className="muted" role="status" style={{ fontSize: 13 }}>{estado === 'conectado' ? 'conectado' : ''}</span>
      </div>
      {erro && <p className="ard-erro">{erro}</p>}
      <MonitorSerial texto={texto} aoLimpar={() => setTexto('')} rotulo="Serial da placa" {...(estado === 'conectado' ? { aoEnviar: (t: string) => void enviar(t) } : {})} />
    </div>
  );
}
