import { describe, expect, it } from 'vitest';
import { rodarScript } from './rodar';
import { Sessao } from './sessao';

/** Roda as linhas numa sessão nova (ou na dada) e devolve a saída; falha o teste se algum comando der erro. */
async function rodar(linhas: string[], s = new Sessao()) {
  const r = await rodarScript(linhas.join('\n'), s);
  if (r.status !== 'ok') throw new Error(r.stderr);
  return { saida: r.stdout, s };
}

/** Roda um comando só e devolve se deu certo e o texto (saída + erros). */
async function um(s: Sessao, cmd: string) {
  const r = await s.executar(cmd);
  return { ok: r.ok, texto: r.linhas.map((l) => l.texto).join('\n') };
}

const repo = ['git init -q p', 'cd p', 'echo a > a.txt', 'git add .', 'git commit -qm "A"'];

describe('commits e histórico', () => {
  it('os hashes se repetem (relógio fixo), para o rascunho poder ser refeito', async () => {
    const x = await rodar([...repo, 'git log --oneline']);
    const y = await rodar([...repo, 'git log --oneline']);
    expect(x.saida).toBe(y.saida);
    expect(x.saida).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) A\n$/);
  });

  it('status -s mostra stage e área de trabalho separados', async () => {
    const { saida } = await rodar(['git init -q p', 'cd p', 'echo 1 > nota.txt', 'git add .', 'git commit -qm "x"', 'echo 2 > nota.txt', 'git add .', 'echo 3 > nota.txt', 'echo b > b.txt', 'git status -s']);
    expect(saida).toBe('MM nota.txt\n?? b.txt\n');
  });

  it('log filtra por autor e por arquivo; -p mostra o diff; show rev:arquivo mostra a versão antiga', async () => {
    const { s } = await rodar([
      'git init -q p', 'cd p', 'git config user.name "Bia"', 'echo a > x.txt', 'git add .', 'git commit -qm "Um"',
      'git config user.name "Caio"', 'echo b >> x.txt', 'echo z > y.txt', 'git add .', 'git commit -qm "Dois"',
    ]);
    expect((await um(s, 'git log --author=bia --oneline')).texto).toMatch(/ Um$/);
    expect((await um(s, 'git log --oneline y.txt')).texto).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) Dois$/);
    expect((await um(s, 'git log -p -n 1')).texto).toContain('+z');
    expect((await um(s, 'git show HEAD~1:x.txt')).texto).toBe('a');
    expect((await um(s, 'git show HEAD~1:y.txt')).ok).toBe(false);
  });
});

describe('ramos e merge', () => {
  it('avanço rápido sem --no-ff, commit de merge com --no-ff', async () => {
    const base = [...repo, 'git switch -qc f', 'echo b > b.txt', 'git add .', 'git commit -qm "B"', 'git switch -q main'];
    expect((await rodar([...base, 'git merge f'])).saida).toContain('Fast-forward');
    const { s } = await rodar([...base, 'git merge -q --no-ff f']);
    expect((await um(s, 'git log --oneline -n 1')).texto).toContain("Merge branch 'f'");
    expect((await um(s, 'git show')).texto).toMatch(/^Merge: [0-9a-f]{7} [0-9a-f]{7}$/m);
  });

  it('conflito: marcadores com HEAD, add de vários arquivos resolve todos e o resto já vai para o stage', async () => {
    const { s } = await rodar([
      'git init -q p', 'cd p', 'echo t > t.txt', 'echo c > c.txt', 'echo l > l.txt', 'git add .', 'git commit -qm "0"',
      'git switch -qc ana', 'echo T-ana > t.txt', 'echo C-ana > c.txt', 'echo L-ana > l.txt', 'echo n > novo.txt', 'git add .', 'git commit -qm "Ana"',
      'git switch -q main', 'echo T-eu > t.txt', 'echo C-eu > c.txt', 'git commit -qam "Eu"', 'echo solto > solto.txt',
    ]);
    const m = await um(s, 'git merge ana');
    expect(m.ok).toBe(false);
    expect(m.texto).toContain('CONFLITO (conteúdo): conflito de mesclagem em t.txt');
    expect((await um(s, 'cat t.txt')).texto).toBe('<<<<<<< HEAD\nT-eu\n=======\nT-ana\n>>>>>>> ana');
    expect((await um(s, 'git status -s')).texto).toBe('UU c.txt\nUU t.txt\nM  l.txt\nA  novo.txt\n?? solto.txt');
    expect((await um(s, 'git commit --no-edit')).ok).toBe(false);
    await rodar(['echo T > t.txt', 'echo C > c.txt', 'git add t.txt c.txt', 'git commit --no-edit'], s);
    expect((await um(s, 'git status -s')).texto).toBe('?? solto.txt');
    expect((await um(s, 'git log --oneline -n 1')).texto).toContain("Merge branch 'ana'");
  });

  it('merge --abort volta ao estado anterior', async () => {
    const { s } = await rodar([...repo, 'git switch -qc x', 'echo X > a.txt', 'git commit -qam "X"', 'git switch -q main', 'echo Y > a.txt', 'git commit -qam "Y"', 'git merge x || true', 'git merge --abort']);
    expect((await um(s, 'cat a.txt')).texto).toBe('Y');
    expect((await um(s, 'git status -s')).texto).toBe('');
  });
});

