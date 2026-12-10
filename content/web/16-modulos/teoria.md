Programas de verdade não cabem num arquivo só. **Módulos** dividem o código em arquivos: cada um **exporta** o que
quer oferecer e **importa** o que precisa dos outros.

```javascript
// matematica.js
export const PI = 3.14159;
export function area(r) {
  return PI * r * r;
}
export default function dobro(x) {   // a exportação "padrão" (no máximo uma por arquivo)
  return x * 2;
}
```

```javascript
// main.js
import dobro, { area, PI } from './matematica.js';
console.log(area(2), dobro(21), PI);
```

- `export` antes de uma declaração a deixa visível para quem importar; o resto fica **privado** do arquivo.
- `import { a, b } from './arquivo.js'` pega exportações **com nome** (o nome precisa ser igual);
  `import x from …` pega a **padrão** (o nome é você quem escolhe).
- `import { area as calcularArea }` renomeia; `import * as mat from …` pega tudo num objeto (`mat.area`).
- O caminho começa com `./` (relativo ao arquivo) e leva o `.js`.

Nos exercícios deste tópico, alguns módulos já vêm **prontos** (aparecem acima do editor): você só importa e usa.

## Na página

Um `<script type="module">` pode usar `import`. Scripts de módulo rodam depois que o HTML foi lido (como `defer`), e
as variáveis deles não vazam para a página toda.

```html
<script type="module">
  import { formatarPreco } from './formatar.js';
  document.querySelector('#preco').textContent = formatarPreco(19.9);
</script>
```

:::quiz
`utils.js` tem `export function somar(a, b) { … }` e mais nada. Qual import funciona?
- [ ] `import somar from './utils.js'`
- [x] `import { somar } from './utils.js'`
- [ ] `import { soma } from './utils.js'`
- [ ] `import somar from 'utils'`
---
`somar` é uma exportação com nome: precisa das chaves e do mesmo nome. Sem chaves, o import pede a exportação
padrão, que esse arquivo não tem.
:::

:::erro-comum Abrir o HTML direto do disco
`import` não funciona numa página aberta como `file:///…` (o navegador bloqueia por segurança). Para testar no seu
computador, sirva a pasta com um servidor local, como a extensão *Live Server* do VS Code ou `npx serve`.
:::

:::nota Pacotes
`import { format } from 'date-fns'` (sem `./`) importa um **pacote** instalado com `npm`. O navegador sozinho não
sabe achar pacotes: quem resolve isso é a ferramenta de build (Vite, por exemplo, que monta este site).
:::
