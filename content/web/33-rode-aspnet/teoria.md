Agora o mesmo servidor de tarefas em **C#**, com as **Minimal APIs** do ASP.NET Core: um arquivo só, no estilo
do Express e do Flask, mas com tipos (o compilador avisa se a rota devolve uma coisa e o código espera outra).

## 1. Instalar o .NET

Instale o **.NET SDK** 10 (dotnet.microsoft.com; o SDK, não só o "runtime"). Num terminal novo:

```text
dotnet --version
```

## 2. Criar o projeto

```text
dotnet new web -o TarefasApi
cd TarefasApi
```

O modelo `web` é o projeto ASP.NET mais enxuto: um `TarefasApi.csproj` (a ficha do projeto, como o
`package.json`) e um `Program.cs` com um "Hello World!". As pastas `bin` e `obj` são geradas no build e vão para
o `.gitignore` (`dotnet new gitignore` cria um pronto).

## 3. O servidor

Troque o conteúdo do `Program.cs` por:

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var tarefas = new List<Tarefa> { new(1, "Estudar SQL", false) };
var proximoId = 2;

app.MapGet("/tarefas", () => tarefas);

app.MapGet("/tarefas/{id:int}", (int id) =>
    tarefas.Find(t => t.Id == id) is Tarefa achada
        ? Results.Ok(achada)
        : Results.NotFound(new { erro = "tarefa não encontrada" }));

app.MapPost("/tarefas", (NovaTarefa nova) =>
{
    if (string.IsNullOrWhiteSpace(nova.Titulo))
        return Results.BadRequest(new { erro = "titulo é obrigatório" });
    var tarefa = new Tarefa(proximoId++, nova.Titulo, false);
    tarefas.Add(tarefa);
    return Results.Created($"/tarefas/{tarefa.Id}", tarefa);
});

app.MapDelete("/tarefas/{id:int}", (int id) =>
    tarefas.RemoveAll(t => t.Id == id) > 0
        ? Results.NoContent()
        : Results.NotFound(new { erro = "tarefa não encontrada" }));

app.Run();

record Tarefa(int Id, string Titulo, bool Feita);
record NovaTarefa(string? Titulo);
```

O que é diferente dos outros dois:

- **O corpo vira objeto sozinho.** O parâmetro `NovaTarefa nova` diz ao ASP.NET: "leia o JSON do corpo como uma
  `NovaTarefa`". Um corpo que não é JSON já volta com 400 antes de chegar no seu código.
- **`record`** é uma classe de dados curta: `record Tarefa(int Id, string Titulo, bool Feita)` já tem construtor,
  propriedades e `ToString`. Na resposta, as propriedades viram JSON com a primeira letra minúscula
  (`{"id":1,"titulo":"Estudar SQL","feita":false}`).
- **`Results`** monta a resposta: `Ok` (200), `Created` (201, com o cabeçalho `Location`), `NoContent` (204),
  `BadRequest` (400), `NotFound` (404).
- `{id:int}` no caminho funciona como o `<int:id>` do Flask: `/tarefas/abc` nem casa com a rota (404).

## 4. Rodar e testar

```text
dotnet run
```

O terminal mostra `Now listening on: http://localhost:5xxx`: o número da porta vem do arquivo
`Properties/launchSettings.json` e muda de projeto para projeto. Use esse endereço no navegador e no curl:

```text
curl.exe http://localhost:5123/tarefas
curl.exe -i -X POST http://localhost:5123/tarefas -H "Content-Type: application/json" -d "{\"titulo\": \"Ler o guia\"}"
```

Para recompilar e reiniciar a cada vez que salvar, use `dotnet watch` no lugar de `dotnet run`.

:::erro-comum Esquecer o `Content-Type`
Sem `-H "Content-Type: application/json"`, o ASP.NET não tenta ler o corpo como JSON e responde **415
Unsupported Media Type** antes de chamar o seu código. O Express, no mesmo caso, deixaria o `req.body` vazio.
:::

## 5. E o banco?

O pacote oficial para SQLite é o `Microsoft.Data.Sqlite`:

```text
dotnet add package Microsoft.Data.Sqlite
```

```csharp
using Microsoft.Data.Sqlite;

const string Conexao = "Data Source=tarefas.db";

using (var con = new SqliteConnection(Conexao))
{
    con.Open();
    var cmd = con.CreateCommand();
    cmd.CommandText = """
        CREATE TABLE IF NOT EXISTS tarefas (
          id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, feita INTEGER NOT NULL DEFAULT 0)
        """;
    cmd.ExecuteNonQuery();
}

app.MapPost("/tarefas", (NovaTarefa nova) =>
{
    // ... validação igual à de cima ...
    using var con = new SqliteConnection(Conexao);
    con.Open();
    var cmd = con.CreateCommand();
    cmd.CommandText = "INSERT INTO tarefas (titulo) VALUES ($titulo) RETURNING id";
    cmd.Parameters.AddWithValue("$titulo", nova.Titulo);
    var id = Convert.ToInt32(cmd.ExecuteScalar());
    return Results.Created($"/tarefas/{id}", new Tarefa(id, nova.Titulo!, false));
});
```

O `$titulo` é o mesmo papel do `?`: o valor vai separado do SQL. Em projetos maiores, muita gente usa o
**Entity Framework Core**, que gera o SQL a partir das classes; vale aprender o SQL puro primeiro, para entender
o que ele faz por baixo.

:::quiz
O que o ASP.NET responde a um `POST /tarefas` com o corpo `oi` (que não é JSON) e o `Content-Type` certo?
- [x] 400, sem chamar o seu código
- [ ] 500, porque o código quebra
- [ ] 201, com o título vazio
---
Ler o corpo como `NovaTarefa` faz parte de chamar a rota. Se o JSON é inválido, o ASP.NET já responde 400.
:::

:::quiz
Nos três guias, a lista de tarefas fica numa variável. O que acontece se dois usuários criarem tarefas ao mesmo
tempo?
- [ ] nada de especial, é sempre seguro
- [x] pode dar problema: servidores atendem várias requisições em paralelo, e um banco de dados resolve isso
- [ ] o servidor recusa a segunda requisição
---
O ASP.NET (e o Flask com várias threads) atende requisições ao mesmo tempo, e uma `List` não foi feita para
isso. O banco de dados cuida da concorrência: é mais um motivo para usar um.
:::
