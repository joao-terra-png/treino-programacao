// Valida todo o conteúdo de content/ (trilhas e problemas gerais):
//  1. schema (zod) e regras entre arquivos (src/conteudo/estrutura.ts);
//  2. roda cada solução de referência em todos os casos de teste e confere a saída;
//  3. roda os blocos da teoria: "executar" (não pode dar erro, a não ser ":::executar erro"),
//     "preveja" (a saída tem de bater) e "lacuna" com ```saida (preenchida com as respostas oficiais);
//     "visualizar", "passo-a-passo", "teste-de-mesa" e "tabela-verdade" só precisam montar sem erro;
//     "complexidade", "teorema-mestre", "medicao" e "corrida" precisam citar funções/algoritmos que existem;
//  4. exercícios de teste de mesa, tabela-verdade e estado: o programa/expressão precisa montar a tabela, e
//     cada marco das perguntas de estado precisa acontecer com a entrada dada; as perguntas de simulacao (AOC)
//     precisam ter resposta calculada pelo simulador.
// Também avisa se o código inicial de um exercício já passar em todos os testes.
//
// Uso: npm run validar-conteudo [-- filtro]   (filtro = trecho do caminho ou do id do exercício)
//
// O Node importa os .ts de src/ direto (remoção de tipos nativa do Node ≥ 22.18). Python roda no
// pacote npm "pyodide", na mesma versão do runner do navegador e com o mesmo harness (sem limite de
// tempo real: uma solução Python com laço infinito trava o script; o CI tem timeout).
// C# roda no MESMO runtime .NET WebAssembly do site (public/runtimes/csharp, gerado por
// "npm run build:csharp"), num worker_thread com timeout de verdade (scripts/csharp-worker.mjs).
// C e C++ rodam no MESMO clang do YoWASP (pacote npm na versão do runner do navegador) e com o mesmo
// código de compilação/execução (src/runners/clang-nucleo.ts); sem timeout real, como o Python.
// Pseudocódigo roda no próprio interpretador (src/pseudo), com um limite de passos no lugar do timeout.
// JavaScript e HTML (trilha Web) rodam num Chrome/Edge de verdade (playwright-core, sem baixar navegador: usa o
// instalado) com as MESMAS funções do site (src/runners/js-nucleo.ts e web-nucleo.ts); as verificações de DOM
// também (src/conteudo/correcao-dom.ts). CHROME_CANAL=chrome|msedge escolhe o navegador.
// Git roda no MESMO terminal simulado do site (src/git: isomorphic-git sobre um sistema de arquivos em memória):
// a preparação de cada exercício, a solução (comandos) e as verificações do repositório.
// RISC-V roda no MESMO montador e simulador do site (src/riscv; o rvasm/rvdis de src/riscv/vendor lidos do disco):
// a solução de cada exercício precisa rodar até o fim e cada variação precisa mudar o estado conferido. A lógica
// digital (expressão, circuito, máquina de estados) usa as mesmas correções do site (src/digital/correcao.ts).
// Verilog roda no MESMO simulador DE0-CV do site (o do GitHub Pages, no modo embutido, dentro do Chrome): a solução de
// cada exercício precisa passar em todos os vetores, e os blocos :::placa precisam sintetizar. Precisa de internet.
// SQL roda no MESMO sql.js do site (pacote npm; o site baixa o .wasm da mesma versão) com o mesmo código
// (src/runners/sql-nucleo.ts) e os bancos de content/bancos; o back-end usa o mesmo Express simulado.
import { readdir, readFile } from 'node:fs/promises';
import { Worker } from 'node:worker_threads';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMINHO_CHAMADOS, CAMINHO_PROBLEMAS, validarEstrutura } from '../src/conteudo/estrutura.ts';
import { corrigir, VEREDITO_TEXTO } from '../src/conteudo/correcao.ts';
import { compararSaida } from '../src/conteudo/comparador.ts';
import { preencherLacunas } from '../src/conteudo/teoria.ts';
import { PYTHON_HARNESS } from '../src/runners/python-harness.ts';
import { compilarClang, executarWasm, resultadoCompilacaoClang } from '../src/runners/clang-nucleo.ts';
import { executarPseudo } from '../src/pseudo/index.ts';
import { rastrear } from '../src/pseudo/execucao.ts';
import { montarTesteDeMesa } from '../src/pseudo/teste-de-mesa.ts';
import { montarTabelaVerdade } from '../src/pseudo/tabela-verdade.ts';
import { CORREDORES, VISUALIZACAO } from '../src/visualizacao/registro.ts';
import { lerEntradaTexto, lerGrafo, lerVetor, todosOsPassos } from '../src/visualizacao/tipos.ts';
import { respostasEstado } from '../src/visualizacao/estado.ts';
import { ALGORITMO_MEDIDO } from '../src/analise/medicao.ts';
import { teoremaMestre } from '../src/analise/complexidade.ts';
import { executarJs } from '../src/runners/js-nucleo.ts';
import { apiSimulada, montarDocumento, resultadoDoIframe, rodarNoIframe } from '../src/runners/web-nucleo.ts';
import { corrigirDom } from '../src/conteudo/correcao-dom.ts';
import { prepararSessao, rodarScript } from '../src/git/rodar.ts';
import { corrigirGit } from '../src/git/verificar.ts';
import { compararTabelas, executarSql } from '../src/runners/sql-nucleo.ts';
import { casosSql, corrigirSql } from '../src/conteudo/correcao-sql.ts';
import { corrigirMedidas, relatorio } from '../src/eletronica/medidas.ts';
import { compilarArduino, executarArduino } from '../src/arduino/executar.ts';
import { corrigirArduino } from '../src/arduino/correcao.ts';
import { corrigirRobo } from '../src/robotica/correcao.ts';
import { lerArena } from '../src/robotica/arena.ts';
import { EXEMPLOS_ROBO } from '../src/robotica/exemplos.ts';
import { lerRoteiro } from '../src/arduino/roteiro.ts';
import { lerComponentes } from '../src/arduino/componentes.ts';
import { lerCircuitoEletrico, lerValor } from '../src/eletronica/circuito.ts';
import { resolverDC, simularAte } from '../src/eletronica/mna.ts';
import { coresDoValor, valorDasCores } from '../src/eletronica/cores.ts';
import { BIBLIOTECAS } from '../src/runners/express-simulado.ts';
import { criarFerramentas } from '../src/riscv/montador.ts';
import { descreverEstado, executarRiscv, lerConferir, lerPreparacao } from '../src/riscv/nucleo.ts';
import { casosRiscv, corrigirRiscv } from '../src/riscv/correcao.ts';
import { PROGRAMAS_TESTE, casoDoProcessador } from '../src/de0/processador-testes.ts';
import { lerPalavra } from '../src/riscv/formato.ts';
import { corrigirCircuito, corrigirExpressao, corrigirFsm } from '../src/digital/correcao.ts';
import { lerFuncao, tabelaDeExpressoes } from '../src/digital/booleana.ts';
import { entradasDe, lerCircuito, saidasDe } from '../src/digital/circuito.ts';
import { lerFsm, problemasDaFsm } from '../src/digital/fsm.ts';
import { lerInteiro } from '../src/digital/representacao.ts';
import { arquivosDoCodigo, paraSimulador, resultadoDosVetores, resultadoSemCircuito } from '../src/de0/correcao.ts';
import { ORIGEM_SIMULADOR, URL_SIMULADOR } from '../src/de0/link.ts';
import { separarArquivos } from '../src/conteudo/arquivos.ts';
import { configCache, opcoesPipeline, respostasSimulacao } from '../src/organizacao/perguntas.ts';
import { rastrear as rastrearRiscv } from '../src/organizacao/rastro.ts';
import { lerAcessos, validarCache } from '../src/organizacao/cache.ts';
import { lerMix } from '../src/organizacao/desempenho.ts';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const filtro = process.argv[2] ?? '';
const erros = [];
const avisos = [];
const cor = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);

