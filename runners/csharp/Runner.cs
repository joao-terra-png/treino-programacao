using System.Collections.Immutable;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Reflection.Metadata;
using System.Reflection.Metadata.Ecma335;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Loader;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.Emit;

/// <summary>
/// Compila (Roslyn) e executa um programa C# em memória, dentro do .NET WebAssembly.
/// Duas etapas separadas para que o worker só comece a contar o timeout na execução:
///   Compile(code)  -> { ok, compileMs, stderr, diagnostics: [{line, col, endLine, endCol, severity, message, id, arquivo}] }
///   Execute(stdin) -> { status, stdout, stderr, timeMs, line?, message?, arquivo? }
/// Com vários arquivos (pacote com as marcas de src/conteudo/arquivos.ts), `arquivo` diz de qual arquivo é a linha.
/// O timeout (laço infinito) é responsabilidade de quem chama (worker no navegador, worker_thread no
/// validador), que encerra e recria o runtime.
/// </summary>
public static partial class Runner
{
    static List<MetadataReference>? refs;
    static byte[]? lastImage;
    /// <summary>Código da última compilação e o JSON devolvido: "Enviar" roda o mesmo código em vários casos.</summary>
    static string? lastCode;
    static string? lastJson;
    /// <summary>Token do método -> (IL offset, linha, arquivo) dos sequence points, lidos do PDB da última compilação.</summary>
    static Dictionary<int, (int offset, int line, string? file)[]> lineMap = new();

    /// <summary>
    /// Vários arquivos num texto só (a mesma marca de src/conteudo/arquivos.ts): "// ===== arquivo: Animal.cs =====".
    /// null = um arquivo só.
    /// </summary>
    static readonly Regex Marca = new(@"^// ===== arquivo: ([\w./-]+?)( \(pronto\))? =====\r?$", RegexOptions.Compiled);

    static List<(string nome, string texto)>? SepararArquivos(string code)
    {
        var linhas = code.Split('\n');
        if (!Marca.IsMatch(linhas[0])) return null;
        var arquivos = new List<(string, string)>();
        string? nome = null;
        var atual = new List<string>();
        void Fechar()
        {
            if (nome == null) return;
            if (atual.Count > 0 && atual[^1] == "") atual.RemoveAt(atual.Count - 1);
            arquivos.Add((nome, string.Join("\n", atual)));
        }
        foreach (var linha in linhas)
        {
            var m = Marca.Match(linha);
            if (m.Success) { Fechar(); nome = m.Groups[1].Value; atual = new(); }
            else atual.Add(linha);
        }
        Fechar();
        return arquivos;
    }

    /// <summary>Manda um pedaço da saída para o worker (que junta, limita e repassa à página).</summary>
    [JSImport("output", "runner")]
    internal static partial void Output(bool isErr, string text);

    static readonly string[] GlobalUsings =
    {
        "System", "System.Collections.Generic", "System.IO", "System.Linq", "System.Text", "System.Threading.Tasks",
    };

    static List<MetadataReference> Refs()
    {
        if (refs != null) return refs;
        InstalarPortugues();
        refs = new();
        var asm = typeof(Runner).Assembly;
        foreach (var name in asm.GetManifestResourceNames())
        {
            if (!name.StartsWith("refs/")) continue;
            refs.Add(MetadataReference.CreateFromImage(LerRecurso(name)));
        }
        return refs;
    }

    static byte[] LerRecurso(string name)
    {
        using var s = typeof(Runner).Assembly.GetManifestResourceStream(name)!;
        using var ms = new MemoryStream();
        s.CopyTo(ms);
        return ms.ToArray();
    }

