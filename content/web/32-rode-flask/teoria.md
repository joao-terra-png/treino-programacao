O mesmo servidor de tarefas do guia do Node, agora em **Python** com o **Flask**, um dos frameworks web mais
usados para começar. As ideias são as mesmas do Express (rotas, métodos, status, JSON); muda a sintaxe.

## 1. Python e um ambiente virtual

Instale o Python 3.12 ou mais novo (python.org; no Windows, marque "Add python.exe to PATH"). Depois, numa pasta
nova:

```text
mkdir tarefas-flask
cd tarefas-flask
py -m venv .venv
.venv\Scripts\python -m pip install flask
```

No macOS e no Linux, troque `py` por `python3` e `.venv\Scripts\python` por `.venv/bin/python`.

O **ambiente virtual** (`.venv`) é uma pasta com um Python só deste projeto: o Flask instalado aqui não se
mistura com os outros projetos. É o equivalente ao `node_modules`, e também vai para o `.gitignore`. Para
anotar as dependências: `.venv\Scripts\python -m pip freeze > requirements.txt` (quem baixar o projeto instala
tudo com `pip install -r requirements.txt`).

## 2. O servidor

Crie o `app.py`:

```python
from flask import Flask, jsonify, request

app = Flask(__name__)

tarefas = [{"id": 1, "titulo": "Estudar SQL", "feita": False}]
proximo_id = 2


@app.get("/tarefas")
def listar():
    return jsonify(tarefas)


@app.get("/tarefas/<int:id>")
def buscar(id):
    for t in tarefas:
        if t["id"] == id:
            return jsonify(t)
    return jsonify(erro="tarefa não encontrada"), 404


@app.post("/tarefas")
def criar():
    global proximo_id
    corpo = request.get_json(silent=True) or {}
    titulo = corpo.get("titulo")
    if not isinstance(titulo, str) or not titulo.strip():
        return jsonify(erro="titulo é obrigatório"), 400
    tarefa = {"id": proximo_id, "titulo": titulo, "feita": False}
    proximo_id += 1
    tarefas.append(tarefa)
    return jsonify(tarefa), 201


@app.delete("/tarefas/<int:id>")
def apagar(id):
    for i, t in enumerate(tarefas):
        if t["id"] == id:
            tarefas.pop(i)
            return "", 204
    return jsonify(erro="tarefa não encontrada"), 404


if __name__ == "__main__":
    app.run(port=5000, debug=True)
```

Comparando com o Express:

| Express                               | Flask                                   |
|---------------------------------------|-----------------------------------------|
| `app.get('/tarefas/:id', ...)`        | `@app.get("/tarefas/<int:id>")`         |
| `Number(req.params.id)`               | o `<int:id>` já converte (e dá 404 se não for número) |
| `req.body` com `express.json()`       | `request.get_json()`                    |
| `res.status(201).json(x)`             | `return jsonify(x), 201`                |
| `res.sendStatus(204)`                 | `return "", 204`                        |

## 3. Rodar e testar

```text
.venv\Scripts\python app.py
```

Com `debug=True`, o servidor reinicia sozinho quando você salva o arquivo e mostra o erro detalhado no navegador
(nunca deixe ligado num servidor de verdade: a página de erro permite rodar código). Teste como no guia do Node,
trocando a porta para 5000:

```text
curl.exe http://localhost:5000/tarefas
curl.exe -i -X POST http://localhost:5000/tarefas -H "Content-Type: application/json" -d "{\"titulo\": \"Ler o guia\"}"
```

:::nota Porta 5000 no macOS
No macOS, o AirPlay costuma ocupar a porta 5000. Se aparecer "Address already in use", use `app.run(port=5001)`.
:::

## 4. E o banco?

O Python já traz o SQLite: o módulo `sqlite3`, sem instalar nada.

```python
import sqlite3

def conectar():
    con = sqlite3.connect("tarefas.db")
    con.row_factory = sqlite3.Row          # linhas que viram dicionário
    return con

with conectar() as con:
    con.execute("""CREATE TABLE IF NOT EXISTS tarefas (
        id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, feita INTEGER NOT NULL DEFAULT 0)""")


@app.get("/tarefas")
def listar():
    with conectar() as con:
        linhas = con.execute("SELECT * FROM tarefas").fetchall()
    return jsonify([dict(l) for l in linhas])


@app.post("/tarefas")
def criar():
    # ... validação igual à de cima ...
    with conectar() as con:
        cur = con.execute("INSERT INTO tarefas (titulo) VALUES (?)", (titulo,))
    return jsonify(id=cur.lastrowid, titulo=titulo, feita=0), 201
```

O `with` confirma a transação (o `commit`) no fim do bloco. E, como no Node, os valores vão **separados**, no
`?`, nunca colados no texto do SQL.

:::quiz
O que o Flask responde a `GET /tarefas/abc`, com a rota `@app.get("/tarefas/<int:id>")`?
- [ ] 400, porque o id não é número
- [x] 404, porque nenhuma rota casa com `/tarefas/abc`
- [ ] 500, porque `int("abc")` dá erro
---
O conversor `<int:...>` faz parte do caminho: `abc` não casa com ele, então para o Flask a rota nem existe.
:::

:::quiz
Para que serve a pasta `.venv`?
- [x] guardar um Python com as bibliotecas só deste projeto
- [ ] guardar o banco de dados
- [ ] deixar o servidor mais rápido
---
Cada projeto tem as suas versões de bibliotecas, sem conflito com os outros. Ela não vai para o Git: o
`requirements.txt` basta para recriá-la.
:::
