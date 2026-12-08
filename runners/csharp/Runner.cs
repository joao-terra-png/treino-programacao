using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

/// <summary>
/// Compila (Roslyn) e executa um programa C# em memória, dentro do .NET WebAssembly.
/// Duas etapas separadas para que o worker só comece a contar o timeout na execução:
///   Compile(code)  -> { ok, compileMs, stderr, diagnostics: [{line, col, endLine, endCol, severity, message, id}] }
///   Execute(stdin) -> { status, stdout, stderr, timeMs }
/// O timeout (laço infinito) é responsabilidade do worker, que encerra e recria o runtime.
/// </summary>
public static partial class Runner
{
    static List<MetadataReference>? refs;
    static byte[]? lastImage;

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
        // Mensagens do compilador em português; a cultura de formatação continua invariante.
        CultureInfo.CurrentUICulture = CultureInfo.DefaultThreadCurrentUICulture = new CultureInfo("pt-BR");
        refs = new();
        var asm = typeof(Runner).Assembly;
        foreach (var name in asm.GetManifestResourceNames())
        {
            if (!name.StartsWith("refs/")) continue;
            using var s = asm.GetManifestResourceStream(name)!;
            using var ms = new MemoryStream();
            s.CopyTo(ms);
            refs.Add(MetadataReference.CreateFromImage(ms.ToArray()));
        }
        return refs;
    }

    /// <summary>Carrega o Roslyn e as referências compilando um programa mínimo. Devolve o tempo em ms.</summary>
    [JSExport]
    public static int Warmup()
    {
        var sw = Stopwatch.StartNew();
        Compile("System.Console.Write(\"\");");
        lastImage = null;
        return (int)sw.ElapsedMilliseconds;
    }

    [JSExport]
    public static string Compile(string code)
    {
        var sw = Stopwatch.StartNew();
        var parseOpts = new CSharpParseOptions(LanguageVersion.Latest);
        var usings = string.Join("\n", GlobalUsings.Select(u => $"global using {u};"));
        var trees = new[]
        {
            CSharpSyntaxTree.ParseText(code, parseOpts, path: "Program.cs", encoding: Encoding.UTF8),
            CSharpSyntaxTree.ParseText(usings, parseOpts, path: "GlobalUsings.g.cs", encoding: Encoding.UTF8),
        };
        var opts = new CSharpCompilationOptions(OutputKind.ConsoleApplication)
            .WithOptimizationLevel(OptimizationLevel.Debug)
            .WithAllowUnsafe(true)
            .WithNullableContextOptions(NullableContextOptions.Disable)
            .WithConcurrentBuild(false); // sem threads no WASM
        var comp = CSharpCompilation.Create("Programa", trees, Refs(), opts);

        using var pe = new MemoryStream();
        // Sem PDB: o Roslyn calcula o checksum do PDB com Task.Run + espera bloqueante, o que não
        // funciona no .NET WASM de thread única ("Cannot wait on monitors"). Consequência: exceções
        // sem número de linha (pendência registrada no PROGRESSO.md).
        var result = comp.Emit(pe);
        var diags = result.Diagnostics
            // Erros sem posição (ex.: falta de Main) também entram; avisos só os do código do aluno.
            .Where(d => d.Severity == DiagnosticSeverity.Error || (d.Severity == DiagnosticSeverity.Warning && d.Location.SourceTree?.FilePath == "Program.cs"))
            .Select(d =>
            {
                var span = d.Location.GetLineSpan();
                // Sem posição no Program.cs: linha 0 (o editor não sublinha).
                if (d.Location.SourceTree?.FilePath != "Program.cs")
                    return new Diag(0, 0, 0, 0, "error", d.GetMessage(CultureInfo.CurrentUICulture), d.Id);
                return new Diag(
                    span.StartLinePosition.Line + 1, span.StartLinePosition.Character + 1,
                    span.EndLinePosition.Line + 1, span.EndLinePosition.Character + 1,
                    d.Severity == DiagnosticSeverity.Error ? "error" : "warning",
                    d.GetMessage(CultureInfo.CurrentUICulture), d.Id);
            })
            .ToList();
        lastImage = result.Success ? pe.ToArray() : null;
        var stderr = string.Join("\n", diags.Where(d => d.severity == "error")
            .Select(d => d.line > 0 ? $"Program.cs({d.line},{d.col}): erro {d.id}: {d.message}" : $"erro {d.id}: {d.message}"));
        return JsonSerializer.Serialize(new CompileResult(result.Success, (int)sw.ElapsedMilliseconds, stderr, diags), JsonCtx.Default.CompileResult);
    }

    [JSExport]
    public static string Execute(string stdin)
    {
        if (lastImage == null)
            return JsonSerializer.Serialize(new ExecResult("runtime_error", "", "Nada compilado.", 0), JsonCtx.Default.ExecResult);

        var stdout = new JsWriter(false);
        var stderr = new JsWriter(true);
        var oldOut = Console.Out; var oldErr = Console.Error;
        Console.SetOut(stdout); Console.SetError(stderr); Console.SetIn(new StringReader(stdin));
        var status = "ok";
        var sw = Stopwatch.StartNew();
        try
        {
            // Cada execução carrega um assembly novo; os anteriores só saem da memória quando o worker é recriado.
            var asm = Assembly.Load(lastImage);
            var entry = asm.EntryPoint ?? throw new InvalidOperationException("Programa sem método Main.");
            var args = entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() };
            var ret = entry.Invoke(null, args);
            if (ret is Task t) t.GetAwaiter().GetResult();
        }
        catch (TargetInvocationException tie) when (tie.InnerException != null)
        {
            status = "runtime_error";
            stderr.WriteLine(FormatException(tie.InnerException));
        }
        catch (Exception e)
        {
            status = "runtime_error";
            stderr.WriteLine(FormatException(e));
        }
        finally
        {
            stdout.Flush(); stderr.Flush();
            Console.SetOut(oldOut); Console.SetError(oldErr);
        }
        // stdout/stderr já foram entregues ao worker por Output(); aqui vão só status e tempo.
        return JsonSerializer.Serialize(new ExecResult(status, "", "", (int)sw.ElapsedMilliseconds), JsonCtx.Default.ExecResult);
    }

    static string FormatException(Exception e)
    {
        // Tipo, mensagem e as linhas da pilha que são do programa do aluno (com o número da linha em Program.cs).
        var sb = new StringBuilder();
        sb.Append("Exceção não tratada: ").Append(e.GetType().FullName).Append(": ").Append(e.Message);
        foreach (var l in (e.StackTrace ?? "").Split('\n'))
            if (l.Contains("Program.cs") || !(l.Contains(" System.") || l.Contains(" Runner.")))
                if (l.Trim().Length > 0) sb.Append('\n').Append(l.TrimEnd());
        return sb.ToString();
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

public record Diag(int line, int col, int endLine, int endCol, string severity, string message, string id);
public record CompileResult(bool ok, int compileMs, string stderr, List<Diag> diagnostics);
public record ExecResult(string status, string stdout, string stderr, int timeMs);

[System.Text.Json.Serialization.JsonSerializable(typeof(CompileResult))]
[System.Text.Json.Serialization.JsonSerializable(typeof(ExecResult))]
public partial class JsonCtx : System.Text.Json.Serialization.JsonSerializerContext { }