// ---------- leitura dos arquivos ----------

async function acharTrilhas(dir) {
  const achadas = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) achadas.push(...(await acharTrilhas(p)));
    else if (e.name === 'trilha.json') achadas.push(dir);
  }
  return achadas;
}

async function lerSeExistir(arquivo) {
  try { return await readFile(arquivo, 'utf8'); } catch { return undefined; }
}

async function lerTrilha(dir) {
  const caminho = path.relative(raiz, dir).replaceAll('\\', '/');
  const pastas = {};
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const teoria = await lerSeExistir(path.join(dir, e.name, 'teoria.md'));
    const json = await lerSeExistir(path.join(dir, e.name, 'exercicios.json'));
    let exercicios;
    if (json !== undefined) {
      try { exercicios = JSON.parse(json); } catch (err) { erros.push(`${caminho}/${e.name}/exercicios.json: JSON inválido (${err.message})`); exercicios = {}; }
    }
    pastas[e.name] = { ...(teoria !== undefined ? { teoria } : {}), ...(exercicios !== undefined ? { exercicios } : {}) };
  }
  return { id: path.basename(dir), caminho, trilha: JSON.parse(await readFile(path.join(dir, 'trilha.json'), 'utf8')), pastas };
}

// ---------- runners ----------

async function criarPython() {
  const { loadPyodide } = await import('pyodide');
  const py = await loadPyodide();
  let out = '';
  let err = '';
  const dec = new TextDecoder();
  py.setStdout({ write: (b) => { out += dec.decode(b, { stream: true }); return b.length; } });
  py.setStderr({ write: (b) => { err += dec.decode(b, { stream: true }); return b.length; } });
  py.runPython(PYTHON_HARNESS);
  const executar = py.globals.get('__treino_run');
  return async (_lang, code, stdin) => {
    out = '';
    err = '';
    const t0 = performance.now();
    const r = JSON.parse(executar(code, stdin));
    const timeMs = Math.round(performance.now() - t0);
    return { status: r.status, stdout: out, stderr: err, timeMs };
  };
}

/**
 * C#: um worker_thread com o runtime .NET. Timeout (laço infinito) ou pilha estourada => encerra o
 * worker; a próxima execução cria outro (≈ 2 s para carregar e aquecer o Roslyn).
 */
async function criarCSharp() {
  const dir = path.join(raiz, 'public', 'runtimes', 'csharp');
  let versao;
  try {
    ({ version: versao } = JSON.parse(await readFile(path.join(dir, 'current.json'), 'utf8')));
  } catch {
    throw new Error('runtime de C# não encontrado: rode "npm run build:csharp" antes de validar o conteúdo de C#');
  }
  const dotnetJs = path.join(dir, versao, '_framework', 'dotnet.js');
  let worker = null;
  let pronto = null;
  const iniciar = () => {
    // stdout/stderr próprios: o .NET imprime a pilha inteira quando ela estoura; aqui isso é só ruído.
    worker = new Worker(new URL('./csharp-worker.mjs', import.meta.url), { workerData: { dotnetJs }, stdout: true, stderr: true });
    worker.stdout.resume();
    worker.stderr.resume();
    const w = worker;
    pronto = new Promise((resolve, reject) => {
      w.once('message', (m) => (m.pronto ? resolve() : reject(new Error('worker de C# não iniciou'))));
      w.once('error', reject);
    });
  };
  const encerrar = () => { worker?.terminate(); worker = null; };
  let proximoId = 1;
  return async (_lang, code, stdin, timeoutMs) => {
    if (!worker) iniciar();
    await pronto;
    const w = worker;
    const id = proximoId++;
    return new Promise((resolve) => {
      let timer;
      const fim = (r) => { clearTimeout(timer); w.off('message', onMsg); w.off('exit', onExit); resolve(r); };
      const onMsg = (m) => {
        if (m.id !== id) return;
        if (m.running) {
          timer = setTimeout(() => {
            encerrar();
            fim({ status: 'timeout', stdout: '', stderr: `Tempo limite excedido (${timeoutMs} ms)`, timeMs: timeoutMs });
          }, timeoutMs);
        } else {
          if (m.reiniciar) encerrar();
          fim(m.result);
        }
      };
      const onExit = () => { if (worker === w) worker = null; fim({ status: 'runtime_error', stdout: '', stderr: 'o runtime .NET encerrou', timeMs: 0 }); };
      w.on('message', onMsg);
      w.on('exit', onExit);
      w.postMessage({ id, code, stdin });
    });
  };
}

/** C e C++: compila uma vez por código (o C++ leva segundos) e roda cada caso no mesmo módulo. */
async function criarClang() {
  const { runClang } = await import('@yowasp/clang');
  const compilados = new Map();
  return async (lang, code, stdin) => {
    const chave = `${lang}\0${code}`;
    if (!compilados.has(chave)) compilados.set(chave, await compilarClang(runClang, lang, code));
    const c = compilados.get(chave);
    if (!c.modulo) return resultadoCompilacaoClang(c);
    let out = '';
    let err = '';
    return executarWasm(c.modulo, stdin, { out: (s) => { out += s; }, err: (s) => { err += s; }, texto: () => ({ stdout: out, stderr: err }) });
  };
}

