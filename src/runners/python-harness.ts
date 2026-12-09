// Harness compartilhado pelo worker do navegador e pelo validador de conteúdo (Node),
// para que as soluções de referência rodem exatamente como o código do aluno.
// Executa o código do aluno como "main.py", com stdin vindo de uma string, e devolve JSON
// com o status e a linha do erro. Só os quadros de main.py aparecem no traceback.
export const PYTHON_HARNESS = String.raw`
import sys, io, json, traceback, linecache

def __treino_run(src, stdin_text):
    sys.stdin = io.StringIO(stdin_text)
    # O interpretador é reaproveitado: um sys.setrecursionlimit alto de uma execução anterior faria a próxima
    # recursão infinita estourar a pilha do JavaScript (erro fatal do Pyodide) em vez de dar RecursionError.
    sys.setrecursionlimit(1000)
    # Registra o código para o traceback mostrar as linhas de main.py.
    linecache.cache["main.py"] = (len(src), None, src.splitlines(True), "main.py")
    result = {"status": "ok"}
    try:
        code = compile(src, "main.py", "exec")
    except SyntaxError as e:
        sys.stderr.write("".join(traceback.format_exception_only(type(e), e)))
        result = {"status": "compile_error", "line": e.lineno, "col": e.offset,
                  "endLine": getattr(e, "end_lineno", None), "endCol": getattr(e, "end_offset", None),
                  "message": f"{type(e).__name__}: {e.msg}"}
        return json.dumps(result)
    g = {"__name__": "__main__", "__builtins__": __builtins__}
    try:
        exec(code, g)
    except SystemExit as e:
        if e.code not in (None, 0):
            sys.stderr.write(f"O programa terminou com código {e.code}\n")
            result = {"status": "runtime_error"}
    except BaseException as e:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "main.py"]
        text = "Traceback (most recent call last):\n" + "".join(traceback.format_list(frames))
        text += "".join(traceback.format_exception_only(type(e), e))
        sys.stderr.write(text)
        result = {"status": "runtime_error", "message": f"{type(e).__name__}: {e}"}
        if frames:
            result["line"] = frames[-1].lineno
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
    return json.dumps(result)
`;
