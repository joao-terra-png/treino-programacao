Num servidor de verdade, várias coisas se repetem em **toda** requisição: registrar no log, ler o JSON, conferir
o login, medir o tempo. Em vez de copiar esse código em cada rota, o Express usa **middleware**: funções que a
requisição atravessa, em fila, até chegar à rota.

## A fila

```text
requisição → [express.json()] → [log] → [confere login] → rota → resposta
```

Um middleware é um handler com um terceiro parâmetro, `next`:

- chamar `next()` passa a requisição para o **próximo** da fila;
- responder (`res.json`, `res.status(401)…`) **encerra** a fila: as rotas depois nem rodam;
- não fazer nenhum dos dois deixa o cliente esperando para sempre.

`app.use(fn)` põe `fn` na fila para **todas** as requisições; `app.use('/admin', fn)`, só para as que começam com
`/admin`. A **ordem** das linhas é a ordem da fila.

:::executar
O `console.log` do middleware aparece na saída misturado às respostas, como o log de um servidor de verdade.
```javascript
import express from 'express';
const app = express();

app.use((req, res, next) => {
  console.log(`[log] ${req.method} ${req.url}`);
  next();   // sem isso, a requisição para aqui
});

app.get('/ola', (req, res) => res.send('olá'));

app.listen(3000);
```
```entrada
GET /ola
GET /tchau
```
:::

:::preveja
Em que ordem aparecem as linhas?
```javascript
import express from 'express';
const app = express();
app.use((req, res, next) => { console.log('A'); next(); });
app.get('/x', (req, res, next) => { console.log('B'); next(); });
app.use((req, res, next) => { console.log('C'); res.send('fim'); });
app.listen(3000);
```
```entrada
GET /x
GET /y
```
```saida
A
B
C
GET /x → 200 fim
A
C
GET /y → 200 fim
```
:::

Uma rota também pode chamar `next()`: a requisição segue para o que vem depois. Em `GET /y`, a rota `/x` não
casa e é pulada.

## Barrando requisições

:::executar
```javascript
import express from 'express';
const app = express();

let manutencao = true;

// Só para os caminhos que começam com /loja:
app.use('/loja', (req, res, next) => {
  if (manutencao) return res.status(503).json({ erro: 'Loja em manutenção' });
  next();
});

app.get('/loja/produtos', (req, res) => res.json(['caderno', 'caneta']));
app.get('/status', (req, res) => res.json({ manutencao }));

app.listen(3000);
```
```entrada
GET /loja/produtos
GET /status
```
:::

Também dá para pôr o middleware **só numa rota**, antes do handler: `app.get('/admin', exigirLogin, handler)`.
Isso aparece no próximo tópico, de autenticação.

## Middleware de erro (quatro parâmetros)

Um middleware com **quatro** parâmetros, `(erro, req, res, next)`, só roda quando alguém lançou uma exceção ou
chamou `next(erro)`. Ele centraliza a resposta de erro num lugar só, e fica **no fim** da fila.

:::executar
```javascript
import express from 'express';
const app = express();

class ErroHttp extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

app.get('/divisao', (req, res) => {
  const a = Number(req.query.a), b = Number(req.query.b);
  if (b === 0) throw new ErroHttp(400, 'divisão por zero');
  res.json({ resultado: a / b });
});

app.get('/quebrado', (req, res) => {
  const config = null;
  res.send(config.nome);   // TypeError: erro de programação
});

app.use((erro, req, res, next) => {
  const status = erro.status ?? 500;
  // Erro inesperado: registra no log do servidor e não mostra os detalhes ao cliente.
  if (status === 500) console.error(erro);
  res.status(status).json({ erro: status === 500 ? 'Erro interno' : erro.message });
});

app.listen(3000);
```
```entrada
GET /divisao?a=1&b=4
GET /divisao?a=1&b=0
GET /quebrado
```
:::

:::nota `express.json()` também é middleware
`app.use(express.json())` põe na fila uma função pronta que lê o corpo e preenche `req.body`. Por isso ela vem
**antes** das rotas: uma rota registrada antes dela recebe `req.body` vazio.
:::

:::quiz
Um middleware de log foi registrado **depois** de todas as rotas. O que acontece?
- [ ] registra todas as requisições normalmente
- [x] só registra as requisições que nenhuma rota respondeu (as que chegam ao fim da fila)
- [ ] o Express dá erro ao iniciar
---
A fila segue a ordem das linhas. Quando uma rota responde e não chama `next()`, as funções depois dela não rodam.
:::

:::quiz
Um middleware esqueceu o `next()` e não respondeu nada. O que o cliente vê?
- [ ] um 404
- [ ] um 500
- [x] nada: a requisição fica esperando até desistir
---
O Express não sabe que você esqueceu: ele espera alguém responder. Aqui no site isso aparece como "sem resposta";
num navegador, a página fica carregando.
:::
