Servidor e cliente trocam **texto**. Para mandar um objeto (uma tarefa, uma lista de produtos), ele vira texto num
formato combinado: o **JSON** (*JavaScript Object Notation*). Quase toda API da web fala JSON.

## O formato

```json
{
  "id": 7,
  "titulo": "Estudar HTTP",
  "feita": false,
  "etiquetas": ["web", "prova"],
  "dono": { "nome": "Ana", "email": null }
}
```

- Objetos `{ }` com pares `"chave": valor`; listas `[ ]`.
- Valores: texto entre **aspas duplas**, números, `true`, `false`, `null`, objetos e listas.
- Nada de aspas simples, vírgula sobrando no fim, comentários, `undefined` ou funções.

## `JSON.stringify` e `JSON.parse`

:::executar
```javascript
const tarefa = { id: 1, titulo: 'Ler', etiquetas: ['casa'], vence: undefined };

const texto = JSON.stringify(tarefa);         // objeto → texto
console.log(texto);
console.log(typeof texto);

const devolta = JSON.parse('{"id": 2, "feita": true}');   // texto → objeto
console.log(devolta.feita, typeof devolta);
```
:::

`JSON.stringify` some com o que não existe em JSON (a chave `vence`, que era `undefined`).

:::preveja
O que aparece?
```javascript
console.log(JSON.stringify([1, 'dois', null, true]));
console.log(JSON.stringify({ a: [], b: {} }));
```
```saida
[1,"dois",null,true]
{"a":[],"b":{}}
```
:::

:::erro-comum JSON inválido
`JSON.parse("{nome: 'Ana'}")` lança `SyntaxError`: as chaves precisam de aspas e as aspas precisam ser duplas.
O certo é `{"nome": "Ana"}`.
:::

## Respondendo JSON: `res.json`

`res.json(objeto)` faz o `JSON.stringify` e avisa o cliente (cabeçalho `Content-Type: application/json`).

:::executar
```javascript
import express from 'express';
const app = express();

const usuarios = [
  { id: 1, nome: 'Ana', cursos: ['C', 'Python'] },
  { id: 2, nome: 'Bruno', cursos: [] },
];

app.get('/usuarios', (req, res) => {
  res.json(usuarios);
});

app.get('/contagem', (req, res) => {
  res.json({ total: usuarios.length });
});

app.listen(3000);
```
```entrada
GET /usuarios
GET /contagem
```
:::

## Recebendo JSON: `express.json()` e `req.body`

Num `POST`, os dados vêm no **corpo** da requisição. Nas requisições daqui, o corpo é o resto da linha depois do
caminho. O Express **não** lê o corpo sozinho: é preciso ligar o `express.json()`, que converte o JSON para
`req.body`.

:::executar
Tire a linha `app.use(express.json())` e rode de novo: `req.body` vira `undefined` e o handler quebra (500).
```javascript
import express from 'express';
const app = express();
app.use(express.json());   // lê o corpo JSON de toda requisição

app.post('/dobro', (req, res) => {
  const { numero } = req.body;
  res.json({ numero, dobro: numero * 2 });
});

app.listen(3000);
```
```entrada
POST /dobro {"numero": 21}
POST /dobro {"numero": 2.5}
POST /dobro {numero: 3}
```
:::

O último pedido tem JSON inválido (sem aspas em `numero`): o próprio `express.json()` responde **400 Bad
Request**, antes de chegar à rota.

:::quiz
O cliente manda `POST /notas {"valor": "8"}`. O que é `req.body.valor * 2` e o que é `req.body.valor + 1`?
- [ ] 16 e 9
- [x] 16 e "81"
- [ ] "88" e "81"
- [ ] dá erro: "8" não é número
---
O JSON trouxe o **texto** `"8"` (entre aspas). O `*` converte para número (16), mas o `+` com texto **junta**: `"81"`.
Quem recebe dados precisa conferir os tipos (isso é o tópico de **validação**).
:::

:::comparacao Python
Em Python, `json.dumps(obj)` ≈ `JSON.stringify(obj)` e `json.loads(texto)` ≈ `JSON.parse(texto)`. `None` vira
`null`, `True` vira `true` e dicionários viram objetos.
:::

:::lacuna
Complete o handler que devolve a soma dos números recebidos.
```javascript
import express from 'express';
const app = express();
app.use(express.[[json]]());

app.post('/soma', (req, res) => {
  const total = req.[[body]].numeros.reduce((s, x) => s + x, 0);
  res.[[json]]({ total });
});

app.listen(3000);
```
```entrada
POST /soma {"numeros": [1, 2, 3]}
```
```saida
POST /soma → 200 {"total":6}
```
:::
