Um **evento** é algo que acontece na página: um clique, uma tecla, um campo que muda, um formulário enviado. Com
`addEventListener` você diz "quando acontecer X neste elemento, rode esta função".

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Eventos</title></head>
<body>
  <button id="mais">+1</button>
  <span id="contador">0</span>
  <p><input id="nome" placeholder="Seu nome"> <span id="eco"></span></p>
  <script>
    let n = 0;
    document.querySelector('#mais').addEventListener('click', () => {
      n++;
      document.querySelector('#contador').textContent = n;
    });

    document.querySelector('#nome').addEventListener('input', (evento) => {
      // evento.target é o elemento onde o evento aconteceu
      document.querySelector('#eco').textContent = `Oi, ${evento.target.value}!`;
    });
  </script>
</body>
</html>
```
:::

| Evento | Quando |
|---|---|
| `click` | clique (ou Enter/espaço num botão) |
| `input` | a cada mudança no valor de um campo |
| `change` | o campo mudou e perdeu o foco (ou um select/checkbox mudou) |
| `submit` | o formulário foi enviado (no `<form>`, não no botão) |
| `keydown` | uma tecla foi apertada (`evento.key` diz qual: `"Enter"`, `"a"`, `"ArrowUp"`) |

:::erro-comum Chamar a função em vez de passá-la
`botao.addEventListener('click', contar())` **roda** `contar` uma vez, na hora, e passa o resultado. O certo é passar
a função: `addEventListener('click', contar)` ou `addEventListener('click', () => contar())`.
:::

## Formulários: `preventDefault`

Por padrão, enviar um formulário recarrega a página. Para tratar os dados com JavaScript, cancele esse
comportamento:

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Form</title></head>
<body>
  <form id="form">
    <label for="tarefa">Tarefa</label>
    <input id="tarefa" required>
    <button>Adicionar</button>
  </form>
  <ul id="lista"></ul>
  <script>
    const form = document.querySelector('#form');
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();                  // não recarrega a página
      const campo = document.querySelector('#tarefa');
      const li = document.createElement('li');
      li.textContent = campo.value;
      document.querySelector('#lista').append(li);
      campo.value = '';
      campo.focus();
    });
  </script>
</body>
</html>
```
:::

Escutar o `submit` do form (em vez do `click` do botão) pega também o **Enter** dentro do campo, e o `required`
continua funcionando.

## Delegação

Um único ouvinte no **pai** pega os eventos de todos os filhos, inclusive os criados depois: o evento "borbulha"
do elemento clicado até a raiz.

```javascript
lista.addEventListener('click', (e) => {
  const botao = e.target.closest('button.apagar');   // subiu de onde clicou até achar o botão?
  if (botao) botao.closest('li').remove();
});
```

:::quiz
Um botão foi criado com `createElement` **depois** de rodar `document.querySelectorAll('button').forEach(b => b.addEventListener(...))`. O botão novo responde ao clique?
- [ ] sim
- [x] não
---
O `forEach` só ligou os botões que existiam naquela hora. Para elementos criados depois, ligue o ouvinte ao criar
ou use delegação no pai.
:::
