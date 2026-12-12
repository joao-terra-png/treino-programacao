import { describe, expect, it } from 'vitest';
import { descreverObjetivo, ErroArena, lerArena, raio, segmentosSolidos, textoDaArena } from './arena';
import { CM_POR_BORDA, Mundo, posicaoDaLinha, ROBO } from './mundo';

const ARENA = `# comentário
arena 200 120
inicio 30 60 0
linha 30 60 170 60
parede 100 0 100 30
caixa 150 80 20 20
objeto 60 60
chegada 170 60 10
vaga 10 10 30 24 90
tempo 15s
ruido 0.02
objetivo chegar
objetivo batidas 0
`;

describe('arena em texto', () => {
  it('lê e escreve de volta', () => {
    const a = lerArena(ARENA);
    expect(a.largura).toBe(200);
    expect(a.linhas[0]).toEqual([{ x: 30, y: 60 }, { x: 170, y: 60 }]);
    expect(a.caixas).toHaveLength(1);
    expect(a.tempo).toBe(15);
    expect(a.objetivos.map((o) => o.tipo)).toEqual(['chegar', 'batidas']);
    expect(lerArena(textoDaArena(a))).toEqual(a);
    expect(descreverObjetivo(a.objetivos[0]!, a)).toBe('Chegar à chegada em até 15 s');
  });

  it('explica os erros com a linha', () => {
    expect(() => lerArena('inicio 1 2 3')).toThrow(/primeira linha/);
    expect(() => lerArena('arena 200 120\nparede 1 2 3')).toThrow(/linha 2: "parede" precisa de 4 números/);
    expect(() => lerArena('arena 200 120\nobjetivo voar')).toThrow(ErroArena);
    expect(() => lerArena('arena 200 120\nobjetivo chegar')).toThrow(/precisa de uma "chegada"/);
  });

  it('acha a parede na frente pelo raio', () => {
    const a = lerArena('arena 200 120\nparede 100 0 100 120');
    expect(raio({ x: 30, y: 60 }, 0, segmentosSolidos(a))).toBeCloseTo(70);
    expect(raio({ x: 30, y: 60 }, Math.PI, segmentosSolidos(a))).toBeCloseTo(30);
  });
});

describe('mundo do robô', () => {
  const vazia = (extra = '') => lerArena(`arena 300 200\ninicio 50 100 0\n${extra}`);

  it('anda reto na velocidade máxima e os encoders contam a distância', () => {
    const m = new Mundo(vazia());
    m.avancar(2, 255, 255);
    expect(m.x).toBeGreaterThan(50 + ROBO.vmax * (2 - ROBO.tau) - 1); // menos o atraso da partida
    expect(m.y).toBeCloseTo(100);
    expect(Math.abs(m.bordasE * CM_POR_BORDA - (m.x - 50))).toBeLessThan(1);
  });

  it('não sai do lugar com PWM abaixo da zona morta e gira no lugar com rodas opostas', () => {
    const m = new Mundo(vazia());
    m.avancar(1, 25, 25);
    expect(m.x).toBeCloseTo(50);
    m.avancar(0.3, -150, 150); // ≈ 3,5 rad/s: uns 40° em 0,3 s com a partida
    expect(m.x).toBeCloseTo(50, 0);
    expect(m.graus).toBeGreaterThan(30);
  });

  it('bate na parede, conta uma batida, aperta o para-choque e patina', () => {
    const m = new Mundo(vazia('parede 80 0 80 200'));
    m.avancar(3, 200, 200);
    expect(m.x).toBeCloseTo(80 - ROBO.raio, 0);
    expect(m.batidas).toHaveLength(1);
    expect(m.bateu).toBe(true);
    const antes = m.bordasE;
    m.avancar(0.5, 200, 200);
    expect(m.bordasE).toBeGreaterThan(antes);
    m.avancar(1, -200, -200);
    expect(m.bateu).toBe(false);
    expect(m.batidas).toHaveLength(1);
  });

  it('o ultrassom mede até a parede (da frente do corpo)', () => {
    const m = new Mundo(vazia('parede 150 0 150 200'));
    expect(m.medirDistancia()).toBeCloseTo(150 - 50 - ROBO.raio, 0);
  });

  it('sensores de linha: preto no do meio e a posição da linha', () => {
    const m = new Mundo(lerArena('arena 200 120\ninicio 30 60 0\nlinha 0 60 200 60'));
    expect(m.linha[2]).toBe(900);
    expect(m.linha[0]).toBe(100);
    expect(posicaoDaLinha(m.linha)).toBeCloseTo(0);
    // Linha 2 cm à esquerda do robô (y maior = esquerda quando ele olha para +x).
    const m2 = new Mundo(lerArena('arena 200 120\ninicio 30 58 0\nlinha 0 60 200 60'));
    expect(posicaoDaLinha(m2.linha)!).toBeLessThan(-0.5);
    expect(posicaoDaLinha([100, 100, 100, 100, 100])).toBeNull();
  });

  it('objetivos: chegar encerra; parar na posição pede o robô parado', () => {
    const m = new Mundo(vazia('chegada 120 100 8\nobjetivo chegar'));
    while (!m.cumpriuTudo() && m.t < 5) m.avancar(0.01, 200, 200);
    expect(m.chegada).not.toBeNull();
    expect(m.resultados()[0]!.ok).toBe(true);

    const p = new Mundo(vazia('objetivo posicao 50 100 2'));
    expect(p.cumpriuTudo()).toBe(false);
    p.avancar(0.6, 0, 0);
    expect(p.cumpriuTudo()).toBe(true);
  });

  it('o mesmo ruído a cada execução (a correção não pode sortear)', () => {
    const a = lerArena('arena 200 120\ninicio 30 60 0\nlinha 0 60 200 60\nruido 0.05');
    const r1 = new Mundo(a), r2 = new Mundo(a);
    r1.avancar(1, 150, 150); r2.avancar(1, 150, 150);
    expect(r1.linha).toEqual(r2.linha);
  });
});

describe('PID do bloco', () => {
  it('na pista em onda o P segue a linha; começando fora dela, o D tira o balanço', async () => {
    const { simularPid } = await import('./pid');
    const { ARENA_PID } = await import('./exemplos');
    expect(simularPid(lerArena(ARENA_PID), { kp: 60, ki: 0, kd: 0, base: 150 }).rastro.naLinha!).toBeGreaterThan(90);
    const reta = lerArena('arena 240 100\ninicio 10 46 0\nlinha 0 50 240 50\ntempo 6s');
    const cruzamentos = (kd: number) => {
      const es = simularPid(reta, { kp: 60, ki: 0, kd, base: 180 }).erros;
      return es.filter((x, i) => i > 0 && x.e !== 0 && Math.sign(x.e) !== Math.sign(es[i - 1]!.e)).length;
    };
    expect(cruzamentos(3)).toBeLessThan(cruzamentos(0));
  });
});
