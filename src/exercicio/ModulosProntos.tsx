import { realcar } from '../editor/realce';

/** Módulos prontos do exercício (JavaScript), que o código do aluno importa: `import { x } from './util.js'`. */
export function ModulosProntos({ modulos }: { modulos: Record<string, string> }) {
  return (
    <>
      <h2 style={{ fontSize: 17, marginTop: 20 }}>Arquivos prontos</h2>
      {Object.entries(modulos).map(([nome, codigo]) => (
        <div key={nome}>
          <span className="rotulo"><code>{nome}</code></span>
          <pre className="codigo"><code dangerouslySetInnerHTML={{ __html: realcar(codigo, 'javascript') }} /></pre>
        </div>
      ))}
    </>
  );
}
