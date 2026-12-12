// #/circuitos: o simulador de circuitos elétricos livre (o circuito fica no navegador) com exemplos prontos.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorEletrico } from '../eletronica/EditorEletrico';

const CHAVE = 'circuitos-texto';

/** Exemplos (o primeiro é o padrão). Pontos da grade: + da fonte em cima, terra embaixo. */
export const EXEMPLOS_CIRCUITO: { nome: string; texto: string }[] = [
  { nome: 'LED com resistor e chave', texto: 'V V1 4,4 4,12 5\nG 4,12\nW 4,4 8,4\nS S1 8,4 12,4 fechada\nR R1 12,4 18,4 220\nW 18,4 22,4\nD LED1 22,4 22,12 vermelho\nW 22,12 4,12\n' },
  { nome: 'Divisor de tensão', texto: 'V V1 4,4 4,12 12\nG 4,12\nW 4,4 10,4\nR R1 10,4 10,8 1k\nR R2 10,8 10,12 2k\nW 10,12 4,12\nN Vout 10,8\n' },
  { nome: 'Série e paralelo', texto: 'V V1 4,4 4,12 9\nG 4,12\nR R1 4,4 10,4 100\nR R2 10,4 10,12 220\nW 10,4 16,4\nR R3 16,4 16,12 330\nW 16,12 10,12\nW 10,12 4,12\n' },
  { nome: 'Carga e descarga do capacitor', texto: 'V V1 4,4 4,12 5\nG 4,12\nS S1 4,4 8,4 fechada\nR R1 8,4 14,4 1k\nC C1 14,4 14,12 1m\nW 14,12 4,12\nR R2 14,4 20,4 1k\nS S2 20,4 20,12 aberta\nW 20,12 14,12\nN Vc 14,4\n' },
  { nome: 'Indutor (RL)', texto: 'V V1 4,4 4,12 10\nG 4,12\nS S1 4,4 8,4 aberta\nR R1 8,4 14,4 100\nL L1 14,4 14,12 100\nW 14,12 4,12\n' },
  { nome: 'Potenciômetro', texto: 'V V1 4,4 4,12 5\nG 4,12\nW 4,4 12,4\nP P1 12,4 12,10 10k 0.5\nW 12,10 12,12\nW 12,12 4,12\nN Cursor 10,7\n' },
  { nome: 'Transistor como chave', texto: 'V V1 4,2 4,14 5\nG 4,14\nW 4,2 16,2\nR R1 16,2 16,6 330\nD LED1 16,6 16,8 vermelho\nQ Q1 14,10\nW 16,12 16,14\nW 16,14 4,14\nS S1 4,2 4,6 aberta\nR RB 4,6 10,6 10k\nW 10,6 10,10\nW 10,10 14,10\n' },
  { nome: 'PWM no LED', texto: 'F F1 4,4 4,12 5 100 25\nG 4,12\nR R1 4,4 12,4 220\nD LED1 12,4 12,12 verde\nW 12,12 4,12\n' },
  { nome: 'Pull-up com botão', texto: 'V V1 4,4 4,12 5\nG 4,12\nW 4,4 12,4\nR R1 12,4 12,8 10k\nN Pino 12,8\nS S1 12,8 12,12 aberta\nW 12,12 4,12\n' },
];

export function Circuitos() {
  const salvo = useRef(localStorage.getItem(CHAVE) ?? EXEMPLOS_CIRCUITO[0]!.texto);
  const [versao, setVersao] = useState(0);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mudar = (texto: string) => {
    clearTimeout(t.current);
    t.current = setTimeout(() => localStorage.setItem(CHAVE, texto), 400);
  };
  const carregar = (texto: string) => {
    clearTimeout(t.current);
    salvo.current = texto;
    localStorage.setItem(CHAVE, texto);
    setVersao((v) => v + 1);
  };
  return (
    <div>
      <h1 className="instrucao">Simulador de circuitos</h1>
      <p className="muted">Escolha uma peça e arraste de um ponto da grade a outro; clique numa peça para ver tensão, corrente e potência.
        A cor dos fios mostra a tensão (verde = mais alta, cinza = 0 V) e os pontos amarelos andam com a corrente. Teoria na trilha{' '}
        <Link to="/trilha/eletronica">Eletrônica, Arduino e Robótica</Link>.</p>
      <EditorEletrico key={versao} inicial={salvo.current} aoMudar={mudar} extras={(
        <>
          <span className="el-sep" />
          <select aria-label="Exemplos" value="" onChange={(e) => {
            const ex = EXEMPLOS_CIRCUITO[Number(e.target.value)];
            if (ex && confirm(`Trocar o circuito atual pelo exemplo "${ex.nome}"?`)) carregar(ex.texto);
          }}>
            <option value="" disabled>Exemplos…</option>
            {EXEMPLOS_CIRCUITO.map((ex, i) => <option key={ex.nome} value={i}>{ex.nome}</option>)}
          </select>
          <button className="botao pequeno" onClick={() => { if (confirm('Apagar o circuito todo?')) carregar(''); }}>Limpar</button>
        </>
      )} />
    </div>
  );
}