    /// <summary>
    /// Mensagens do compilador em português. Os assemblies satélite pt-BR do Roslyn vêm embutidos
    /// (o build netstandard2.0 é referenciado por &lt;Reference&gt;, e aí o SDK não publica os satélites);
    /// quando o ResourceManager pede "Microsoft.CodeAnalysis[.CSharp].resources, Culture=pt-BR",
    /// o evento Resolving entrega a DLL embutida. A cultura de formatação continua invariante.
    /// </summary>
    static void InstalarPortugues()
    {
        AssemblyLoadContext.Default.Resolving += (ctx, name) =>
        {
            if (name.CultureName != "pt-BR" || name.Name == null) return null;
            var recurso = $"sat/{name.Name}.dll";
            if (typeof(Runner).Assembly.GetManifestResourceInfo(recurso) == null) return null;
            return ctx.LoadFromStream(new MemoryStream(LerRecurso(recurso)));
        };
        CultureInfo.CurrentUICulture = CultureInfo.DefaultThreadCurrentUICulture = new CultureInfo("pt-BR");
    }

    /// <summary>Carrega o Roslyn e as referências compilando um programa mínimo. Devolve o tempo em ms.</summary>
    [JSExport]
    public static int Warmup()
    {
        var sw = Stopwatch.StartNew();
        Compile("System.Console.Write(\"\");");
        lastImage = null; lastCode = null; lastJson = null;
        return (int)sw.ElapsedMilliseconds;
    }

    [JSExport]
    public static string Compile(string code)
    {
        if (code == lastCode && lastJson != null) return lastJson;
        var sw = Stopwatch.StartNew();
        var parseOpts = new CSharpParseOptions(LanguageVersion.Latest);
        var usings = string.Join("\n", GlobalUsings.Select(u => $"global using {u};"));
        // Caminho vazio de propósito: para árvores COM caminho o Roslyn calcula o checksum do documento
        // do PDB com Task.Run + espera bloqueante, impossível no WASM de thread única ("Cannot wait on
        // monitors"). Sem caminho, o documento é criado sem checksum e o PDB sai normalmente.
        // Vários arquivos: uma árvore por arquivo, cada uma começando com #line 1 "Nome.cs". O #line dá o nome do
        // arquivo às mensagens (GetMappedLineSpan) e aos documentos do PDB (as linhas das exceções), sem o checksum.
        var pacote = SepararArquivos(code);
        var doAluno = pacote == null
            ? new List<SyntaxTree> { CSharpSyntaxTree.ParseText(code, parseOpts, path: "", encoding: Encoding.UTF8) }
            : pacote.Select(a => CSharpSyntaxTree.ParseText($"#line 1 \"{a.nome}\"\n{a.texto}", parseOpts, path: "", encoding: Encoding.UTF8)).ToList();
        var trees = doAluno.Append(CSharpSyntaxTree.ParseText(usings, parseOpts, path: "", encoding: Encoding.UTF8)).ToArray();
        var opts = new CSharpCompilationOptions(OutputKind.ConsoleApplication)
            .WithOptimizationLevel(OptimizationLevel.Debug)
            .WithAllowUnsafe(true)
            // "string?" sem avisos, mas também sem as análises de null (que confundem quem está começando).
            .WithNullableContextOptions(NullableContextOptions.Annotations)
            .WithConcurrentBuild(false); // sem threads no WASM
        var comp = CSharpCompilation.Create("Programa", trees, Refs(), opts);

        using var pe = new MemoryStream();
        using var pdb = new MemoryStream();
        var result = comp.Emit(pe, pdb, options: new EmitOptions(debugInformationFormat: DebugInformationFormat.PortablePdb));
        var diags = result.Diagnostics
            // Erros sem posição (ex.: falta de Main) também entram; avisos só os do código do aluno.
            .Where(d => d.Severity == DiagnosticSeverity.Error || (d.Severity == DiagnosticSeverity.Warning && doAluno.Contains(d.Location.SourceTree!)))
            .Select(d =>
            {
                var msg = d.GetMessage(CultureInfo.CurrentUICulture);
                // Sem posição no código do aluno: linha 0 (o editor não sublinha).
                if (d.Location.SourceTree == null || !doAluno.Contains(d.Location.SourceTree))
                    return new Diag(0, 0, 0, 0, "error", msg, d.Id, null);
                var span = d.Location.GetMappedLineSpan();
                return new Diag(
                    span.StartLinePosition.Line + 1, span.StartLinePosition.Character + 1,
                    span.EndLinePosition.Line + 1, span.EndLinePosition.Character + 1,
                    d.Severity == DiagnosticSeverity.Error ? "error" : "warning", msg, d.Id, pacote == null ? null : span.Path);
            })
            .ToList();
        lastImage = result.Success ? pe.ToArray() : null;
        lineMap = result.Success ? LerLinhas(pdb.ToArray()) : new();
        var stderr = string.Join("\n", diags.Where(d => d.severity == "error")
            .Select(d => d.line > 0 ? $"{d.arquivo ?? "Program.cs"}({d.line},{d.col}): erro {d.id}: {d.message}" : $"erro {d.id}: {d.message}"));
        lastCode = code;
        return lastJson = JsonSerializer.Serialize(new CompileResult(result.Success, (int)sw.ElapsedMilliseconds, stderr, diags), JsonCtx.Default.CompileResult);
    }

