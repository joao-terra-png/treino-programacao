// #/riscv: simulador livre (com o rascunho guardado no navegador), decodificador de instruções e uma cola das
// instruções, pseudo-instruções, diretivas, registradores e ecalls aceitos.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Decodificador } from '../riscv/Decodificador';
import { DIRETIVAS, ECALLS, INSTRUCOES, PSEUDO_INSTRUCOES, REGISTRADORES } from '../riscv/instrucoes';
import { Simulador } from '../riscv/Simulador';

const CHAVE = 'riscv-rascunho';
const EXEMPLO = `# Soma os elementos de um vetor e imprime o resultado.
.text
main:
    la   t1, tamanho
    lw   t1, 0(t1)        # t1 = quantos elementos
    la   t0, vetor        # t0 = endereço do vetor
    li   a0, 0            # a0 = soma
laco:
    beqz t1, fim
    lw   t2, 0(t0)        # t2 = vetor[i]
    add  a0, a0, t2
    addi t0, t0, 4        # próximo elemento (4 bytes)
    addi t1, t1, -1
    j    laco
fim:
    li   a7, 1            # ecall 1: imprime o inteiro de a0
    ecall
    li   a7, 10           # ecall 10: termina
    ecall

.data
tamanho: .word 5
vetor:   .word 3, 1, 4, 1, 5
`;

export function SimuladorRiscv() {
  const inicial = useMemo(() => localStorage.getItem(CHAVE) ?? EXEMPLO, []);
  const [busca, setBusca] = useState('');
  const b = busca.trim().toLowerCase();
  const filtrar = <T extends (string | number)[]>(l: T[]) => (b ? l.filter((x) => x.join(' ').toLowerCase().includes(b)) : l);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Simulador RISC-V</h1>
      <p className="muted">
        RV32I com a extensão M, o mesmo montador do simulador da DE0-CV e o mapa de memória dos labs: código em 0x0, <code>.data</code> em
        0x200, LEDs, displays e chaves de 0x100 a 0x1FF. Execute de uma vez ou instrução por instrução (e volte). Para aprender do zero,
        siga a <Link to="/trilha/aoc">trilha de AOC</Link>.
      </p>
      <div className="bloco">
        <Simulador codigoInicial={inicial} aoMudar={(c) => localStorage.setItem(CHAVE, c)} />
      </div>

      <h2>Decodificador de instruções</h2>
      <p className="muted">Digite uma instrução ou uma palavra de 32 bits. Clique num bit para trocá-lo e ver qual instrução vira.</p>
      <div className="bloco"><Decodificador /></div>

      <h2 id="cola" style={{ marginBottom: 6 }}>Cola</h2>
      <input type="search" className="busca" placeholder="Buscar: lw, desvio, pilha, ecall…" aria-label="Buscar na cola"
        value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="rv-cola">
        <section className="cartao">
          <h3>Instruções</h3>
          <dl>{filtrar(INSTRUCOES).map(([n, f, d]) => <div key={n}><dt className="mono">{f}</dt><dd>{d}</dd></div>)}</dl>
        </section>
        <section className="cartao">
          <h3>Pseudo-instruções</h3>
          <dl>{filtrar(PSEUDO_INSTRUCOES).map(([n, f, d]) => <div key={n}><dt className="mono">{f}</dt><dd>{d}</dd></div>)}</dl>
          <h3>Diretivas</h3>
          <dl>{filtrar(DIRETIVAS).map(([n, d]) => <div key={n}><dt className="mono">{n}</dt><dd>{d}</dd></div>)}</dl>
        </section>
        <section className="cartao">
          <h3>Registradores</h3>
          <dl>{filtrar(REGISTRADORES).map(([n, x, d]) => <div key={n}><dt className="mono">{n} ({x})</dt><dd>{d}</dd></div>)}</dl>
          <h3>Ecalls (número em a7)</h3>
          <dl>{filtrar(ECALLS).map(([n, d]) => <div key={n}><dt className="mono">{n}</dt><dd>{d}</dd></div>)}</dl>
        </section>
      </div>
    </div>
  );
}