/** Arduino: o mesmo Arduino.h e núcleo do worker do site (src/arduino/c/), compilados pelo mesmo clang. */
async function criarArduino() {
  const { runClang } = await import('@yowasp/clang');
  const ler = (n) => readFile(path.join(raiz, 'src', 'arduino', 'c', n), 'utf8');
  const fontes = { 'Arduino.h': await ler('Arduino.h'), 'Servo.h': await ler('Servo.h'), 'LiquidCrystal.h': await ler('LiquidCrystal.h'), 'Robo.h': await ler('Robo.h'), 'nucleo.cpp': await ler('nucleo.cpp') };
  const compilados = new Map();
  return async (_l, code, stdin) => {
    if (!compilados.has(code)) compilados.set(code, await compilarArduino(runClang, code, fontes));
    const c = compilados.get(code);
    if (!c.modulo) return resultadoCompilacaoClang(c);
    return executarArduino(c.modulo, stdin);
  };
}

/** Um Chrome/Edge sem janela com uma página em branco; o JS e os iframes rodam nela. */
let navegador = null;
async function paginaWeb() {
  if (!navegador) {
    navegador = (async () => {
      const { chromium } = await import('playwright-core');
      // O Chromium sem janela cai ao isolar iframes sandbox num processo próprio (Check failed: has_site_).
      const args = ['--disable-features=IsolateSandboxedIframes'];
      let b, ultimoErro;
      for (const channel of process.env.CHROME_CANAL ? [process.env.CHROME_CANAL] : ['chrome', 'msedge']) {
        try { b = await chromium.launch({ channel, args }); break; } catch (e) { ultimoErro = e; }
      }
      if (!b) throw new Error(`nenhum Chrome/Edge encontrado para validar a trilha Web (${ultimoErro?.message?.split('\n')[0]})`);
      const pagina = await b.newPage();
      await pagina.setContent('<!DOCTYPE html><html><body></body></html>');
      return { b, pagina };
    })();
  }
  return (await navegador).pagina;
}
let canais = 0;
const canal = () => `validador-${++canais}`;
const comTempo = (p, ms, oQue) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${oQue}: passou de ${ms} ms`)), ms))]);
const api = String(apiSimulada);
async function rodarIframe(a) {
  return comTempo((await paginaWeb()).evaluate(rodarNoIframe, a), a.tempoMs + 5000, 'iframe');
}

/**
 * Verilog: o simulador DE0-CV de verdade (o mesmo do site, no ar no GitHub Pages; SIMULADOR_URL troca o endereço),
 * num iframe de uma página "localhost" (origem que o modo embutido aceita), servida pelo próprio Playwright.
 * A primeira síntese baixa o Yosys (~30 MB).
 */
let placa = null;
const URL_PLACA = process.env.SIMULADOR_URL ?? URL_SIMULADOR;
const ORIGEM_PLACA = new URL(URL_PLACA).origin;
async function paginaPlaca() {
  placa ??= (async () => {
    await paginaWeb();
    const p = await (await navegador).b.newPage();
    const harness = 'http://localhost:4799/placa.html';
    // O cliente fica no HTML (antes do iframe) para não perder o evento "ready".
    await p.route(harness, (r) => r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><meta charset="utf-8"><script>
      let seq = 0; const pend = new Map(); let pronto; const prontoP = new Promise((r) => { pronto = r; });
      addEventListener('message', (ev) => {
        const f = document.getElementById('de0');
        if (ev.source !== f.contentWindow || ev.origin !== ${JSON.stringify(ORIGEM_PLACA)}) return;
        const m = ev.data; if (!m || m.de0 !== 1) return;
        if (m.id !== undefined) { pend.get(m.id)?.(m); pend.delete(m.id); } else if (m.type === 'ready') pronto();
      });
      window.de0 = async (type, args = {}) => { await prontoP; return new Promise((res) => { const id = 'v' + (++seq); pend.set(id, res);
        document.getElementById('de0').contentWindow.postMessage({ de0: 1, id, type, ...args }, ${JSON.stringify(ORIGEM_PLACA)}); }); };
    </script><iframe id="de0" src="${URL_PLACA}?embed=1&paineis=placa" style="width:1200px;height:700px"></iframe>` }));
    await p.goto(harness);
    return p;
  })();
  return placa;
}
let primeiraSintese = true;
/** Sintetiza na placa e roda os vetores (sem vetores: só sintetiza). `codigo`: texto (pacote) ou { nome: texto }. */
async function rodarNaPlaca(codigo, vetores) {
  const p = await paginaPlaca();
  const tempo = primeiraSintese ? 180_000 : 60_000;
  primeiraSintese = false;
  return comTempo(p.evaluate(async ({ arquivos, vetores }) => {
    const carregar = await window.de0('carregarProjeto', { arquivos, top: 'top', executar: false });
    if (!carregar.ok || !carregar.sintetizado || !vetores) return { carregar };
    return { carregar, vetores: await window.de0('rodarVetores', { reiniciar: true, vetores }) };
  }, { arquivos: typeof codigo === 'string' ? arquivosDoCodigo(codigo) : codigo, vetores: vetores?.map(paraSimulador) ?? null }), tempo, 'simulador DE0-CV');
}
/** Correção "verilog" no validador: o mesmo resultado que a página monta. */
async function corrigirVerilog(codigo, vetores) {
  const { carregar, vetores: v } = await rodarNaPlaca(codigo, vetores);
  if (!carregar.ok) return resultadoSemCircuito(vetores, { mensagem: carregar.erro });
  if (!carregar.sintetizado) return resultadoSemCircuito(vetores, { erros: carregar.erros });
  return resultadoDosVetores(vetores, v);
}

// O montador do simulador DE0-CV (src/riscv/vendor), lido do disco: no navegador ele vem pelo "?raw" do Vite.
let ferramentasRiscv;
async function riscv() {
  ferramentasRiscv ??= criarFerramentas({
    rvasm: await readFile(path.join(raiz, 'src/riscv/vendor/rvasm.js'), 'utf8'),
    rvdis: await readFile(path.join(raiz, 'src/riscv/vendor/rvdis.js'), 'utf8'),
  });
  return ferramentasRiscv;
}

