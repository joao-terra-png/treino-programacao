// Editor com abas de arquivos (exercícios com vários arquivos: src/conteudo/arquivos.ts). Sem marca de arquivo no
// código, é só o Editor de sempre. Cada arquivo tem o seu editor, todos montados (o desfazer e o cursor de cada aba
// continuam ao trocar); só o da aba ativa aparece. Para fora, o código é sempre o pacote inteiro.
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type Ref } from 'react';
import { Editor, type EditorHandle } from './Editor';
import { juntarArquivos, separarArquivos, type Arquivo } from '../conteudo/arquivos';
import type { Diagnostic, Lang } from '../runners/types';

type Props = Omit<ComponentProps<typeof Editor>, 'ref' | 'somenteLeitura'> & { ref?: Ref<EditorHandle> };

/** Tipo do arquivo pela extensão: cor do quadradinho da aba e linguagem do realce. */
function tipoDe(nome: string, lang: Lang): { classe: string; linguagem: Lang } {
  const ext = nome.slice(nome.lastIndexOf('.') + 1);
  // .hex/.mem (memórias do $readmemh) são só números: sem realce ("digital" não tem extensão de linguagem).
  if (ext === 'hex' || ext === 'mem') return { classe: 'dados', linguagem: 'digital' };
  if (/^tb[_.]|_tb\.|testbench/.test(nome)) return { classe: 'teste', linguagem: lang };
  return { classe: ext === 'h' || ext === 'hpp' || ext === 'svh' ? 'cabecalho' : lang, linguagem: lang };
}

/** O diagnóstico é deste arquivo? Sem `arquivo`, vale o primeiro editável. */
const doArquivo = (d: Diagnostic, a: Arquivo, primeiro: string) => (d.arquivo ?? primeiro) === a.nome;

export function EditorArquivos(props: Props) {
  const pacote = useMemo(() => separarArquivos(props.valorInicial), [props.valorInicial]);
  if (!pacote) return <Editor {...props} />;
  return <Abas {...props} inicial={pacote} />;
}

function Abas({ inicial, linguagem, rotulo, aoMudar, diagnosticos, ref, ...resto }: Props & { inicial: Arquivo[] }) {
  // "versao" remonta os editores quando o pacote inteiro é trocado (código inicial, solução copiada).
  const [estado, setEstado] = useState({ arquivos: inicial, versao: 0 });
  const [ativo, setAtivo] = useState(() => Math.max(0, inicial.findIndex((a) => !a.pronto)));
  const textos = useRef(inicial.map((a) => a.texto));
  const editores = useRef<(EditorHandle | null)[]>([]);
  const { arquivos } = estado;
  const primeiro = (arquivos.find((a) => !a.pronto) ?? arquivos[0]!).nome;
  // Um array por arquivo, estável entre renderizações: o Editor reaplica os diagnósticos quando o array muda.
  const porArquivo = useMemo(
    () => arquivos.map((a) => (diagnosticos ?? []).filter((d) => doArquivo(d, a, primeiro))),
    [diagnosticos, arquivos, primeiro],
  );
  const pacoteAtual = () => juntarArquivos(arquivos.map((a, i) => ({ ...a, texto: textos.current[i] ?? a.texto })));

  // Erro novo num arquivo que não está aberto: abre a aba dele.
  useEffect(() => {
    const erros = (diagnosticos ?? []).filter((d) => d.severity === 'error');
    if (!erros.length || erros.some((d) => doArquivo(d, arquivos[ativo]!, primeiro))) return;
    const i = arquivos.findIndex((a) => doArquivo(erros[0]!, a, primeiro));
    if (i >= 0) setAtivo(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosticos]);

  useImperativeHandle(ref, () => ({
    definir(codigo) {
      const novos = separarArquivos(codigo) ?? [{ nome: arquivos[0]!.nome, texto: codigo }];
      textos.current = novos.map((a) => a.texto);
      setEstado((e) => ({ arquivos: novos, versao: e.versao + 1 }));
      setAtivo((i) => Math.min(i, novos.length - 1));
      aoMudar?.(juntarArquivos(novos));
    },
    codigo: pacoteAtual,
    focar: () => editores.current[ativo]?.focar(),
  }));

  // Setas trocam de aba (padrão de abas do WAI-ARIA).
  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!passo) return;
    const i = (ativo + passo + arquivos.length) % arquivos.length;
    setAtivo(i);
    (e.currentTarget.children[i] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="editor-arquivos">
      <div className="arquivos" role="tablist" aria-label="Arquivos" onKeyDown={teclas}>
        {arquivos.map((a, i) => {
          const erros = porArquivo[i]!.filter((d) => d.severity === 'error').length;
          return (
            <button key={a.nome} type="button" role="tab" id={`aba-${a.nome}`} aria-selected={i === ativo} tabIndex={i === ativo ? 0 : -1}
              onClick={() => setAtivo(i)} title={a.pronto ? `${a.nome}: arquivo pronto (só leitura)` : a.nome}>
              <span className={`tipo-arquivo ${tipoDe(a.nome, linguagem).classe}`} aria-hidden />
              {a.nome}
              {a.pronto && <span className="marca-arquivo">pronto</span>}
              {erros > 0 && <span className="erro-arquivo" role="img" aria-label={`${erros} erro(s)`} />}
            </button>
          );
        })}
      </div>
      {arquivos.map((a, i) => (
        <div key={`${estado.versao}-${a.nome}`} role="tabpanel" aria-labelledby={`aba-${a.nome}`} hidden={i !== ativo}>
          <Editor {...resto} ref={(h) => { editores.current[i] = h; }} valorInicial={a.texto} linguagem={tipoDe(a.nome, linguagem).linguagem}
            rotulo={`${rotulo}: ${a.nome}`} somenteLeitura={!!a.pronto}
            diagnosticos={porArquivo[i]}
            aoMudar={(t) => { textos.current[i] = t; aoMudar?.(pacoteAtual()); }} />
        </div>
      ))}
    </div>
  );
}