    /// <summary>Lê os sequence points do PDB portátil: é o que dá o número da linha de cada quadro da pilha.</summary>
    static Dictionary<int, (int offset, int line, string? file)[]> LerLinhas(byte[] pdb)
    {
        var map = new Dictionary<int, (int, int, string?)[]>();
        using var provider = MetadataReaderProvider.FromPortablePdbImage(ImmutableArray.Create(pdb));
        var reader = provider.GetMetadataReader();
        foreach (var h in reader.MethodDebugInformation)
        {
            var pontos = reader.GetMethodDebugInformation(h).GetSequencePoints()
                .Where(p => !p.IsHidden)
                .Select(p => (p.Offset, p.StartLine, NomeDoDocumento(reader, p.Document)))
                .OrderBy(p => p.Offset)
                .ToArray();
            if (pontos.Length > 0) map[MetadataTokens.GetToken(h.ToDefinitionHandle())] = pontos;
        }
        return map;
    }

    /// <summary>Nome do documento do sequence point: o do #line nos pacotes; vazio (null) com um arquivo só.</summary>
    static string? NomeDoDocumento(MetadataReader reader, DocumentHandle h)
    {
        if (h.IsNil) return null;
        var nome = reader.GetString(reader.GetDocument(h).Name);
        return nome == "" ? null : nome;
    }

