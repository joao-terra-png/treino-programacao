import { useState } from 'react';
import { arquivosDasNotas, arquivosDasSolucoes, montarBackup, type Backup } from '../dados/backup';
import { lerBackup } from '../dados/ler-backup';
import { criarZip } from '../dados/zip';
import { chaveDia } from '../dados/estatisticas';
import { db, importarBackup, lerTabelas, useConsulta } from '../dados/db';
import type { Submissao } from '../dados/progresso';
import { dataHora, plural } from './formato';

function baixar(nome: string, conteudo: BlobPart, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Mensagem = { tipo: 'ok' | 'erro'; texto: string } | null;

/** Backup em JSON (exportar/importar, para trocar entre PC e celular) e soluções aceitas e notas em .zip. */
export function Dados({ submissoes }: { submissoes: Submissao[] }) {
  const [lido, setLido] = useState<{ nome: string; backup: Backup } | null>(null);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [ocupado, setOcupado] = useState(false);
  const aceitas = arquivosDasSolucoes(submissoes);
  const notas = arquivosDasNotas(useConsulta(() => db.notas.toArray(), []) ?? []);
  const hoje = chaveDia(Date.now());

  const exportar = async () => {
    const backup = montarBackup(await lerTabelas());
    baixar(`treino-programacao-${hoje}.json`, JSON.stringify(backup), 'application/json');
    setMensagem({ tipo: 'ok', texto: `Backup exportado: ${plural(backup.dados.submissoes.length, 'envio')} e ${plural(backup.dados.progresso.length, 'exercício')}.` });
  };

  const escolher = async (arquivo: File | undefined) => {
    setMensagem(null);
    setLido(null);
    if (!arquivo) return;
    try {
      setLido({ nome: arquivo.name, backup: lerBackup(await arquivo.text()) });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e instanceof Error ? e.message : String(e) });
    }
  };

  const importar = async (modo: 'mesclar' | 'substituir') => {
    if (!lido) return;
    if (modo === 'substituir' && !confirm('Apagar todos os dados deste aparelho e ficar só com os do backup? Não dá para desfazer.')) return;
    setOcupado(true);
    try {
      const r = await importarBackup(lido.backup, modo);
      setMensagem({ tipo: 'ok', texto: modo === 'mesclar' ? `Dados mesclados: ${plural(r.submissoesNovas, 'envio novo', 'envios novos')}.` : 'Dados substituídos pelos do backup.' });
      setLido(null);
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: `Não foi possível importar: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="grade-dados">
      <div>
        <h3>Backup</h3>
        <p className="muted">Tudo fica só neste navegador. Exporte para guardar ou para levar ao celular (ou ao PC) e importe lá.</p>
        <div className="linha">
          <button className="botao" onClick={() => void exportar()}>Exportar dados (JSON)</button>
          <label className="botao">
            Importar backup…
            <input type="file" accept=".json,application/json" hidden onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {lido && (
          <div className="retorno revelado" style={{ marginTop: 10 }}>
            <p style={{ marginTop: 0 }}>
              <strong>{lido.nome}</strong>: {plural(lido.backup.dados.submissoes.length, 'envio')}, {plural(lido.backup.dados.progresso.length, 'exercício')},
              exportado em {dataHora(Date.parse(lido.backup.exportadoEm))}.
            </p>
            <div className="linha">
              <button className="botao primario" disabled={ocupado} onClick={() => void importar('mesclar')}>Mesclar com os dados daqui</button>
              <button className="botao" disabled={ocupado} onClick={() => void importar('substituir')}>Substituir tudo</button>
              <button className="botao pequeno" disabled={ocupado} onClick={() => setLido(null)}>Cancelar</button>
            </div>
            <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
              Mesclar junta os envios dos dois aparelhos sem repetir os que já estão aqui.
            </p>
          </div>
        )}
      </div>
      <div>
        <h3>Soluções aceitas e notas</h3>
        <p className="muted">
          Um .zip com a última solução aceita de cada exercício, em pastas por trilha e tópico
          ({plural(aceitas.length, 'arquivo')}), e as suas notas da teoria em Markdown ({plural(notas.length, 'nota')}).
        </p>
        <button className="botao" disabled={!aceitas.length && !notas.length}
          onClick={() => baixar(`solucoes-treino-${hoje}.zip`, criarZip([...aceitas, ...notas]) as BlobPart, 'application/zip')}>
          Baixar soluções (.zip)
        </button>
      </div>
      {mensagem && <p className={mensagem.tipo === 'ok' ? 'ok' : 'erro'} role="status" style={{ gridColumn: '1 / -1', margin: 0 }}>{mensagem.texto}</p>}
    </div>
  );
}