const runners = {};
async function runnerPara(lang) {
  if (lang === 'riscv') { const f = await riscv(); return async (_l, code, stdin) => executarRiscv(f, code, stdin).r; }
  if (lang === 'circuito') {
    return async (_l, code) => {
      try { return { status: 'ok', stdout: relatorio(code), stderr: '', timeMs: 0 }; } catch (e) { return { status: 'compile_error', stdout: '', stderr: e.message, timeMs: 0 }; }
    };
  }
  if (lang === 'digital') {
    return async (_l, code) => {
      try { return { status: 'ok', stdout: tabelaDeExpressoes(code), stderr: '', timeMs: 0 }; } catch (e) { return { status: 'runtime_error', stdout: '', stderr: e.message, timeMs: 0 }; }
    };
  }
  if (lang === 'python') return (runners.python ??= criarPython());
  if (lang === 'csharp') return (runners.csharp ??= criarCSharp());
  if (lang === 'c' || lang === 'cpp') return (runners.clang ??= criarClang());
  if (lang === 'arduino') return (runners.arduino ??= criarArduino());
  if (lang === 'pseudocodigo') return async (_l, code, stdin) => executarPseudo(code, stdin, { limitePassos: 5_000_000 });
  if (lang === 'git') return async (_l, code) => { const { sessao: _s, ...r } = await rodarScript(code); return r; };
  if (lang === 'javascript') {
    return async (_l, codigo, entrada, timeoutMs, modulos = {}) =>
      comTempo((await paginaWeb()).evaluate(executarJs, { codigo, entrada, modulos, api, bibliotecas: BIBLIOTECAS }), timeoutMs, 'JavaScript')
        .catch((e) => ({ status: 'timeout', stdout: '', stderr: e.message, timeMs: timeoutMs }));
  }
  if (lang === 'sql') {
    runners.sql ??= (await import('sql.js')).default();
    const SQL = await runners.sql;
    const lerBanco = (nome) => lerSeExistir(path.join(raiz, 'content', 'bancos', `${nome}.sql`));
    return async (_l, code, stdin) => executarSql(SQL, code, stdin, lerBanco);
  }
  if (lang === 'html') {
    return async (_l, codigo, entrada, timeoutMs, modulos) => {
      const c = canal();
      const doc = montarDocumento(codigo, { canal: c, entrada, ...(modulos ? { modulos } : {}) });
      return resultadoDoIframe(await rodarIframe({ doc, canal: c, tempoMs: timeoutMs }));
    };
  }
  return null;
}

// ---------- verificações ----------

const recortar = (s, n = 400) => (s.length > n ? `${s.slice(0, n)}…` : s);

function descreverFalha(caso) {
  const linhas = [`caso ${caso.indice + 1}${caso.oculto ? ' (oculto)' : ''}: ${VEREDITO_TEXTO[caso.veredito]}`];
  if (caso.diferenca) {
    const d = caso.diferenca;
    linhas.push(`linha ${d.linha}: esperado ${JSON.stringify(d.esperado)}, obtido ${JSON.stringify(d.obtido)}`);
  }
  if (caso.stderr) linhas.push(recortar(caso.stderr.trim()));
  return linhas.map((l) => `      ${l}`).join('\n');
}