    [JSExport]
    public static string Execute(string stdin)
    {
        if (lastImage == null)
            return JsonSerializer.Serialize(new ExecResult("runtime_error", "", "Nada compilado.", 0, 0, null, null), JsonCtx.Default.ExecResult);

        var stdout = new JsWriter(false);
        var stderr = new JsWriter(true);
        var oldOut = Console.Out; var oldErr = Console.Error;
        Console.SetOut(stdout); Console.SetError(stderr); Console.SetIn(new StringReader(stdin));
        var status = "ok";
        int line = 0;
        string? arquivo = null;
        string? message = null;
        Assembly? asm = null;
        var sw = Stopwatch.StartNew();
        try
        {
            // Um assembly novo a cada execução (os campos static do aluno começam zerados em cada caso
            // de teste); os anteriores só saem da memória quando o worker é recriado.
            asm = Assembly.Load(lastImage);
            var entry = asm.EntryPoint ?? throw new InvalidOperationException("Programa sem método Main.");
            var args = entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() };
            var ret = entry.Invoke(null, args);
            if (ret is Task t) { t.GetAwaiter().GetResult(); ret = t.GetType().GetProperty("Result")?.GetValue(t); }
            if (ret is int codigo && codigo != 0)
            {
                status = "runtime_error";
                stdout.Flush();
                stderr.WriteLine($"O programa terminou com código {codigo}.");
            }
        }
        catch (Exception e)
        {
            var ex = e is TargetInvocationException { InnerException: not null } tie ? tie.InnerException : e;
            status = "runtime_error";
            stdout.Flush();
            var texto = FormatarExcecao(ex!, asm, out line, out arquivo);
            message = $"{ex!.GetType().Name}: {ex.Message}";
            stderr.WriteLine(texto);
        }
        finally
        {
            stdout.Flush(); stderr.Flush();
            Console.SetOut(oldOut); Console.SetError(oldErr);
        }
        // stdout/stderr já foram entregues ao worker por Output(); aqui vão só status, tempo e a linha do erro.
        return JsonSerializer.Serialize(new ExecResult(status, "", "", (int)sw.ElapsedMilliseconds, line, message, arquivo), JsonCtx.Default.ExecResult);
    }

    /// <summary>
    /// Tipo, mensagem, uma explicação em português (para as exceções mais comuns) e os quadros da pilha
    /// que são do programa do aluno, com o número da linha. `linha` = linha do quadro mais interno.
    /// </summary>
    static string FormatarExcecao(Exception e, Assembly? asm, out int linha, out string? arquivo)
    {
        linha = 0;
        arquivo = null;
        var quadros = new List<string>();
        bool lancadaPeloAluno = false;
        var frames = new StackTrace(e, false).GetFrames();
        for (int i = 0; i < frames.Length; i++)
        {
            var m = frames[i].GetMethod();
            if (m == null || asm == null || m.Module.Assembly != asm) continue;
            var (l, f) = LinhaDe(m.MetadataToken, frames[i].GetILOffset());
            if (i == 0) lancadaPeloAluno = true;
            if (linha == 0 && l > 0) { linha = l; arquivo = f; }
            quadros.Add($"   em {NomeDoMetodo(m)}" + (l > 0 ? $", linha {l}" + (f != null ? $" de {f}" : "") : ""));
        }
        var sb = new StringBuilder();
        sb.Append("Exceção não tratada: ").Append(e.GetType().FullName).Append(": ").Append(e.Message);
        var explicacao = Explicar(e, lancadaPeloAluno);
        if (explicacao != null) sb.Append("\n→ ").Append(explicacao);
        foreach (var q in quadros) sb.Append('\n').Append(q);
        return sb.ToString();
    }

    static (int linha, string? arquivo) LinhaDe(int token, int ilOffset)
    {
        if (ilOffset < 0 || !lineMap.TryGetValue(token, out var pontos)) return (0, null);
        (int, string?) achado = (0, null);
        foreach (var (offset, l, f) in pontos)
        {
            if (offset > ilOffset) break;
            achado = (l, f);
        }
        return achado;
    }

    static readonly Regex FuncaoLocal = new(@"g__([A-Za-z_][A-Za-z0-9_]*)\|", RegexOptions.Compiled);
    static readonly Regex Lambda = new(@"^<([^>]*)>b__", RegexOptions.Compiled);

    /// <summary>Nome legível: "Conta.Sacar(double valor)", "Main" para as instruções de nível superior, funções locais pelo nome.</summary>
    static string NomeDoMetodo(MethodBase m)
    {
        var nome = m.Name;
        string tipo = m.DeclaringType?.Name ?? "";
        // Tipos gerados pelo compilador (<>c, <>c__DisplayClass) -> o tipo de fora.
        var t = m.DeclaringType;
        while (t != null && t.Name.StartsWith('<')) t = t.DeclaringType;
        if (t != null) tipo = t.Name;
        if (nome == "<Main>$") return "Main (programa principal)";
        var fl = FuncaoLocal.Match(nome);
        if (fl.Success) return fl.Groups[1].Value + "(…) (função local)";
        var la = Lambda.Match(nome);
        if (la.Success) return $"expressão lambda em {(la.Groups[1].Value == "<Main>$" ? "Main" : la.Groups[1].Value)}";
        var pars = string.Join(", ", m.GetParameters().Select(p => $"{NomeDoTipo(p.ParameterType)} {p.Name}"));
        if (nome == ".ctor") return $"{tipo}({pars}) (construtor)";
        if (nome.StartsWith("get_") || nome.StartsWith("set_")) return $"{tipo}.{nome[4..]} (propriedade)";
        return $"{tipo}.{nome}({pars})";
    }

    static string NomeDoTipo(Type t)
    {
        if (t.IsArray) return NomeDoTipo(t.GetElementType()!) + "[]";
        if (t.IsByRef) return "ref " + NomeDoTipo(t.GetElementType()!);
        if (t.IsGenericType)
        {
            var baseName = t.Name[..t.Name.IndexOf('`')];
            return $"{baseName}<{string.Join(", ", t.GetGenericArguments().Select(NomeDoTipo))}>";
        }
        return Type.GetTypeCode(t) switch
        {
            TypeCode.Int32 => "int", TypeCode.Int64 => "long", TypeCode.Double => "double", TypeCode.String => "string",
            TypeCode.Boolean => "bool", TypeCode.Char => "char", TypeCode.Decimal => "decimal", TypeCode.Single => "float",
            _ => t == typeof(object) ? "object" : t.Name,
        };
    }

    /// <summary>
    /// Explicação em português (as mensagens do runtime .NET só existem em inglês). Exceções que o
    /// próprio aluno lançou com `throw` (quadro mais interno no código dele) já têm a mensagem dele:
    /// só explicamos as que o runtime gera nesse caso (índice, null, divisão…).
    /// </summary>
    static string? Explicar(Exception e, bool lancadaPeloAluno)
    {
        string? sempre = e switch
        {
            IndexOutOfRangeException => "Índice fora dos limites do vetor: os índices vão de 0 até Length - 1.",
            NullReferenceException => "Você usou um objeto que é null (não foi criado com new, ou um Console.ReadLine() devolveu null porque a entrada acabou).",
            DivideByZeroException => "Divisão inteira (ou resto) por zero.",
            OverflowException => "O valor não cabe no tipo (por exemplo, um número grande demais para int).",
            InvalidCastException => "Conversão de tipo inválida: o objeto não é do tipo pedido no cast.",
            StackOverflowException or InsufficientExecutionStackException => "A pilha de chamadas estourou: provavelmente uma recursão sem caso base.",
            NotImplementedException => "Este método ainda não foi implementado: troque o throw new NotImplementedException() pelo seu código.",
            _ => null,
        };
        if (sempre != null || lancadaPeloAluno) return sempre;
        return e switch
        {
            FormatException => "O texto não está no formato esperado pela conversão (ex.: int.Parse(\"abc\"), ou um número com vírgula em vez de ponto).",
            KeyNotFoundException => "A chave não existe no dicionário. Confira com ContainsKey ou use TryGetValue.",
            ArgumentOutOfRangeException => "Índice ou argumento fora do intervalo válido (numa List<T>, os índices vão de 0 até Count - 1).",
            ArgumentNullException => "Um argumento null foi passado para um método (ex.: int.Parse(null) quando a entrada acabou).",
            ArgumentException => "Argumento inválido (ex.: Add de uma chave que já existe no Dictionary).",
            InvalidOperationException => "Operação inválida no estado atual (ex.: First() ou Max() numa sequência vazia, Pop() numa pilha vazia, ou mudar uma coleção dentro do foreach).",
            _ => null,
        };
    }
}

