Até aqui o código rodou no **navegador** (o *front-end*). Agora vamos para o outro lado: o **servidor** (o
*back-end*), o programa que recebe os pedidos e devolve as respostas. Quando o `fetch('/api/tarefas')` da trilha
Web pedia as tarefas, era um servidor que respondia.

## Cliente, servidor e HTTP

- O **cliente** (navegador, app, outro programa) manda uma **requisição**.
- O **servidor** lê a requisição, faz o trabalho (consultar um banco, calcular algo) e devolve uma **resposta**.
- **HTTP** é o "idioma" combinado entre os dois: o formato da requisição e da resposta.

Uma requisição HTTP é só texto. Esta pede a lista de tarefas:

```text
GET /tarefas?feita=true HTTP/1.1
Host: exemplo.com
Accept: application/json
```

- **Método** (`GET`): o que o cliente quer fazer.
- **Caminho** (`/tarefas`) e **query string** (`?feita=true`): em que recurso, com que filtros.
- **Cabeçalhos** (`Host`, `Accept`…): informações extras, uma por linha (`Nome: valor`).
- **Corpo** (opcional): os dados enviados, depois de uma linha em branco (num `POST`, por exemplo).

A resposta tem o mesmo jeito: um **código de status** (`200 OK`, `404 Not Found`…), cabeçalhos e o corpo.

```text
HTTP/1.1 200 OK
Content-Type: application/json

[{"id":1,"titulo":"Estudar HTTP","feita":true}]
```

## Os métodos

| Método   | Para quê                         | Exemplo                 |
|----------|----------------------------------|-------------------------|
| `GET`    | ler (não muda nada no servidor)  | `GET /tarefas`          |
| `POST`   | criar                            | `POST /tarefas`         |
| `PUT`    | substituir/atualizar             | `PUT /tarefas/3`        |
| `PATCH`  | atualizar só uma parte           | `PATCH /tarefas/3`      |
| `DELETE` | apagar                           | `DELETE /tarefas/3`     |

O método é uma **promessa** do cliente: um `GET` nunca deveria apagar nada (navegadores e buscadores repetem
`GET`s sem perguntar).

## O primeiro servidor com Express

**Express** é a biblioteca de servidor mais usada no Node.js. Você cria um `app`, diz o que fazer em cada
**rota** (método + caminho) e manda o app "ouvir" uma porta:

:::executar
Aqui no site o `app.listen` não abre uma porta de verdade: ele atende as **requisições da caixa de baixo** (uma por
linha) e imprime cada resposta como `MÉTODO caminho → status corpo`. Mude as requisições e rode de novo.
```javascript
import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send('Olá do servidor!');
});

app.get('/sobre', (req, res) => {
  res.send('Um servidor feito na Linha de Código.');
});

app.listen(3000);
```
```entrada
GET /
GET /sobre
GET /contato
```
:::

- `app.get(caminho, handler)`: quando chegar um `GET` nesse caminho, o Express chama o **handler** (a função).
- O handler recebe `req` (a requisição) e `res` (a resposta que você vai montar).
- `res.send(texto)` envia a resposta (com status `200` se você não disser outro).
- Nenhuma rota para `/contato`? O próprio Express responde `404 Cannot GET /contato`.

:::nota O mesmo código no seu PC
Este código é o de um servidor de verdade. No guia **Rode no seu PC: Node e Express** (no fim da trilha) você
instala o Node, roda `node servidor.js` e abre `http://localhost:3000` no navegador.
:::

## Lendo a requisição: `req`

:::executar
```javascript
import express from 'express';
const app = express();

app.get('/ola', (req, res) => {
  const nome = req.query.nome ?? 'visitante';   // ?nome=Ana
  res.send(`Olá, ${nome}!`);
});

app.get('/info', (req, res) => {
  res.send(`Você fez um ${req.method} em ${req.path}, aceitando ${req.get('Accept')}`);
});

app.listen(3000);
```
```entrada
GET /ola?nome=Ana
GET /ola
GET /info
  Accept: text/html
```
:::

| Em `req`            | O que é                                             |
|---------------------|-----------------------------------------------------|
| `req.method`        | `"GET"`, `"POST"`…                                  |
| `req.path`          | o caminho sem a query (`"/ola"`)                    |
| `req.query`         | a query string como objeto (`{ nome: "Ana" }`)      |
| `req.get('Nome')`   | um cabeçalho (nas requisições daqui, linhas recuadas embaixo da requisição) |

:::erro-comum Tudo na query é texto
`GET /dobro?n=21` dá `req.query.n === "21"` (uma string). `req.query.n * 2` até funciona (o `*` converte), mas
`req.query.n + 1` dá `"211"`. Converta com `Number(req.query.n)`.
:::

:::preveja
O que o servidor responde?
```javascript
import express from 'express';
const app = express();
app.get('/dobro', (req, res) => {
  const n = Number(req.query.n);
  res.send(`${n} × 2 = ${n * 2}`);
});
app.listen(3000);
```
```entrada
GET /dobro?n=21
GET /dobro/21
```
```saida
GET /dobro?n=21 → 200 21 × 2 = 42
GET /dobro/21 → 404 Cannot GET /dobro/21
```
:::

O segundo pedido usa outro **caminho** (`/dobro/21`), e não existe rota para ele. Caminhos com partes que
mudam (`/tarefas/3`) aparecem no tópico de REST.

:::quiz
Qual método HTTP o navegador usa quando você digita um endereço e aperta Enter?
- [x] GET
- [ ] POST
- [ ] PUT
- [ ] o método que o servidor escolher
---
Digitar um endereço (ou clicar num link) é sempre um `GET`: só pedir para ler. `POST` aparece quando um
formulário é enviado ou quando o JavaScript pede com `fetch(url, { method: 'POST' })`.
:::

:::quiz
O servidor tem `app.get('/produtos', ...)` e chega `POST /produtos`. O que acontece?
- [ ] o handler do GET roda mesmo assim
- [x] o Express responde 404, porque não há rota para POST /produtos
- [ ] o servidor trava
---
A rota é método **e** caminho. `GET /produtos` e `POST /produtos` são rotas diferentes.
:::