async function validarExercicio(ex, caminho, contagem) {
  // Correções especiais: a resposta é calculada; basta o programa/expressão funcionar.
  if (ex.correcao === 'teste-de-mesa') {
    const m = montarTesteDeMesa(ex.algoritmo, ex.entrada ?? '', ex.colunas);
    contagem.solucoes++;
    if ('erro' in m) erros.push(`${caminho} ${ex.id}: teste de mesa: ${m.erro}`);
    return;
  }
  if (ex.correcao === 'tabela-verdade') {
    const t = montarTabelaVerdade(ex.expressao);
    contagem.solucoes++;
    if ('erro' in t) erros.push(`${caminho} ${ex.id}: tabela-verdade: ${t.erro}`);
    return;
  }
  if (ex.correcao === 'estado') {
    contagem.solucoes++;
    const vis = VISUALIZACAO.get(ex.visualizacao);
    if (!vis) { erros.push(`${caminho} ${ex.id}: visualização "${ex.visualizacao}" não existe`); return; }
    if (!ex.linguagens.some((l) => vis.codigos[l])) erros.push(`${caminho} ${ex.id}: a visualização não tem código em ${ex.linguagens.join('/')}`);
    const ruim = problemaDaEntrada(vis, ex.entrada);
    if (ruim) erros.push(`${caminho} ${ex.id}: entrada da visualização: ${ruim}`);
    const r = respostasEstado(vis, lerEntradaTexto(vis, ex.entrada), ex.perguntas);
    if ('erro' in r) erros.push(`${caminho} ${ex.id}: ${r.erro}`);
    else if (r.certas.some((c) => !c.length)) erros.push(`${caminho} ${ex.id}: alguma pergunta tem resposta vazia`);
    // Célula vazia não dá para digitar (a resposta é separada por espaços) e ∞ é difícil: escolha outro marco.
    else if (r.certas.some((c) => c.some((v) => !v.trim() || v.includes('∞')))) erros.push(`${caminho} ${ex.id}: resposta com valor vazio ou ∞`);
    return;
  }
  if (ex.correcao === 'simulacao') {
    // As respostas saem da simulação (src/organizacao): precisam existir e dar para digitar.
    contagem.solucoes++;
    const r = respostasSimulacao({ ...ex, entrada: ex.entrada ?? '' }, await riscv());
    if ('erro' in r) erros.push(`${caminho} ${ex.id}: ${r.erro}`);
    else if (r.certas.some((c) => !c.length || c.some((v) => !v.trim() || v === '—' || v === 'NaN'))) erros.push(`${caminho} ${ex.id}: alguma pergunta tem resposta vazia`);
    return;
  }
  if (ex.correcao === 'medidas') {
    // O aluno monta o circuito: a solução de referência passa em todas as medidas, e o circuito inicial não.
    contagem.solucoes++;
    const r = corrigirMedidas(ex, ex.solucao.circuito);
    if (r.veredito !== 'aceito') {
      const falhas = r.casos.filter((c) => c.veredito !== 'aceito').map((c) => `      ${c.entrada}: esperado ${c.esperado}, mediu ${c.obtido} ${c.stderr}`).join('\n');
      erros.push(`${caminho} ${ex.id} (medidas): a solução de referência falhou\n${falhas}`);
    }
    for (const nome of (ex.pecas ?? '').split(/\s+/).filter(Boolean)) {
      if (!lerCircuitoEletrico(ex.solucao.circuito).pecas.some((p) => p.nome === nome)) erros.push(`${caminho} ${ex.id}: a peça "${nome}" de "pecas" não está na solução`);
    }
    if (ex.codigoInicial.circuito !== undefined && corrigirMedidas(ex, ex.codigoInicial.circuito).veredito === 'aceito') avisos.push(`${caminho} ${ex.id}: o circuito inicial já passa`);
    return;
  }
  if (ex.correcao === 'git') {
    contagem.solucoes++;
    const pasta = ex.pasta ?? '~/projeto';
    let s;
    try { s = await prepararSessao(ex.preparacao); } catch (e) { erros.push(`${caminho} ${ex.id}: ${e.message}`); return; }
    const antes = await corrigirGit(ex.verificacoes, s, { pasta, comandos: [] });
    if (antes.veredito === 'aceito') avisos.push(`${caminho} ${ex.id}: o repositório preparado já passa em todas as verificações`);
    const r = await rodarScript(ex.solucao.git, await prepararSessao(ex.preparacao));
    if (r.status !== 'ok') { erros.push(`${caminho} ${ex.id} (git): a solução de referência deu erro\n      ${recortar(r.stderr.trim())}`); return; }
    const depois = await corrigirGit(ex.verificacoes, r.sessao, { pasta, comandos: ex.solucao.git.split('\n').map((l) => l.trim()).filter(Boolean) });
    if (depois.veredito !== 'aceito') {
      const falhas = depois.casos.filter((c) => c.veredito !== 'aceito').map((c) => `      "${c.entrada}": ${VEREDITO_TEXTO[c.veredito]}\n        ${c.obtido}`).join('\n');
      erros.push(`${caminho} ${ex.id} (git): a solução de referência falhou\n${falhas}`);
    }
    return;
  }
  if (ex.correcao === 'sql') {
    contagem.solucoes++;
    const executar = await runnerPara('sql');
    let r;
    try { r = await corrigirSql(ex, ex.solucao.sql, executar, true); } catch (e) { erros.push(`${caminho} ${ex.id} (sql): ${e.message}`); return; }
    if (r.veredito !== 'aceito') erros.push(`${caminho} ${ex.id} (sql): a solução não bate com ela mesma (usa RANDOM()?)`);
    // A tabela do enunciado precisa ter linhas, e cada variação precisa mudar o resultado (senão não testa nada).
    const conferir = (c) => (ex.conferir ? `${c}\n;\n${ex.conferir}` : c);
    const tabelas = [];
    for (const caso of casosSql(ex)) tabelas.push((await executar('sql', conferir(ex.solucao.sql), caso.entrada)).tabelas.at(-1));
    if (!tabelas[0].linhas.length) avisos.push(`${caminho} ${ex.id}: a solução não devolve nenhuma linha no banco do enunciado`);
    tabelas.slice(1).forEach((t, i) => {
      if (compararTabelas(tabelas[0], t, false) === null) avisos.push(`${caminho} ${ex.id}: a variação ${i + 1} não muda o resultado da solução`);
    });
    if (ex.codigoInicial.sql !== undefined) {
      const ri = await corrigirSql(ex, ex.codigoInicial.sql, executar, true);
      if (ri.veredito === 'aceito') avisos.push(`${caminho} ${ex.id}: o código inicial já passa`);
    }
    return;
  }
  if (ex.linguagens.includes('arduino') && ex.componentes !== undefined) {
    try { lerComponentes(ex.componentes); } catch (e) { erros.push(`${caminho} ${ex.id}: componentes: ${e.message}`); }
  }
  if (ex.correcao === 'robo') {
    contagem.solucoes++;
    const onde = `${caminho} ${ex.id} (robo)`;
    for (const a of ex.arenas) {
      try { if (!lerArena(a.arena).objetivos.length) throw new Error('a arena não tem objetivos'); } catch (e) { erros.push(`${onde}: arena "${a.nome ?? ''}": ${e.message}`); return; }
    }
    const executar = await runnerPara('arduino');
    const rodar = (codigo, arena) => executar('arduino', codigo, arena);
    const r = await corrigirRobo(ex, ex.solucao.arduino, rodar, true);
    if (r.veredito !== 'aceito') { erros.push(`${onde}: a solução não cumpre os objetivos\n${r.casos.filter((c) => c.veredito !== 'aceito').map(descreverFalha).join('\n')}`); return; }
    const inicial = ex.codigoInicial.arduino ?? 'void setup() {}\nvoid loop() {}\n';
    const ri = await corrigirRobo(ex, inicial, rodar, true);
    if (ri.veredito === 'aceito') avisos.push(`${onde}: o código inicial já passa`);
    return;
  }
  if (ex.correcao === 'arduino') {
    contagem.solucoes++;
    const onde = `${caminho} ${ex.id} (arduino)`;
    for (const c of ex.cenarios) { try { lerRoteiro(c.roteiro ?? ''); } catch (e) { erros.push(`${onde}: roteiro "${c.nome ?? ''}": ${e.message}`); return; } }
    const executar = await runnerPara('arduino');
    const rodar = (codigo, roteiro) => executar('arduino', codigo, roteiro);
    let r;
    try { r = await corrigirArduino(ex, ex.solucao.arduino, rodar, true); } catch (e) { erros.push(`${onde}: ${e.message}`); return; }
    if (r.veredito !== 'aceito') { erros.push(`${onde}: a solução não passa nos próprios cenários\n${r.casos.filter((c) => c.veredito !== 'aceito').map(descreverFalha).join('\n')}`); return; }
    const sol = await rodar(ex.solucao.arduino, ex.cenarios[0].roteiro ?? '');
    if (sol.arduino?.cortado) avisos.push(`${onde}: a solução gerou eventos demais (a placa cortou o registro)`);
    const inicial = ex.codigoInicial.arduino ?? 'void setup() {}\nvoid loop() {}\n';
    const ri = await corrigirArduino(ex, inicial, rodar, true);
    if (ri.veredito === 'aceito') avisos.push(`${onde}: o código inicial já passa`);
    return;
  }
  if (ex.correcao === 'riscv') {
    contagem.solucoes++;
    const f = await riscv();
    const onde = `${caminho} ${ex.id} (riscv)`;
    const itens = lerConferir(ex.conferir);
    if (typeof itens === 'string') { erros.push(`${onde}: "conferir": ${itens}`); return; }
    for (const v of ex.variacoes ?? []) { const p = lerPreparacao(v); if (typeof p === 'string') erros.push(`${onde}: variação "${v}": ${p}`); }
    let r;
    try { r = corrigirRiscv(ex, ex.solucao.riscv, f, true); } catch (e) { erros.push(`${onde}: ${e.message}`); return; }
    if (r.veredito !== 'aceito') { erros.push(`${onde}: a solução não bate com ela mesma`); return; }
    // Cada variação precisa mudar o estado conferido (senão não testa nada).
    const estados = casosRiscv(ex).map((c) => {
      const { maquina } = executarRiscv(f, ex.solucao.riscv, ex.entrada ?? '', c.preparacao);
      return descreverEstado(maquina, itens).join('\n');
    });
    estados.slice(1).forEach((e, i) => { if (e === estados[0]) avisos.push(`${onde}: a variação ${i + 1} não muda o estado conferido`); });
    const inicial = ex.codigoInicial.riscv ?? '.text\nmain:\n';
    if (corrigirRiscv(ex, inicial, f, true).veredito === 'aceito') avisos.push(`${onde}: o código inicial já passa`);
    return;
  }
  if (ex.correcao === 'verilog') {
    contagem.solucoes++;
    const onde = `${caminho} ${ex.id} (verilog)`;
    const nomes = (c) => (separarArquivos(c ?? '') ?? [{ nome: 'top.sv' }]).map((a) => a.nome).join(', ');
    if (ex.codigoInicial.verilog !== undefined && nomes(ex.codigoInicial.verilog) !== nomes(ex.solucao.verilog)) {
      erros.push(`${onde}: o código inicial e a solução têm arquivos diferentes (${nomes(ex.codigoInicial.verilog)} × ${nomes(ex.solucao.verilog)})`);
    }
    let r;
    try { r = await corrigirVerilog(ex.solucao.verilog, ex.vetores); } catch (e) { erros.push(`${onde}: ${e.message}`); return; }
    if (r.veredito !== 'aceito') {
      erros.push(`${onde}: a solução de referência falhou\n${r.casos.filter((c) => c.veredito !== 'aceito').map((c) => `      vetor ${c.indice + 1}: ${recortar(c.stderr.trim())}`).join('\n')}`);
      return;
    }
    if (ex.codigoInicial.verilog !== undefined && (await corrigirVerilog(ex.codigoInicial.verilog, ex.vetores)).veredito === 'aceito') {
      avisos.push(`${onde}: o código inicial já passa`);
    }
    return;
  }
  if (ex.correcao === 'expressao' || ex.correcao === 'circuito' || ex.correcao === 'fsm') {
    contagem.solucoes++;
    const onde = `${caminho} ${ex.id} (${ex.correcao})`;
    const corrigirDigital = { expressao: corrigirExpressao, circuito: corrigirCircuito, fsm: corrigirFsm }[ex.correcao];
    try {
      if (ex.correcao === 'expressao') lerFuncao(ex.funcao, ex.variaveis);
      if (ex.correcao === 'fsm') { const p = problemasDaFsm(lerFsm(ex.solucao.digital)); if (p.length) throw new Error(`solução incompleta: ${p[0]}`); }
      const r = corrigirDigital(ex, ex.solucao.digital);
      if (r.veredito !== 'aceito') { erros.push(`${onde}: a solução de referência falhou: ${r.casos[0]?.stderr}`); return; }
      const inicial = ex.codigoInicial.digital;
      if (ex.correcao === 'circuito') {
        const sol = lerCircuito(ex.solucao.digital), ini = lerCircuito(inicial);
        if (entradasDe(sol).join() !== entradasDe(ini).join() || saidasDe(sol).join() !== saidasDe(ini).join()) {
          erros.push(`${onde}: o código inicial precisa ter as mesmas entradas e saídas da solução`);
        }
      }
      if (ex.correcao === 'fsm' && inicial !== undefined) lerFsm(inicial);
      if (inicial !== undefined && corrigirDigital(ex, inicial).veredito === 'aceito') avisos.push(`${onde}: o código inicial já passa`);
    } catch (e) { erros.push(`${onde}: ${e.message}`); }
    return;
  }
  if (ex.correcao === 'dom') {
    contagem.solucoes++;
    const opcoes = { tempoLimiteMs: ex.tempoLimiteMs, canal, ...(ex.modulos ? { modulos: ex.modulos } : {}) };
    const r = await corrigirDom(ex.verificacoes, ex.solucao.html, rodarIframe, opcoes);
    if (r.veredito !== 'aceito') {
      const falhas = r.casos.filter((c) => c.veredito !== 'aceito').map((c) => `      "${c.entrada}": ${VEREDITO_TEXTO[c.veredito]}\n        ${c.obtido}`).join('\n');
      erros.push(`${caminho} ${ex.id} (html): a solução de referência falhou\n${falhas}`);
    }
    if (ex.codigoInicial.html !== undefined) {
      const ri = await corrigirDom(ex.verificacoes, ex.codigoInicial.html, rodarIframe, opcoes);
      if (ri.veredito === 'aceito') avisos.push(`${caminho} ${ex.id}: o código inicial já passa em todas as verificações`);
    }
    return;
  }
  for (const lang of ex.linguagens) {
    const executar = await runnerPara(lang);
    if (!executar) { avisos.push(`${caminho} ${ex.id}: sem runner de ${lang} no validador`); continue; }
    const r = await corrigir(ex.testes, ex.solucao[lang], lang, executar, ex.tempoLimiteMs, ex.modulos);
    contagem.solucoes++;
    if (r.veredito !== 'aceito') {
      const falhas = r.casos.filter((c) => c.veredito !== 'aceito').map(descreverFalha).join('\n');
      erros.push(`${caminho} ${ex.id} (${lang}): a solução de referência falhou\n${falhas}`);
    } else if (r.timeMs > ex.tempoLimiteMs / 2) {
      avisos.push(`${caminho} ${ex.id}: a solução levou ${r.timeMs} ms (limite ${ex.tempoLimiteMs} ms)`);
    }
    const inicial = ex.codigoInicial[lang];
    if (inicial !== undefined) {
      const ri = await corrigir(ex.testes, inicial, lang, executar, ex.tempoLimiteMs, ex.modulos);
      if (ri.veredito === 'aceito') avisos.push(`${caminho} ${ex.id}: o código inicial já passa em todos os testes`);
    }
  }
}

