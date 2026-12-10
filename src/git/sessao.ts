// Terminal simulado: um shell mínimo (ls, cd, cat, echo > arquivo…) sobre o sistema de arquivos em memória,
// com o `git` de verdade (isomorphic-git, src/git/git.ts). Sem DOM: roda no site, nos testes e no validador.
import { FsMemoria, nomeDe, normalizar, pai } from './fs-memoria.ts';
import { executarGit, ramoAtual, raizDoRepo } from './git.ts';

export type TipoLinha = 'saida' | 'erro' | 'dica' | 'verde' | 'vermelho' | 'amarelo' | 'ciano';
export interface Linha { texto: string; tipo: TipoLinha }

/** Erro de um comando: vira linhas vermelhas e interrompe uma sequência com &&. */
export class ErroComando extends Error {
  readonly dica: string | undefined;
  constructor(mensagem: string, dica?: string) {
    super(mensagem);
    this.dica = dica;
  }
}

export interface Resultado {
  linhas: Linha[];
  ok: boolean;
  /** `clear`: a interface apaga a tela. */
  limpar?: boolean;
  /** `nano arquivo`: a interface abre o editor (caminho absoluto). */
  editar?: string;
}

export const CASA = '/home/aluno';

/** Coletor de saída de um comando. */
export class Saida {
  readonly linhas: Linha[] = [];
  silencio = false;
  out(texto = '', tipo: TipoLinha = 'saida') {
    if (!this.silencio || tipo === 'erro') for (const l of texto.split('\n')) this.linhas.push({ texto: l, tipo });
  }
}

