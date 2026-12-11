import { describe, expect, it } from 'vitest';
import { arquivosDasNotas, arquivosDasSolucoes, mesclar, mesclarProgresso, montarBackup, type Tabelas } from './backup';
import { lerBackup } from './ler-backup';
import { crc32, criarZip } from './zip';
import type { ProgressoExercicio, Submissao } from './progresso';
import type { Veredito } from '../conteudo/correcao';
import type { Lang } from '../runners/types';

function sub(exercicioId: string, veredito: Veredito, criadoEm: number, extra: Partial<Submissao> = {}): Submissao {
  return {
    trilha: 'python', topico: 'lacos', exercicioId, titulo: `Título ${exercicioId}`, linguagem: 'python' as Lang,
    veredito, casosAprovados: 0, casosTotal: 2, timeMs: 3, tempoGastoMs: 1000, tentativa: 1, dicasVistas: 0,
    viuSolucao: false, codigo: `print(${criadoEm})`, criadoEm, ...extra,
  };
}

function prog(exercicioId: string, extra: Partial<ProgressoExercicio> = {}): ProgressoExercicio {
  return {
    trilha: 'python', topico: 'lacos', exercicioId, titulo: exercicioId, tentativas: 1, resolvido: false,
    dicasVistas: 0, viuSolucao: false, viuSolucaoAntes: false, atualizadoEm: 1, ...extra,
  };
}

const vazio = (): Tabelas => ({ submissoes: [], progresso: [], rascunhos: [], teoria: [], estado: [], notas: [] });
const nota = (topico: string, texto: string, atualizadoEm: number) => ({ chave: `python/${topico}`, trilha: 'python', topico, texto, atualizadoEm });