/**
 * lerEntradaTexto troca uma entrada inválida pela padrão (e uma opção desconhecida pela primeira) sem avisar: aqui isso
 * é erro, porque o texto da teoria ou a resposta do exercício não bateriam com o que a visualização mostra.
 */
function problemaDaEntrada(vis, texto) {
  if (!texto?.trim()) return null;
  const e = vis.entrada;
  if (e.tipo === 'grafo') { const g = lerGrafo(texto, e); return typeof g === 'string' ? g : null; }
  if (e.tipo !== 'vetor') return null;
  const linhas = texto.trim().split('\n');
  const v = lerVetor(linhas[0], e);
  if (typeof v === 'string') return v;
  const opcao = e.escolha ? linhas[e.extra ? 2 : 1]?.trim().toLowerCase() : undefined;
  const n = Number(opcao);
  if (opcao && !e.escolha.opcoes.some((o) => o.toLowerCase() === opcao) && !(Number.isInteger(n) && n >= 1 && n <= e.escolha.opcoes.length)) {
    return `opção "${opcao}" não existe (${e.escolha.opcoes.join(', ')})`;
  }
  return null;
}

/** Blocos sem saída para comparar: só precisam montar (visualização, passo a passo, tabelas). */
function validarBlocoLogica(b, onde, contagem) {
  contagem.blocos++;
  if (b.tipo === 'visualizar') {
    const vis = VISUALIZACAO.get(b.id);
    if (!vis) { erros.push(`${onde}: visualização "${b.id}" não existe (veja src/visualizacao/registro.ts)`); return; }
    const ruim = problemaDaEntrada(vis, b.entrada);
    if (ruim) erros.push(`${onde}: entrada da visualização: ${ruim}`);
    if (todosOsPassos(vis, lerEntradaTexto(vis, b.entrada)).length < 2) erros.push(`${onde}: a visualização não gerou passos com essa entrada`);
  } else if (b.tipo === 'passo-a-passo') {
    const r = rastrear(b.codigo, b.entrada);
    if (r.erro) erros.push(`${onde}: ${r.erro.tipo} na linha ${r.erro.linha}: ${r.erro.mensagem}`);
  } else if (b.tipo === 'teste-de-mesa') {
    const m = montarTesteDeMesa(b.codigo, b.entrada, b.colunas);
    if ('erro' in m) erros.push(`${onde}: ${m.erro}`);
  } else if (b.tipo === 'tabela-verdade' && b.expressao) {
    const t = montarTabelaVerdade(b.expressao);
    if ('erro' in t) erros.push(`${onde}: ${t.erro}`);
  } else if (b.tipo === 'medicao') {
    for (const a of b.algoritmos) if (!ALGORITMO_MEDIDO.has(a)) erros.push(`${onde}: algoritmo "${a}" desconhecido (use ${[...ALGORITMO_MEDIDO.keys()].join(', ')})`);
  } else if (b.tipo === 'corrida') {
    for (const a of [b.a, b.b].filter(Boolean)) if (!CORREDORES.includes(a)) erros.push(`${onde}: "${a}" não pode correr (use ${CORREDORES.join(', ')})`);
    if (b.a && b.a === b.b) erros.push(`${onde}: os dois corredores são iguais`);
  } else if (b.tipo === 'teorema-mestre') {
    try { teoremaMestre(b.a, b.b, b.k); } catch (e) { erros.push(`${onde}: ${e.message}`); }
  }
}