/** Palavras de uma linha de comando: aspas, escapes e os operadores > >> && ; */
export function separarPalavras(linha: string): { palavra: string; literal: boolean }[] {
  const r: { palavra: string; literal: boolean }[] = [];
  let atual = '', tem = false, literal = false, i = 0;
  const fechar = () => { if (tem) r.push({ palavra: atual, literal }); atual = ''; tem = false; literal = false; };
  while (i < linha.length) {
    const c = linha[i]!;
    if (c === ' ' || c === '\t') { fechar(); i++; continue; }
    if (c === '#' && !tem) break;
    if (c === '"' || c === "'") {
      let fim = linha.indexOf(c, i + 1);
      // Dentro de aspas duplas, \" não fecha.
      if (c === '"') while (fim > 0 && /(^|[^\\])(\\\\)*\\$/.test(linha.slice(i + 1, fim))) fim = linha.indexOf(c, fim + 1);
      if (fim < 0) throw new ErroComando(`aspas ${c} sem fechar`);
      let s = linha.slice(i + 1, fim);
      if (c === '"') s = s.replace(/\\(["\\$`])/g, '$1');
      atual += s; tem = true; literal = true; i = fim + 1;
      continue;
    }
    const op = linha.startsWith('&&', i) ? '&&' : linha.startsWith('||', i) ? '||' : linha.startsWith('>>', i) ? '>>' : c === '>' || c === ';' ? c : null;
    if (op) { fechar(); r.push({ palavra: op, literal: false }); i += op.length; continue; }
    if (c === '\\' && i + 1 < linha.length) { atual += linha[i + 1]; tem = true; i += 2; continue; }
    atual += c; tem = true; i++;
  }
  fechar();
  return r;
}

export class Sessao {
  readonly fs = new FsMemoria();
  cwd = CASA;
  /** Relógio dos commits (segundos): começa numa data fixa e anda 1 min por commit, então os hashes se repetem. */
  relogio = 1_772_452_800;
  readonly configGlobal = new Map<string, string>([['user.name', 'Aluno'], ['user.email', 'aluno@exemplo.com']]);

  constructor() {
    this.fs.criarPastas(CASA);
  }

  /** Caminho absoluto a partir do diretório atual (com ~). */
  abs(c: string): string {
    if (c === '~' || c.startsWith('~/')) return normalizar(CASA + c.slice(1));
    return normalizar(c.startsWith('/') ? c : `${this.cwd}/${c}`);
  }

  /** Caminho para mostrar: /home/aluno/x → ~/x */
  curto(c: string): string {
    return c === CASA ? '~' : c.startsWith(`${CASA}/`) ? `~${c.slice(CASA.length)}` : c;
  }

  /** O que o prompt mostra: pasta e ramo (ou commit, com HEAD destacado). */
  async prompt(): Promise<{ pasta: string; ramo: string | null }> {
    const raiz = raizDoRepo(this, this.cwd);
    return { pasta: this.curto(this.cwd), ramo: raiz ? await ramoAtual(this, raiz) : null };
  }

  /** Executa uma linha (com && e ;). */
  async executar(linha: string): Promise<Resultado> {
    const s = new Saida();
    let ok = true;
    const extras: Omit<Resultado, 'linhas' | 'ok'> = {};
    try {
      const palavras = separarPalavras(linha);
      let grupo: typeof palavras = [];
      const comandos: { palavras: typeof palavras; sep: string }[] = [];
      for (const p of palavras) {
        if (!p.literal && (p.palavra === '&&' || p.palavra === '||' || p.palavra === ';')) { comandos.push({ palavras: grupo, sep: p.palavra }); grupo = []; }
        else grupo.push(p);
      }
      comandos.push({ palavras: grupo, sep: ';' });
      let anterior = ';';
      for (const c of comandos) {
        // Como no shell: "a && b" só roda b se a deu certo; "a || b" só se a falhou.
        const pular = (anterior === '&&' && !ok) || (anterior === '||' && ok);
        anterior = c.sep;
        if (pular) continue;
        if (!c.palavras.length) continue;
        ok = await this.umComando(c.palavras, s, extras);
      }
    } catch (e) {
      ok = false;
      relatarErro(e, s);
    }
    return { linhas: s.linhas, ok, ...extras };
  }

  private async umComando(palavras: { palavra: string; literal: boolean }[], s: Saida, extras: Omit<Resultado, 'linhas' | 'ok'>): Promise<boolean> {
    // Redirecionamento: comando > arquivo / >> arquivo
    let destino: { caminho: string; somar: boolean } | null = null;
    const k = palavras.findIndex((p) => !p.literal && (p.palavra === '>' || p.palavra === '>>'));
    if (k >= 0) {
      const alvo = palavras[k + 1];
      if (!alvo) throw new ErroComando(`erro de sintaxe: falta o arquivo depois de ${palavras[k]!.palavra}`);
      destino = { caminho: this.abs(alvo.palavra), somar: palavras[k]!.palavra === '>>' };
      palavras = [...palavras.slice(0, k), ...palavras.slice(k + 2)];
    }
    const args = this.expandir(palavras);
    const nome = args.shift();
    if (!nome) return true;
    const alvo = destino ? new Saida() : s;
    try {
      const r = await this.comando(nome, args, alvo);
      if (r === 'limpar') extras.limpar = true;
      else if (r) extras.editar = r;
    } catch (e) {
      relatarErro(e, s);
      return false;
    } finally {
      if (destino) {
        const texto = alvo.linhas.filter((l) => l.tipo !== 'erro').map((l) => l.texto).join('\n');
        s.linhas.push(...alvo.linhas.filter((l) => l.tipo === 'erro'));
        await this.escrever(destino.caminho, (texto ? `${texto}\n` : ''), destino.somar);
      }
    }
    return true;
  }

  /** ~ e * (só no último nível: "*.txt", "src/*"). */
  private expandir(palavras: { palavra: string; literal: boolean }[]): string[] {
    const r: string[] = [];
    for (const { palavra, literal } of palavras) {
      if (literal || !palavra.includes('*')) { r.push(!literal && (palavra === '~' || palavra.startsWith('~/')) ? CASA + palavra.slice(1) : palavra); continue; }
      const barra = palavra.lastIndexOf('/');
      const base = barra >= 0 ? palavra.slice(0, barra + 1) : '';
      const padrao = new RegExp(`^${palavra.slice(barra + 1).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
      const dir = this.abs(base || '.');
      const achados = this.fs.ehPasta(dir) ? this.fs.filhos(dir).filter((n) => !n.startsWith('.') && padrao.test(n)).map((n) => base + n) : [];
      r.push(...(achados.length ? achados : [palavra]));
    }
    return r;
  }

  async escrever(caminho: string, texto: string, somar = false) {
    if (this.fs.ehPasta(caminho)) throw new ErroComando(`${nomeDe(caminho)}: é um diretório`);
    if (!this.fs.ehPasta(pai(caminho))) throw new ErroComando(`${this.curto(caminho)}: arquivo ou diretório não encontrado`);
    const antes = somar && this.fs.existe(caminho) ? await this.fs.promises.readFile(caminho, 'utf8') : '';
    await this.fs.promises.writeFile(caminho, antes + texto);
  }

  async ler(caminho: string): Promise<string> {
    if (!this.fs.existe(caminho)) throw new ErroComando(`${this.curto(caminho)}: arquivo ou diretório não encontrado`);
    if (this.fs.ehPasta(caminho)) throw new ErroComando(`${this.curto(caminho)}: é um diretório`);
    return (await this.fs.promises.readFile(caminho, 'utf8')) as string;
  }

  /** Devolve "limpar", o caminho a editar ou nada. */
  private async comando(nome: string, args: string[], s: Saida): Promise<string | void> {
    const fs = this.fs;
    const opcoes = new Set(args.filter((a) => /^-[a-zA-Z]+$/.test(a)).flatMap((a) => [...a.slice(1)]));
    const resto = args.filter((a) => !/^-[a-zA-Z]+$/.test(a));
    switch (nome) {
      case 'git':
        await executarGit(this, args, s);
        return;
      case 'clear': case 'limpar': case 'cls':
        return 'limpar';
      case 'pwd':
        s.out(this.cwd);
        return;
      case 'true':
        return;
      case 'false':
        throw new ErroComando('');
      case 'cd': {
        const destino = this.abs(resto[0] ?? '~');
        if (!fs.existe(destino)) throw new ErroComando(`cd: ${resto[0]}: arquivo ou diretório não encontrado`);
        if (!fs.ehPasta(destino)) throw new ErroComando(`cd: ${resto[0]}: não é um diretório`);
        this.cwd = destino;
        return;
      }
      case 'ls': case 'dir': {
        const alvos = resto.length ? resto : ['.'];
        for (const a of alvos) {
          const c = this.abs(a);
          if (!fs.existe(c)) throw new ErroComando(`ls: não foi possível acessar '${a}': arquivo ou diretório não encontrado`);
          if (!fs.ehPasta(c)) { s.out(a); continue; }
          if (alvos.length > 1) s.out(`${a}:`);
          const nomes = fs.filhos(c).filter((n) => opcoes.has('a') || !n.startsWith('.'));
          if (opcoes.has('a')) nomes.unshift('.', '..');
          if (nomes.length) s.out(nomes.map((n) => (n !== '.' && n !== '..' && fs.ehPasta(`${c}/${n}`) ? `${n}/` : n)).join('  '), 'ciano');
        }
        return;
      }
      case 'cat': case 'type': {
        if (!resto.length) throw new ErroComando('cat: diga o arquivo (ex.: cat README.md)');
        for (const a of resto) {
          const t = await this.ler(this.abs(a));
          if (t) s.out(t.replace(/\n$/, ''));
        }
        return;
      }
      case 'echo': {
        let partes = args;
        const e = partes[0] === '-e';
        if (e || partes[0] === '-n') partes = partes.slice(1);
        const t = partes.join(' ');
        s.out(e ? t.replace(/\\n/g, '\n').replace(/\\t/g, '\t') : t);
        return;
      }
      case 'touch':
        if (!resto.length) throw new ErroComando('touch: diga o arquivo');
        for (const a of resto) {
          const c = this.abs(a);
          await this.escrever(c, fs.existe(c) ? await this.ler(c) : '');
        }
        return;
      case 'mkdir':
        if (!resto.length) throw new ErroComando('mkdir: diga o nome da pasta');
        for (const a of resto) {
          const c = this.abs(a);
          if (fs.existe(c)) {
            if (opcoes.has('p')) continue;
            throw new ErroComando(`mkdir: não foi possível criar o diretório '${a}': o arquivo já existe`);
          }
          if (!opcoes.has('p') && !fs.ehPasta(pai(c))) throw new ErroComando(`mkdir: não foi possível criar o diretório '${a}': arquivo ou diretório não encontrado`);
          await fs.promises.mkdir(c, { recursive: true });
        }
        return;
      case 'rm': case 'del': {
        if (!resto.length) throw new ErroComando('rm: diga o que apagar');
        for (const a of resto) {
          const c = this.abs(a);
          if (!fs.existe(c)) { if (opcoes.has('f')) continue; throw new ErroComando(`rm: não foi possível remover '${a}': arquivo ou diretório não encontrado`); }
          if (fs.ehPasta(c) && !opcoes.has('r')) throw new ErroComando(`rm: não foi possível remover '${a}': é um diretório (use rm -r)`);
          if (c === '/' || c === CASA) throw new ErroComando('rm: melhor não apagar essa pasta 🙂');
          if (this.cwd === c || this.cwd.startsWith(`${c}/`)) this.cwd = pai(c);
          fs.apagarTudo(c);
        }
        return;
      }
      case 'mv': case 'cp': {
        if (resto.length !== 2) throw new ErroComando(`${nome}: use ${nome} origem destino`);
        const de = this.abs(resto[0]!);
        let para = this.abs(resto[1]!);
        if (fs.ehPasta(para)) para = `${para}/${nomeDe(de)}`;
        if (nome === 'mv') {
          if (!fs.existe(de)) throw new ErroComando(`mv: não foi possível obter estado de '${resto[0]}': arquivo ou diretório não encontrado`);
          if (fs.existe(para)) fs.apagarTudo(para);
          fs.mover(de, para);
        } else await this.escrever(para, await this.ler(de));
        return;
      }
      case 'nano': case 'vim': case 'vi': case 'code': case 'notepad': case 'editar': {
        if (!resto[0]) throw new ErroComando(`${nome}: diga o arquivo (ex.: nano README.md)`);
        const c = this.abs(resto[0]);
        if (fs.ehPasta(c)) throw new ErroComando(`${resto[0]}: é um diretório`);
        if (!fs.ehPasta(pai(c))) throw new ErroComando(`${resto[0]}: a pasta não existe`);
        return c;
      }
      case 'ajuda': case 'help':
        s.out(AJUDA);
        return;
      default:
        throw new ErroComando(`${nome}: comando não encontrado`, 'digite "ajuda" para ver os comandos deste terminal');
    }
  }
}

function relatarErro(e: unknown, s: Saida) {
  if (e instanceof ErroComando) {
    if (e.message) s.out(e.message, 'erro');
    if (e.dica) s.linhas.push({ texto: `dica: ${e.dica}`, tipo: 'dica' });
  } else {
    s.out(`erro inesperado: ${e instanceof Error ? e.message : String(e)}`, 'erro');
  }
}

const AJUDA = `Comandos deste terminal (simulado, com o git de verdade):
  ls [-a] [pasta]        lista os arquivos           cd pasta        entra numa pasta (cd .. volta)
  pwd                    mostra a pasta atual        cat arquivo     mostra o conteúdo
  mkdir [-p] pasta       cria uma pasta              touch arquivo   cria um arquivo vazio
  echo "texto" > arq     escreve num arquivo         echo "x" >> arq acrescenta uma linha
  nano arquivo           abre o editor               rm [-r] caminho apaga
  mv origem destino      move/renomeia               clear           limpa a tela
  git ...                git help lista os comandos do git`;