describe('zip', () => {
  it('crc32 bate com o valor de referência', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('gera cabeçalhos locais, diretório central e registro final consistentes', () => {
    const zip = criarZip([{ caminho: 'a/ção.txt', conteudo: 'olá' }, { caminho: 'b.py', conteudo: 'print(1)\n' }], new Date(2026, 11, 8, 14, 30, 10));
    const v = new DataView(zip.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    const fim = zip.length - 22;
    expect(v.getUint32(fim, true)).toBe(0x06054b50);
    expect(v.getUint16(fim + 10, true)).toBe(2);
    const inicioCentral = v.getUint32(fim + 16, true);
    expect(v.getUint32(inicioCentral, true)).toBe(0x02014b50);
    // Lê de volta o primeiro arquivo pelo cabeçalho local.
    const tamNome = v.getUint16(26, true);
    const tam = v.getUint32(18, true);
    const dec = new TextDecoder();
    expect(dec.decode(zip.slice(30, 30 + tamNome))).toBe('a/ção.txt');
    const conteudo = zip.slice(30 + tamNome, 30 + tamNome + tam);
    expect(dec.decode(conteudo)).toBe('olá');
    expect(v.getUint32(14, true)).toBe(crc32(conteudo));
    expect(v.getUint16(6, true) & 0x0800).toBe(0x0800); // nomes em UTF-8
    // Data no formato DOS: 2026-12-08 14:30:10
    expect(v.getUint16(12, true)).toBe(((2026 - 1980) << 9) | (12 << 5) | 8);
    expect(v.getUint16(10, true)).toBe((14 << 11) | (30 << 5) | 5);
  });

  it('zip vazio só tem o registro final', () => {
    expect(criarZip([])).toHaveLength(22);
  });
});

describe('lerBackup', () => {
  it('aceita o que montarBackup gera', () => {
    const dados = { ...vazio(), submissoes: [sub('a', 'aceito', 10)], progresso: [prog('a')] };
    const b = lerBackup(JSON.stringify(montarBackup(dados, new Date(0))));
    expect(b.dados.submissoes[0]).toMatchObject({ exercicioId: 'a', veredito: 'aceito' });
    expect(b.exportadoEm).toBe('1970-01-01T00:00:00.000Z');
  });

  it('guarda as notas e as submissões de pseudocódigo', () => {
    const dados = { ...vazio(), submissoes: [sub('l', 'aceito', 1, { linguagem: 'pseudocodigo' })], notas: [nota('lacos', 'for = laço contado', 7)] };
    const b = lerBackup(JSON.stringify(montarBackup(dados)));
    expect(b.dados.notas).toEqual(dados.notas);
    expect(b.dados.submissoes[0]!.linguagem).toBe('pseudocodigo');
  });

  it('backup da versão 1 (sem notas) continua importável', () => {
    const { notas: _n, ...antigo } = vazio();
    const b = lerBackup(JSON.stringify({ ...montarBackup(vazio()), versao: 1, dados: antigo }));
    expect(b.dados.notas).toEqual([]);
  });

  it.each([
    ['JSON inválido', '{', /JSON válido/],
    ['outro arquivo', '{"nome": "x"}', /não é um backup/],
    ['versão mais nova', JSON.stringify({ ...montarBackup(vazio()), versao: 99 }), /versão mais nova/],
    ['submissão sem veredito', JSON.stringify(montarBackup({ ...vazio(), submissoes: [{ ...sub('a', 'aceito', 1), veredito: 'talvez' as Veredito }] })), /dados\.submissoes\.0\.veredito/],
  ])('rejeita %s', (_nome, texto, erro) => {
    expect(() => lerBackup(texto)).toThrow(erro);
  });
});

describe('mesclar', () => {
  it('não duplica submissões que já existem e descarta os ids importados', () => {
    const comum = sub('a', 'resposta_errada', 100);
    const local = { ...vazio(), submissoes: [{ ...comum, id: 1 }] };
    const importado = { ...vazio(), submissoes: [{ ...comum, id: 7 }, { ...sub('a', 'aceito', 200), id: 8 }] };
    const r = mesclar(local, importado);
    expect(r.submissoes).toHaveLength(2);
    expect(r.submissoes[1]).not.toHaveProperty('id');
  });

  it('recalcula o progresso a partir das submissões juntadas', () => {
    // Celular: errou 1 vez. PC: errou 1 vez e acertou (em outro momento). Juntos: 3 envios, acerto no 3º.
    const local: Tabelas = { ...vazio(), submissoes: [sub('a', 'resposta_errada', 100)], progresso: [prog('a', { tentativas: 1, ultimoVeredito: 'resposta_errada', atualizadoEm: 100, dicasVistas: 2 })] };
    const importado: Tabelas = {
      ...vazio(),
      submissoes: [sub('a', 'compile_error', 150), sub('a', 'aceito', 300)],
      progresso: [prog('a', { tentativas: 2, resolvido: true, resolvidoEm: 300, tentativasAteResolver: 2, ultimoVeredito: 'aceito', atualizadoEm: 300, viuSolucao: true })],
    };
    const p = mesclar(local, importado).progresso[0]!;
    expect(p).toMatchObject({ tentativas: 3, resolvido: true, resolvidoEm: 300, tentativasAteResolver: 3, ultimoVeredito: 'aceito', dicasVistas: 2, viuSolucao: true, atualizadoEm: 300 });
  });

  it('progresso que só existe de um lado passa direto', () => {
    const p = prog('x');
    expect(mesclarProgresso(undefined, p, [])).toBe(p);
    expect(mesclarProgresso(p, undefined, [])).toBe(p);
  });

  it('rascunho mais recente vence, teoria e preferências locais ficam, último lugar mais recente vence', () => {
    const local: Tabelas = {
      ...vazio(),
      rascunhos: [{ chave: 'a:python', codigo: 'velho', atualizadoEm: 1 }, { chave: 'b:python', codigo: 'local', atualizadoEm: 9 }],
      teoria: [{ chave: 'python/lacos', trilha: 'python', topico: 'lacos', vistaEm: 5 }],
      estado: [{ chave: 'linguagemPreferida', valor: 'c' }, { chave: 'ultimoLugar', valor: { rota: '/a', em: 10 } }],
    };
    const importado: Tabelas = {
      ...vazio(),
      rascunhos: [{ chave: 'a:python', codigo: 'novo', atualizadoEm: 2 }, { chave: 'b:python', codigo: 'importado', atualizadoEm: 3 }],
      teoria: [{ chave: 'python/lacos', trilha: 'python', topico: 'lacos', vistaEm: 99 }, { chave: 'csharp/linq', trilha: 'csharp', topico: 'linq', vistaEm: 1 }],
      estado: [{ chave: 'linguagemPreferida', valor: 'python' }, { chave: 'ultimoLugar', valor: { rota: '/b', em: 20 } }],
    };
    const r = mesclar(local, importado);
    expect(Object.fromEntries(r.rascunhos.map((x) => [x.chave, x.codigo]))).toEqual({ 'a:python': 'novo', 'b:python': 'local' });
    expect(r.teoria.find((t) => t.chave === 'python/lacos')!.vistaEm).toBe(5);
    expect(r.teoria).toHaveLength(2);
    expect(Object.fromEntries(r.estado.map((e) => [e.chave, e.valor]))).toEqual({ linguagemPreferida: 'c', ultimoLugar: { rota: '/b', em: 20 } });
  });

  it('nota editada por último vence; as de um lado só passam direto', () => {
    const local = { ...vazio(), notas: [nota('lacos', 'local nova', 9), nota('funcoes', 'só aqui', 1)] };
    const importado = { ...vazio(), notas: [nota('lacos', 'importada velha', 3), nota('strings', 'só lá', 2)] };
    const r = mesclar(local, importado);
    expect(Object.fromEntries(r.notas.map((n) => [n.topico, n.texto]))).toEqual({ lacos: 'local nova', funcoes: 'só aqui', strings: 'só lá' });
  });
});

describe('notas no zip', () => {
  it('um .md por tópico, terminando com quebra de linha, sem as vazias', () => {
    const arquivos = arquivosDasNotas([nota('lacos', '# Laços\nfor e while', 1), nota('vazia', '  \n', 2)]);
    expect(arquivos).toEqual([{ caminho: 'notas/python/lacos.md', conteudo: '# Laços\nfor e while\n' }]);
  });
});

describe('soluções aceitas', () => {
  it('a última aceita de cada exercício e linguagem, em pastas trilha/tópico, com cabeçalho', () => {
    const arquivos = arquivosDasSolucoes([
      sub('a', 'aceito', new Date(2026, 0, 5).getTime(), { codigo: 'print(1)', tentativa: 2 }),
      sub('a', 'aceito', new Date(2026, 0, 6).getTime(), { codigo: 'print(2)', tentativa: 3 }),
      sub('a', 'resposta_errada', new Date(2026, 0, 7).getTime(), { codigo: 'errado' }),
      sub('soma', 'aceito', 5, { trilha: 'problemas', topico: 'matematica', linguagem: 'c', codigo: 'int main(){}' }),
      sub('b', 'resposta_errada', 6),
    ]);
    expect(arquivos.map((a) => a.caminho)).toEqual(['solucoes/problemas/matematica/soma.c', 'solucoes/python/lacos/a.py']);
    expect(arquivos[1]!.conteudo).toBe('# Título a (python / lacos) - aceito em 06/01/2026, tentativa 3\n\nprint(2)');
    expect(arquivos[0]!.conteudo).toMatch(/^\/\/ Título soma/);
  });

  it('exercício com vários arquivos vira uma pasta', () => {
    const codigo = '// ===== arquivo: pilha.h =====\nint topo(void);\n\n// ===== arquivo: main.c =====\nint main(void) {}';
    const arquivos = arquivosDasSolucoes([sub('pilha', 'aceito', 5, { trilha: 'c', topico: 'modularizacao', linguagem: 'c', codigo })]);
    expect(arquivos.map((a) => a.caminho)).toEqual(['solucoes/c/modularizacao/pilha/main.c', 'solucoes/c/modularizacao/pilha/pilha.h']);
    expect(arquivos[1]!.conteudo).toMatch(/^\/\/ Título pilha.*\n\nint topo\(void\);$/);
    expect(arquivos[0]!.conteudo).toBe('int main(void) {}');
  });
});