async function validarBloco(b, caminho, contagem) {
  if (b.tipo === 'terminal') {
    contagem.blocos++;
    try { await prepararSessao(b.preparacao); } catch (e) { erros.push(`${caminho} linha ${b.linha} (terminal): ${e.message}`); }
    return;
  }
  if (['riscv', 'decodificador', 'karnaugh', 'circuito', 'fsm', 'bases', 'ieee754', 'bytes'].includes(b.tipo)) {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (${b.tipo})`;
    try {
      if (b.tipo === 'riscv') {
        const r = executarRiscv(await riscv(), b.codigo, b.entrada).r;
        // Laço infinito é normal em programas de E/S (como nos labs: lê as chaves para sempre); erro de montagem
        // ou de execução, não.
        if (r.status !== 'ok' && r.status !== 'timeout') erros.push(`${onde}: ${r.status}\n      ${recortar(r.stderr.trim())}`);
      } else if (b.tipo === 'decodificador') {
        if (lerPalavra(b.inicial) === null) {
          const m = (await riscv()).montar(`.text\n${b.inicial}\n`);
          if (m.erros.length) erros.push(`${onde}: ${m.erros[0].mensagem}`);
        }
      } else if (b.tipo === 'karnaugh') { if (b.funcao) lerFuncao(b.funcao, b.nomes); }
      else if (b.tipo === 'circuito') lerCircuito(b.circuito);
      else if (b.tipo === 'fsm') lerFsm(b.fsm);
      else if (b.valor && (b.tipo === 'bases' ? lerInteiro(b.valor) === null : b.tipo === 'ieee754' && Number.isNaN(Number(b.valor.replace(',', '.'))))) {
        erros.push(`${onde}: valor inicial "${b.valor}" inválido`);
      }
    } catch (e) { erros.push(`${onde}: ${e.message}`); }
    return;
  }
  if (['datapath', 'pipeline', 'cache', 'desempenho'].includes(b.tipo)) {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (${b.tipo})`;
    try {
      if (b.codigo.trim()) {
        const r = rastrearRiscv(await riscv(), b.codigo);
        if (r.erro) erros.push(`${onde}: o programa falhou: ${r.erro}`);
        else if (r.truncado) erros.push(`${onde}: o programa passou do limite de instruções`);
        else if (!r.instrucoes.length) erros.push(`${onde}: o programa não executa nenhuma instrução`);
      }
      if (b.tipo === 'pipeline') opcoesPipeline(b.opcoes);
      if (b.tipo === 'cache') {
        const ruim = validarCache(configCache(b.opcoes)) ?? (b.enderecos && typeof lerAcessos(b.enderecos) === 'string' ? lerAcessos(b.enderecos) : null);
        if (ruim) erros.push(`${onde}: ${ruim}`);
      }
      if (b.tipo === 'desempenho' && typeof b.opcoes.mix === 'string' && typeof lerMix(b.opcoes.mix) === 'string') erros.push(`${onde}: ${lerMix(b.opcoes.mix)}`);
    } catch (e) { erros.push(`${onde}: ${e.message}`); }
    return;
  }
  if (['eletrico', 'cores-resistor', 'protoboard', 'led'].includes(b.tipo)) {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (${b.tipo})`;
    try {
      if (b.tipo === 'eletrico') {
        const c = lerCircuitoEletrico(b.circuito);
        const dinamico = c.pecas.some((p) => p.tipo === 'C' || p.tipo === 'L' || p.tipo === 'F');
        const s = dinamico ? simularAte(c, b.escala ?? 1) : resolverDC(c);
        const ruins = s.avisos.filter((a) => a.startsWith('Curto'));
        if (ruins.length) avisos.push(`${onde}: ${ruins.join(' ')}`);
      }
      if (b.tipo === 'cores-resistor' && b.valor) {
        const v = lerValor(b.valor);
        if (v !== null) coresDoValor(v); else valorDasCores(b.valor.split(/[\s,]+/));
      }
    } catch (e) { erros.push(`${onde}: ${e.message}`); }
    return;
  }
  if (b.tipo === 'arduino') {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (arduino)`;
    try { lerComponentes(b.componentes); lerRoteiro(b.roteiro); } catch (e) { erros.push(`${onde}: ${e.message}`); return; }
    const r = await (await runnerPara('arduino'))('arduino', b.codigo, b.roteiro);
    if (r.status !== 'ok') erros.push(`${onde}: ${r.status}\n${recortar(r.stderr)}`);
    return;
  }
  if (b.tipo === 'robo' || b.tipo === 'pid') {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (${b.tipo})`;
    try { if (b.tipo === 'robo' || b.arena) lerArena(b.arena); } catch (e) { erros.push(`${onde}: arena: ${e.message}`); return; }
    if (b.tipo === 'robo') {
      const r = await (await runnerPara('arduino'))('arduino', b.codigo, b.arena);
      if (r.status !== 'ok') erros.push(`${onde}: ${r.status}\n${recortar(r.stderr)}`);
    }
    return;
  }
  if (b.tipo === 'placa') {
    contagem.blocos++;
    const onde = `${caminho} linha ${b.linha} (placa)`;
    try {
      const { carregar } = await rodarNaPlaca(b.codigo, null);
      if (!carregar.ok) erros.push(`${onde}: ${carregar.erro}`);
      else if (!carregar.sintetizado) erros.push(`${onde}: não sintetiza\n${carregar.erros.map((e) => `      ${e.arquivo ?? ''}:${e.linha ?? ''} ${e.mensagem}`).join('\n')}`);
    } catch (e) { erros.push(`${onde}: ${e.message}`); }
    return;
  }
  if (['visualizar', 'passo-a-passo', 'teste-de-mesa', 'tabela-verdade', 'complexidade', 'teorema-mestre', 'medicao', 'corrida'].includes(b.tipo)) {
    validarBlocoLogica(b, `${caminho} linha ${b.linha} (${b.tipo})`, contagem);
    return;
  }
  if (b.tipo !== 'executar' && b.tipo !== 'preveja' && b.tipo !== 'lacuna') return;
  if (b.tipo === 'lacuna' && b.saida === undefined) return;
  const executar = await runnerPara(b.linguagem);
  if (!executar) { avisos.push(`${caminho} linha ${b.linha}: sem runner de ${b.linguagem} no validador`); return; }
  const codigo = b.tipo === 'lacuna' ? preencherLacunas(b.partes) : b.codigo;
  const r = await executar(b.linguagem, codigo, b.entrada, 5000);
  contagem.blocos++;
  const onde = `${caminho} linha ${b.linha} (${b.tipo})`;
  if (b.tipo === 'executar' && b.esperaErro) {
    if (r.status === 'ok') erros.push(`${onde}: marcado como ":::executar erro", mas rodou sem erro`);
    return;
  }
  if (r.status !== 'ok') { erros.push(`${onde}: ${r.status}\n      ${recortar(r.stderr.trim())}`); return; }
  if (b.tipo !== 'executar') {
    const c = compararSaida(b.saida, r.stdout);
    if (!c.iguais) {
      const d = c.diferenca;
      erros.push(`${onde}: saída diferente na linha ${d.linha}: esperado ${JSON.stringify(d.esperado)}, obtido ${JSON.stringify(d.obtido)}`);
    }
  }
}

// ---------- principal ----------

const t0 = performance.now();
const brutas = await Promise.all((await acharTrilhas(path.join(raiz, 'content'))).map(lerTrilha));
let problemasBrutos;
const jsonProblemas = await lerSeExistir(path.join(raiz, CAMINHO_PROBLEMAS));
if (jsonProblemas !== undefined) {
  try { problemasBrutos = JSON.parse(jsonProblemas); } catch (err) { erros.push(`${CAMINHO_PROBLEMAS}: JSON inválido (${err.message})`); }
}
let chamadosBrutos;
const jsonChamados = await lerSeExistir(path.join(raiz, CAMINHO_CHAMADOS));
if (jsonChamados !== undefined) {
  try { chamadosBrutos = JSON.parse(jsonChamados); } catch (err) { erros.push(`${CAMINHO_CHAMADOS}: JSON inválido (${err.message})`); }
}
const { trilhas, problemas, erros: errosEstrutura } = validarEstrutura(brutas, problemasBrutos, chamadosBrutos);
erros.push(...errosEstrutura);

const contagem = { topicos: 0, exercicios: 0, solucoes: 0, blocos: 0 };
for (const t of trilhas) {
  for (const tp of t.topicos) {
    const doTopico = !filtro || tp.caminho.includes(filtro);
    if (doTopico) {
      contagem.topicos++;
      for (const b of tp.blocos) await validarBloco(b, `${tp.caminho}/teoria.md`, contagem);
    }
    for (const ex of tp.exercicios) {
      if (!doTopico && !ex.id.includes(filtro)) continue;
      contagem.exercicios++;
      await validarExercicio(ex, `${tp.caminho}/exercicios.json`, contagem);
    }
  }
}

for (const p of problemas) {
  if (filtro && !CAMINHO_PROBLEMAS.includes(filtro) && !p.id.includes(filtro)) continue;
  contagem.exercicios++;
  await validarExercicio(p, CAMINHO_PROBLEMAS, contagem);
}

// O processador da placa (src/de0/soc) contra a CPU do site, instrução por instrução.
if (!filtro || 'processador'.includes(filtro)) {
  const fontes = Object.fromEntries(await Promise.all(['top', 'riscv', 'dec7seg'].map(async (n) =>
    [n, await readFile(path.join(raiz, `src/de0/soc/${n}.sv`), 'utf8')])));
  for (const p of PROGRAMAS_TESTE) {
    const onde = `processador da placa (src/de0/soc), programa "${p.nome}"`;
    try {
      const caso = casoDoProcessador(await riscv(), fontes, p);
      const { carregar, vetores: v } = await rodarNaPlaca(caso.arquivos, caso.vetores);
      if (!carregar.ok || !carregar.sintetizado) {
        erros.push(`${onde}: não sintetizou — ${carregar.erro ?? (carregar.erros ?? []).map((e) => `${e.arquivo}:${e.linha} ${e.mensagem}`).join('; ')}`);
        continue;
      }
      const falha = v.resultados?.find((r) => !r.passou);
      if (!v.ok || falha) erros.push(`${onde}: ${v.erro ?? `vetor ${falha.indice} (${caso.vetores[falha.indice].nome}): ${falha.falhas.join(' ')}`}`);
      contagem.solucoes++;
    } catch (e) {
      erros.push(`${onde}: ${e.message}`);
    }
  }
}

// As arenas prontas da página #/robotica: cada sketch de exemplo cumpre os objetivos da sua arena.
if (!filtro || 'robotica'.includes(filtro)) {
  const executar = await runnerPara('arduino');
  for (const ex of EXEMPLOS_ROBO) {
    const r = await corrigirRobo({ arenas: [{ arena: ex.arena }] }, ex.sketch, (c, a) => executar('arduino', c, a), true);
    if (r.veredito !== 'aceito') erros.push(`exemplo de robótica "${ex.nome}" (src/robotica/exemplos.ts): ${r.casos.map(descreverFalha).join('\n')}`);
    contagem.solucoes++;
  }
}

if (navegador) await (await navegador).b.close();
const seg = ((performance.now() - t0) / 1000).toFixed(1);
for (const a of avisos) console.log(cor(33, `aviso: ${a}`));
for (const e of erros) console.log(cor(31, `erro: ${e}`));
console.log(
  `\n${contagem.topicos} tópicos, ${contagem.exercicios} exercícios, ${contagem.solucoes} soluções e ` +
  `${contagem.blocos} blocos da teoria executados em ${seg} s — ` +
  (erros.length ? cor(31, `${erros.length} erro(s)`) : cor(32, 'tudo certo')) +
  (avisos.length ? `, ${avisos.length} aviso(s)` : ''),
);
process.exit(erros.length ? 1 : 0);
