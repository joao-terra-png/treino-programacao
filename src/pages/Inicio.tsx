import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TRILHAS } from '../trilhas';
import { trilhaDisponivel } from '../conteudo/indice';
import { indice, totalDaTrilha } from '../conteudo/indice-conteudo';
import { db, lerUltimoLugar, useConsulta } from '../dados/db';
import { revisarHoje } from '../dados/estatisticas';
import { RevisarHoje } from '../estatisticas/RevisarHoje';
import { ListaLinhas, MapaLinhas } from '../inicio/MapaLinhas';
import { resolvidosNaTrilha, useResolvidos } from '../moldura/progresso';
import { Icone, Sigla } from '../moldura/visual';

const COMECOS = [
  { trilha: 'logica', rota: '/trilha/logica/algoritmos-e-pseudocodigo', titulo: 'Lógica de Programação', texto: 'Nunca programou? Algoritmos, fluxogramas e teste de mesa em pseudocódigo.' },
  { trilha: 'python', rota: '/trilha/python/sintaxe-e-tipos', titulo: 'Python', texto: 'Já entende a lógica? Comece a programar com exercícios corrigidos na hora.' },
  { trilha: 'c', rota: '/trilha/c', titulo: 'C', texto: 'Vai cursar AED? Ponteiros e memória, vendo cada caixa e cada seta.' },
  { trilha: 'problemas', rota: '/problemas', titulo: 'Problemas gerais', texto: 'Quer só treinar? Problemas de entrada e saída na linguagem que preferir.' },
];

export function Inicio() {
  // null = não há último lugar (undefined é "carregando").
  const lido = useConsulta(async () => (await lerUltimoLugar()) ?? null, []);
  const lidas = useConsulta(() => db.submissoes.toArray(), []);
  const lidos = useResolvidos();
  const [agora] = useState(() => Date.now());
  // Desenha já com o progresso vazio; o banco costuma responder em milissegundos.
  const carregando = lidas === undefined || lidos === undefined || lido === undefined;
  const ultimo = lido ?? null, subs = lidas ?? [], resolvidos = lidos ?? new Set<string>();

  const revisar = revisarHoje(subs, agora);
  const disponiveis = TRILHAS.filter((t) => trilhaDisponivel(t.id));
  const total = disponiveis.reduce((n, t) => n + totalDaTrilha(t.id), 0);
  const feitos = disponiveis.reduce((n, t) => n + resolvidosNaTrilha(resolvidos, t.id), 0);
  const primeiraVez = !carregando && !ultimo && subs.length === 0;
  const [, raiz, trilhaUltima, topicoUltimo] = ultimo?.rota.split('/') ?? [];
  const topicos = raiz === 'trilha' && trilhaUltima ? indice.trilhas[trilhaUltima]?.topicos : undefined;
  const estacao = topicos ? topicos.findIndex((t) => t.id === topicoUltimo) : -1;

  return (
    <div className="inicio" aria-busy={carregando}>
      {!carregando && (
        <>
          <h1 className="instrucao">{primeiraVez ? 'Por onde começar' : 'Bem-vindo de volta'}</h1>
          <p className="muted">
            {primeiraVez
              ? 'Cada trilha é uma linha, e cada tópico, uma estação. Tudo roda no seu navegador, até sem internet.'
              : `${feitos} de ${total} exercícios resolvidos.${revisar.length ? ` ${revisar.length} para revisar hoje.` : ''}`}
          </p>

          {primeiraVez ? (
            <div className="comecos">
              {COMECOS.map((c) => (
                <Link key={c.trilha} to={c.rota} className="cmdlink">
                  <SetaVerde />
                  <span><b>{c.titulo}</b><small>{c.texto}</small></span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="faixa">
              <section>
                <h2 className="titulo-secao">Continuar de onde parei</h2>
                {ultimo ? (
                  <Link to={ultimo.rota} className="cmdlink destaque">
                    <SetaVerde />
                    <span>
                      <b>{ultimo.titulo}</b>
                      <small>{ultimo.contexto}</small>
                      {topicos && trilhaUltima && estacao >= 0 && (
                        <span className="onde"><Sigla trilha={trilhaUltima} />Linha {TRILHAS.find((t) => t.id === trilhaUltima)?.curto}, estação {estacao + 1} de {topicos.length}</span>
                      )}
                    </span>
                  </Link>
                ) : (
                  <p className="muted">Abra um exercício e ele aparece aqui.</p>
                )}
              </section>
              <section className="painel-revisar">
                <h2 className="titulo-secao"><Icone nome="revisar" tamanho={20} />Revisar hoje</h2>
                <RevisarHoje itens={revisar} agora={agora} limite={4} />
              </section>
            </div>
          )}
        </>
      )}

      <h2 className="titulo-secao">{primeiraVez ? 'As linhas' : 'Seu mapa'}</h2>
      <MapaLinhas resolvidos={resolvidos} ultimaRota={ultimo?.rota} />
      <ListaLinhas resolvidos={resolvidos} />

      <div className="so-celular-bloco">
        <h2 className="titulo-secao">Mais</h2>
        <Link to="/laboratorio" className="cmdlink"><Icone nome="laboratorio" tamanho={28} /><span><b>Laboratório</b><small>Rode Python, C, C++, C#, JavaScript, HTML e pseudocódigo à vontade.</small></span></Link>
      </div>
    </div>
  );
}

function SetaVerde() {
  return (
    <svg className="seta-verde" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h10V4l9 8-9 8v-5H3z" fill="#3cb72a" stroke="#1a6e12" strokeWidth="1" />
      <path d="M3.5 9.5h10V5.2l7.6 6.8" fill="none" stroke="rgb(255 255 255 / 65%)" strokeWidth="1.3" />
    </svg>
  );
}
