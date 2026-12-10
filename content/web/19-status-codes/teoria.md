Toda resposta HTTP começa com um **código de status**: um número de três algarismos que diz, antes de qualquer
corpo, **como foi**. O cliente (o `fetch`, o navegador, outro programa) decide o que fazer olhando esse número.

## As famílias

| Começa com | Quer dizer             | Exemplos                                                  |
|------------|------------------------|-----------------------------------------------------------|
| `2xx`      | deu certo              | `200 OK`, `201 Created`, `204 No Content`                 |
| `3xx`      | vá para outro lugar    | `301 Moved Permanently`, `304 Not Modified`               |
| `4xx`      | o **cliente** errou    | `400 Bad Request`, `401`, `403`, `404 Not Found`, `409`   |
| `5xx`      | o **servidor** errou   | `500 Internal Server Error`, `503 Service Unavailable`    |

A regra de ouro: **4xx** = o pedido tem um problema (e repetir igual vai dar o mesmo erro); **5xx** = o pedido
estava certo, mas o servidor falhou.

## Os mais usados numa API

| Código | Quando                                                                 |
|--------|------------------------------------------------------------------------|
| `200`  | leu ou atualizou e devolve o resultado                                 |
| `201`  | **criou** algo (resposta típica de um `POST`), devolvendo o criado     |
| `204`  | deu certo e **não há corpo** (típico de um `DELETE`)                   |
| `400`  | dados inválidos (faltou campo, tipo errado, JSON quebrado)            |
| `401`  | não sei quem você é (faltou login/token)                               |
| `403`  | sei quem você é, mas você não pode fazer isso                         |
| `404`  | não existe (rota ou recurso: a tarefa 99)                              |
| `409`  | conflito com o estado atual (o login já está em uso)                   |
| `500`  | erro inesperado no servidor (uma exceção no código)                    |

## Mudando o status: `res.status(...)`

`res.status(n)` muda o código e devolve o próprio `res`, então dá para **encadear**: `res.status(201).json(x)`.

:::executar
```javascript
import express from 'express';
const app = express();
app.use(express.json());

const livros = [{ id: 1, titulo: 'Dom Casmurro' }];

app.get('/livros/:id', (req, res) => {
  const livro = livros.find((l) => l.id === Number(req.params.id));
  if (!livro) {
    return res.status(404).json({ erro: 'Livro não encontrado' });
  }
  res.json(livro);
});

app.post('/livros', (req, res) => {
  const novo = { id: livros.length + 1, titulo: req.body.titulo };
  livros.push(novo);
  res.status(201).json(novo);
});

app.delete('/livros/:id', (req, res) => {
  res.sendStatus(204);   // status + o texto padrão dele, sem corpo JSON
});

app.listen(3000);
```
```entrada
GET /livros/1
GET /livros/7
POST /livros {"titulo": "Memórias Póstumas"}
GET /livros/2
DELETE /livros/1
```
:::

(`/livros/:id` é uma rota com **parâmetro**: o `:id` casa com qualquer valor naquela parte do caminho, e o valor
fica em `req.params.id`. Mais sobre isso no tópico de REST.)

:::erro-comum Esquecer o `return`
```javascript
if (!livro) res.status(404).json({ erro: 'não achei' });
res.json(livro);   // roda também!
```
Sem o `return`, o código continua e tenta responder **de novo**: o Express reclama "Cannot set headers after they
are sent to the client". Use `return res.status(404).json(...)`.
:::

:::preveja
O que o servidor responde?
```javascript
import express from 'express';
const app = express();
app.get('/idade/:n', (req, res) => {
  const n = Number(req.params.n);
  if (Number.isNaN(n)) return res.status(400).send('não é número');
  res.send(n >= 18 ? 'maior' : 'menor');
});
app.listen(3000);
```
```entrada
GET /idade/20
GET /idade/abc
GET /idade
```
```saida
GET /idade/20 → 200 maior
GET /idade/abc → 400 não é número
GET /idade → 404 Cannot GET /idade
```
:::

## Erros no próprio servidor: 500

Se o handler lança uma exceção, o Express responde **500** e registra o erro no log do servidor (aqui, em
vermelho). O cliente não vê os detalhes, e é bom que não veja: mensagens de erro internas podem vazar segredos.

:::executar
```javascript
import express from 'express';
const app = express();
const config = undefined;
app.get('/porta', (req, res) => {
  res.send(`porta ${config.porta}`);   // config é undefined
});
app.listen(3000);
```
```entrada
GET /porta
```
:::

:::quiz
Um `POST /usuarios` tenta criar o login `ana`, mas ele já existe. Qual status combina melhor?
- [ ] 200
- [ ] 404
- [x] 409
- [ ] 500
---
O pedido é válido, mas **conflita** com o que já existe: `409 Conflict`. Não é 404 (nada faltou) nem 500 (o servidor
não falhou: ele recusou).
:::

:::quiz
Qual a diferença entre 401 e 403?
- [x] 401: falta se identificar (login/token); 403: identificado, mas sem permissão
- [ ] 401: sem permissão; 403: recurso não existe
- [ ] são sinônimos
---
`401 Unauthorized` tem um nome confuso: quer dizer **não autenticado** ("quem é você?"). `403 Forbidden` é **não
autorizado** ("sei quem você é, e não pode").
:::