/// <summary>
/// TextWriter que repassa a saída ao JavaScript a cada quebra de linha (ou a cada 4 KB), para que
/// o aluno veja o que foi impresso mesmo quando o worker é encerrado por timeout.
/// </summary>
sealed class JsWriter(bool isErr) : TextWriter
{
    readonly StringBuilder buf = new();
    public override Encoding Encoding => Encoding.UTF8;
    public override void Write(char value) { buf.Append(value); if (value == '\n' || buf.Length >= 4096) Flush(); }
    public override void Write(string? value) { buf.Append(value); if ((value != null && value.Contains('\n')) || buf.Length >= 4096) Flush(); }
    public override void Write(char[] buffer, int index, int count)
    {
        buf.Append(buffer, index, count);
        if (Array.IndexOf(buffer, '\n', index, count) >= 0 || buf.Length >= 4096) Flush();
    }
    public override void Flush()
    {
        if (buf.Length > 0) { Runner.Output(isErr, buf.ToString()); buf.Clear(); }
    }
}

public record Diag(int line, int col, int endLine, int endCol, string severity, string message, string id, string? arquivo);
public record CompileResult(bool ok, int compileMs, string stderr, List<Diag> diagnostics);
public record ExecResult(string status, string stdout, string stderr, int timeMs, int line, string? message, string? arquivo);

[System.Text.Json.Serialization.JsonSerializable(typeof(CompileResult))]
[System.Text.Json.Serialization.JsonSerializable(typeof(ExecResult))]
public partial class JsonCtx : System.Text.Json.Serialization.JsonSerializerContext { }
