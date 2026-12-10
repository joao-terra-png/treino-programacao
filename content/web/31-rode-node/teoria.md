Nos tópicos de back-end, o Express rodava **simulado** no navegador: as requisições vinham da caixa de entrada.
Este guia monta o mesmo tipo de servidor **de verdade** no seu computador, com o Express oficial, recebendo
requisições do navegador e do terminal. Não tem exercício: siga os passos e marque como lido.

:::nota O que muda em relação ao site
Quase nada no código: as rotas, `req`, `res`, `express.json()` e os middlewares são os mesmos. Muda o jeito de
mandar requisições (navegador, `curl` ou uma extensão como o Thunder Client do VS Code) e o servidor **fica
rodando** até você parar com `Ctrl+C`.
:::

## 1. Instalar o Node.js

Baixe a versão **LTS** em nodejs.org e instale (no Windows, o instalador já coloca o `node` e o `npm` no PATH).
Abra um terminal **novo** e confira:

```text
node --version
npm --version
```

Se aparecerem números (o Node 22 ou mais novo serve), está pronto.

## 2. Criar o projeto

```text
mkdir tarefas-api
cd tarefas-api
npm init -y
npm install express
```

- `npm init -y` cria o `package.json`, a "ficha" do projeto.
- `npm install express` baixa o Express para a pasta `node_modules` e anota a dependência no `package.json`.
  (Se usar Git, ponha `node_modules` no `.gitignore`: qualquer um recria a pasta com `npm install`.)

Abra o `package.json` e acrescente a linha `"type": "module"`, para poder usar `import` como no site:

```json
{
  "name": "tarefas-api",
  "type": "module",
  "dependencies": {
    "express": "^5.1.0"
  }
}
```

## 3. O servidor

Crie o arquivo `servidor.js`. É o CRUD de tarefas dos tópicos de REST, inteiro:

```javascript
import express from 'express';

const app = express();
app.use(express.json());

const tarefas = [{ id: 1, titulo: 'Estudar SQL', feita: false }];
let proximoId = 2;

app.get('/tarefas', (req, res) => {
  res.json(tarefas);
});

app.get('/tarefas/:id', (req, res) => {
  const tarefa = tarefas.find((t) => t.id === Number(req.params.id));
  if (!tarefa) return res.status(404).json({ erro: 'tarefa não encontrada' });
  res.json(tarefa);
});

app.post('/tarefas', (req, res) => {
  const { titulo } = req.body ?? {};
  if (typeof titulo !== 'string' || titulo.trim() === '') {
    return res.status(400).json({ erro: 'titulo é obrigatório' });
  }
  const tarefa = { id: proximoId++, titulo, feita: false };
  tarefas.push(tarefa);
  res.status(201).json(tarefa);
});

app.delete('/tarefas/:id', (req, res) => {
  const i = tarefas.findIndex((t) => t.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ erro: 'tarefa não encontrada' });
  tarefas.splice(i, 1);
  res.sendStatus(204);
});

app.listen(3000, () => {
  console.log('Servidor em http://localhost:3000');
});
```

E rode:

```text
node servidor.js
```

O terminal fica "preso": é o servidor esperando requisições. Para parar, `Ctrl+C`. Para ele reiniciar sozinho
a cada vez que você salvar o arquivo, rode com `node --watch servidor.js`.

## 4. Mandar requisições

**GET** é o mais fácil: abra `http://localhost:3000/tarefas` no navegador.

Para os outros métodos, use o `curl` (vem no Windows 10 e 11, no macOS e no Linux), num **segundo** terminal:

```text
curl.exe http://localhost:3000/tarefas
curl.exe -X POST http://localhost:3000/tarefas -H "Content-Type: application/json" -d "{\"titulo\": \"Ler o guia\"}"
curl.exe -i -X DELETE http://localhost:3000/tarefas/1
```

- `-X` escolhe o método, `-H` manda um cabeçalho, `-d` manda o corpo e `-i` mostra a linha de status e os
  cabeçalhos da resposta.
- No PowerShell, escreva **`curl.exe`**: `curl` sozinho é um apelido para outro comando (`Invoke-WebRequest`),
  que não entende essas opções. No macOS e no Linux é só `curl`, e o corpo pode ir entre aspas simples:
  `-d '{"titulo": "Ler o guia"}'`.

:::erro-comum "EADDRINUSE"
`Error: listen EADDRINUSE: address already in use :::3000` quer dizer que outro programa (muitas vezes, o mesmo
servidor aberto em outro terminal) já usa a porta 3000. Feche o outro ou troque o número no `listen`.
:::

## 5. E o banco?

As tarefas somem quando o servidor reinicia, porque moram num vetor na memória. Para guardar de verdade, junte o
SQL dos tópicos anteriores: o Node 22.5+ traz um SQLite embutido, o módulo `node:sqlite`.

```javascript
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('tarefas.db');
db.exec(`CREATE TABLE IF NOT EXISTS tarefas (
  id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, feita INTEGER NOT NULL DEFAULT 0)`);

app.get('/tarefas', (req, res) => {
  res.json(db.prepare('SELECT * FROM tarefas').all());
});

app.post('/tarefas', (req, res) => {
  // ... validação igual à de cima ...
  const r = db.prepare('INSERT INTO tarefas (titulo) VALUES (?)').run(req.body.titulo);
  res.status(201).json({ id: Number(r.lastInsertRowid), titulo: req.body.titulo, feita: 0 });
});
```

:::erro-comum Montar o SQL com o texto do usuário
Nunca escreva `` db.exec(`INSERT INTO tarefas (titulo) VALUES ('${titulo}')`) ``. Um título como
`x'); DROP TABLE tarefas; --` vira um comando a mais: é a **injeção de SQL**. Use sempre `?` e passe os valores
separados, como acima: o banco trata o valor como dado, nunca como código.
:::

:::quiz
No PowerShell, `curl -X POST http://localhost:3000/tarefas` dá um erro estranho sobre parâmetros. Por quê?
- [ ] o servidor não aceita POST
- [x] `curl` no PowerShell é outro comando; use `curl.exe`
- [ ] falta o `-i`
---
O PowerShell tem um apelido `curl` para o `Invoke-WebRequest`, com opções diferentes. Escrevendo `curl.exe`, você
chama o curl de verdade.
:::

:::quiz
Por que os dados somem quando o servidor do passo 3 é reiniciado?
- [ ] porque o Express apaga tudo no `listen`
- [x] porque o vetor `tarefas` vive na memória do processo, que acaba no `Ctrl+C`
- [ ] porque o navegador limpa o cache
---
Variáveis vivem enquanto o programa roda. Para durar, os dados precisam ir para um arquivo ou banco de dados.
:::
