import { describe, expect, it } from 'vitest';
import { buscarNaCola, COLA, PREPARACAO_GUIA } from './cola';
import { prepararSessao } from './rodar';
import { corrigirGit } from './verificar';

describe('corrigirGit', () => {
  it('afirmar falso reprova; outro erro vira runtime_error; tudo certo é aceito', async () => {
    const s = await prepararSessao('git init -q projeto\ncd projeto\necho a > a.txt\ngit add .\ngit commit -qm "A"');
    const v = (codigo: string) => ({ descricao: 'x', codigo, oculto: false });
    const opcoes = { pasta: '~/projeto', comandos: [] };
    expect((await corrigirGit([v("afirmar((await commits())[0].titulo === 'A', 'não')")], s, opcoes)).veredito).toBe('aceito');
    const errada = await corrigirGit([v("afirmar(await ramoAtual() === 'dev', 'Você não está no dev.')")], s, opcoes);
    expect(errada.veredito).toBe('resposta_errada');
    expect(errada.casos[0]!.obtido).toBe('Você não está no dev.');
    expect((await corrigirGit([v('null.x')], s, opcoes)).veredito).toBe('runtime_error');
  });
});

describe('cola de comandos', () => {
  it('busca sem acento e por várias palavras', () => {
    expect(buscarNaCola('conflito').map((i) => i.comando)).toContain('git merge');
    expect(buscarNaCola('gaveta pop').map((i) => i.comando)).toEqual(['git stash']);
    expect(buscarNaCola('historico').length).toBeGreaterThan(0);
  });

  it('todo exemplo é um comando que o terminal conhece', async () => {
    for (const item of COLA) {
      for (const ex of item.exemplos) {
        const s = await prepararSessao(PREPARACAO_GUIA);
        const r = await s.executar(ex);
        const texto = r.linhas.map((l) => l.texto).join('\n');
        expect(texto, ex).not.toMatch(/não é um comando|comando não encontrado|ainda não tem esse comando|subcomando desconhecido/);
      }
    }
  });
});
