**REST** é um jeito de organizar uma API em volta de **recursos** (tarefas, usuários, produtos), cada um com um
endereço, usando os **métodos HTTP** para dizer o que fazer com ele. Não é uma biblioteca nem uma regra rígida: é
uma convenção que quase toda API segue, e que deixa qualquer API "previsível".

## Recursos e rotas

Para o recurso **tarefas**, as rotas de sempre são:

| Rota                    | Faz o quê                    | Resposta típica            |
|-------------------------|------------------------------|----------------------------|
| `GET /tarefas`          | lista todas                  | 200 + lista                |
| `GET /tarefas/:id`      | uma tarefa                   | 200 + tarefa, ou 404       |
| `POST /tarefas`         | cria uma tarefa              | 201 + a criada             |
| `PUT /tarefas/:id`      | atualiza a tarefa            | 200 + a atualizada, ou 404 |
| `DELETE /tarefas/:id`   | apaga a tarefa               | 204, ou 404                |

Repare: o **caminho** é um substantivo no plural (`/tarefas`) e o **método** é o verbo. Nada de
`/criarTarefa` ou `/apagar?id=3`.

Essas quatro operações (criar, ler, atualizar, apagar) têm um apelido: **CRUD** (*Create, Read, Update, Delete*).
Elas aparecem de novo no SQL como `INSERT`, `SELECT`, `UPDATE` e `DELETE`.

## Parâmetros de rota: `:id`

Na rota `/tarefas/:id`, o `:id` casa com qualquer valor naquela parte do caminho; o valor vai para
`req.params.id`, **sempre como texto**.

:::preveja
O que o servidor responde?
```javascript
import express from 'express';
const app = express();
app.get('/alunos/:ra/notas/:disciplina', (req, res) => {
  res.json(req.params);
});
app.listen(3000);
```
```entrada
GET /alunos/812345/notas/CC101
GET /alunos/812345/notas
```
```saida
GET /alunos/812345/notas/CC101 → 200 {"ra":"812345","disciplina":"CC101"}
GET /alunos/812345/notas → 404 Cannot GET /alunos/812345/notas
```
:::

## Parâmetro de rota × query string

- **Parâmetro de rota** (`/tarefas/3`): **qual** recurso. Faz parte do endereço.
- **Query string** (`/tarefas?feita=true&ordem=titulo`): **filtros e opções** de uma listagem. Opcional.

## Um CRUD completo

:::executar
A lista fica na memória do servidor: some quando ele reinicia (aqui, a cada execução). Guardar de verdade é o
trabalho do banco de dados (os tópicos de SQL a seguir).
```javascript
import express from 'express';
const app = express();
app.use(express.json());

let tarefas = [{ id: 1, titulo: 'Ler sobre REST', feita: true }];
let proximoId = 2;

const acharTarefa = (req) => tarefas.find((t) => t.id === Number(req.params.id));

app.get('/tarefas', (req, res) => {
  const { feita } = req.query;
  if (feita === undefined) return res.json(tarefas);
  res.json(tarefas.filter((t) => t.feita === (feita === 'true')));
});

app.get('/tarefas/:id', (req, res) => {
  const t = acharTarefa(req);
  if (!t) return res.status(404).json({ erro: 'Tarefa não encontrada' });
  res.json(t);
});

app.post('/tarefas', (req, res) => {
  const nova = { id: proximoId++, titulo: req.body.titulo, feita: false };
  tarefas.push(nova);
  res.status(201).json(nova);
});

app.put('/tarefas/:id', (req, res) => {
  const t = acharTarefa(req);
  if (!t) return res.status(404).json({ erro: 'Tarefa não encontrada' });
  t.titulo = req.body.titulo ?? t.titulo;
  t.feita = req.body.feita ?? t.feita;
  res.json(t);
});

app.delete('/tarefas/:id', (req, res) => {
  if (!acharTarefa(req)) return res.status(404).json({ erro: 'Tarefa não encontrada' });
  tarefas = tarefas.filter((t) => t.id !== Number(req.params.id));
  res.sendStatus(204);
});

app.listen(3000);
```
```entrada
POST /tarefas {"titulo": "Fazer o CRUD"}
PUT /tarefas/2 {"feita": true}
GET /tarefas?feita=true
DELETE /tarefas/1
GET /tarefas
GET /tarefas/1
```
:::

:::nota Por que `proximoId` e não `tarefas.length + 1`?
Depois de apagar, o tamanho da lista diminui e `length + 1` pode **repetir** um id que já existiu (e o cliente
ainda pode ter aquele id guardado). Um contador que só cresce nunca repete. Bancos de dados fazem igual
(`AUTOINCREMENT`).
:::

:::quiz
Qual destas rotas segue a ideia do REST para "apagar o produto 7"?
- [ ] `GET /apagarProduto?id=7`
- [ ] `POST /produtos/apagar/7`
- [x] `DELETE /produtos/7`
- [ ] `DELETE /produto?acao=apagar&id=7`
---
O recurso fica no caminho (`/produtos/7`) e a ação é o método (`DELETE`). Usar `GET` para apagar é perigoso:
navegadores e buscadores repetem `GET` sem pedir licença.
:::

:::quiz
`GET /tarefas/3` e a tarefa 3 não existe. E `GET /tarefas?feita=true` quando nenhuma tarefa está feita?
- [ ] 404 nos dois
- [x] 404 no primeiro; 200 com a lista vazia `[]` no segundo
- [ ] 200 nos dois
---
Pedir **um** recurso que não existe é 404. Uma **listagem** com filtro que não acha nada continua sendo uma
resposta certa: a lista vazia.
:::