describe('desfazer e gaveta', () => {
  it('revert cria um commit que volta o arquivo', async () => {
    const { s } = await rodar([...repo, 'echo b > a.txt', 'git commit -qam "B"', 'echo c > c.txt', 'git add .', 'git commit -qm "C"', 'git revert HEAD~1']);
    expect((await um(s, 'cat a.txt')).texto).toBe('a');
    expect((await um(s, 'git log --oneline -n 1')).texto).toContain('Revert "B"');
    expect((await um(s, 'ls')).texto).toContain('c.txt');
  });

  it('reset --soft deixa as mudanças no stage', async () => {
    const { saida } = await rodar([...repo, 'echo 2 > a.txt', 'git commit -qam "Dois"', 'git reset -q --soft HEAD~1', 'git status -s']);
    expect(saida).toBe('M  a.txt\n');
  });

  it('stash list com -m mostra só a mensagem, como o git', async () => {
    const { saida } = await rodar([...repo, 'echo b >> a.txt', 'git stash -q -m "primeira"', 'echo c >> a.txt', 'git stash -q', 'git stash list']);
    expect(saida).toMatch(/^stash@\{0\}: WIP on main: [0-9a-f]{7} A\nstash@\{1\}: On main: primeira\n$/);
  });
});

describe('remotos', () => {
  const github = [
    'git init -q --bare /github/t/r.git', 'git clone -q https://github.com/t/r.git eu', 'git clone -q git@github.com:t/r.git colega',
    'cd colega', 'echo a > a.txt', 'git add .', 'git commit -qm "A"', 'git push -q',
    'cd ../eu', 'git pull -q',
  ];

  it('clone de repositório vazio já segue o origin; HTTPS e SSH apontam para o mesmo repositório', async () => {
    const { s } = await rodar(github);
    expect((await um(s, 'git log --oneline')).texto).toMatch(/\(HEAD -> main, origin\/main\) A$/);
  });

  it('push recusado quando o remoto andou; pull + push resolve', async () => {
    const { s } = await rodar([...github, 'cd ../colega', 'echo c > c.txt', 'git add .', 'git commit -qm "C"', 'git push -q', 'cd ../eu', 'echo e > e.txt', 'git add .', 'git commit -qm "E"']);
    const p = await um(s, 'git push');
    expect(p.ok).toBe(false);
    expect(p.texto).toContain('[rejeitado]');
    await rodar(['git pull -q --no-edit', 'git push -q', 'cd ../colega', 'git pull -q'], s);
    expect((await um(s, 'ls')).texto).toContain('e.txt');
  });

  it('remote rename leva junto os ramos remotos e o upstream', async () => {
    const { s } = await rodar([...repo, 'git init -q --bare /github/a/r.git', 'git remote add githb git@github.com:a/r.git', 'git push -q -u githb main', 'git remote rename githb origin']);
    expect((await um(s, 'git remote')).texto).toBe('origin');
    expect((await um(s, 'git status')).texto).toContain("atualizado com 'origin/main'");
  });
});

describe('shell', () => {
  it('&&, || e aspas escapadas', async () => {
    const s = new Sessao();
    expect((await um(s, 'false && echo nao || echo sim')).texto).toBe('sim');
    expect((await um(s, 'true || echo nao')).texto).toBe('');
    expect((await um(s, 'echo "#include \\"a.h\\"" > m.c && cat m.c')).texto).toBe('#include "a.h"');
  });
});
