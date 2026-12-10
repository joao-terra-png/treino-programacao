Buscar dados num servidor **demora**. Em vez de travar a página esperando, o JavaScript pede e continua; quando a
resposta chega, o resto do código roda. Esse é o código **assíncrono**.

:::nota A API simulada
Aqui não há internet de verdade: o `fetch` para endereços que começam com `/api/` responde com uma API de mentira
(com ~80 ms de demora). Rotas: `GET /api/usuarios`, `GET /api/usuarios/1`, `GET /api/tarefas` (aceita `?feita=true`),
`POST /api/tarefas`, `PUT` e `DELETE /api/tarefas/1`, `GET /api/lento` (1 s) e `GET /api/erro` (sempre 500).
:::

## `fetch` com `await`

:::executar
```javascript
const resposta = await fetch('/api/usuarios');   // espera a resposta chegar
const usuarios = await resposta.json();          // espera ler o corpo e converte o JSON
for (const u of usuarios) {
  console.log(`${u.nome} (${u.cidade})`);
}
```
:::

- `fetch(url)` devolve uma **Promise**: a promessa de uma resposta que ainda vai chegar.
- `await` espera a Promise e entrega o valor. Só pode ser usado dentro de uma função `async` (ou no topo de um
  módulo, como neste bloco).
- `resposta.json()` também é assíncrono: o corpo chega aos poucos.

:::preveja
Em que ordem aparecem as mensagens?
```javascript
console.log('1: antes');
fetch('/api/usuarios/1').then(() => console.log('3: chegou'));
console.log('2: depois');
```
```saida
1: antes
2: depois
3: chegou
```
:::

O `fetch` não para o programa: o `console.log` de depois roda antes de a resposta chegar. `.then(f)` é o jeito
antigo de dizer "quando a Promise terminar, rode `f`"; `await` faz o mesmo e se lê de cima para baixo.

## Erros

O `fetch` só falha (lança exceção) quando **não há resposta** (sem rede). Um 404 ou um 500 é uma resposta normal: é
preciso conferir `resposta.ok` (verdadeiro para os códigos 200–299).

:::executar
```javascript
async function buscar(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`o servidor respondeu ${r.status}`);
    return await r.json();
  } catch (erro) {
    console.log('Não deu:', erro.message);
    return null;
  }
}

console.log(await buscar('/api/usuarios/2'));
console.log(await buscar('/api/usuarios/99'));
console.log(await buscar('/api/erro'));
```
:::

## Enviando dados

:::executar
```javascript
const r = await fetch('/api/tarefas', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ titulo: 'Revisar fetch' }),
});
console.log(r.status, await r.json());

const todas = await (await fetch('/api/tarefas')).json();
console.log(todas.map((t) => t.titulo));
```
:::

:::erro-comum Esquecer o `await`
`const dados = fetch(url).json()` dá erro: `fetch` devolve uma Promise, que não tem `.json()`. E
`const dados = r.json()` sem `await` guarda a Promise, não os dados (aparece `Promise {<pending>}`).
:::

:::nota Na página
Numa página, mostre ao usuário o que está acontecendo: "Carregando…" enquanto espera, a mensagem de erro se
falhar, e desabilite o botão durante o envio para não mandar duas vezes.
:::
