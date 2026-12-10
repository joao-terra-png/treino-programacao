// Tipos do Express simulado (src/runners/express-simulado.ts) para a camada 2 do autocomplete: com eles,
// "res." completa status/json/send e o mouse sobre um método mostra o que ele faz.
export const TIPOS_EXPRESS = `declare module 'express' {
  interface Requisicao {
    /** "GET", "POST", "PUT", "PATCH" ou "DELETE". */
    method: string;
    /** Caminho com a query: "/tarefas?feita=true". */
    url: string;
    /** Caminho sem a query: "/tarefas". */
    path: string;
    /** Parâmetros da rota: em "/tarefas/:id", req.params.id (sempre texto). */
    params: Record<string, string>;
    /** Query string: em "/tarefas?feita=true", req.query.feita === "true" (texto). */
    query: Record<string, string>;
    /** Corpo já convertido de JSON. Só existe com app.use(express.json()). */
    body: any;
    /** Cabeçalhos, com o nome em minúsculas. */
    headers: Record<string, string | undefined>;
    /** Um cabeçalho (sem diferenciar maiúsculas): req.get("Authorization"). */
    get(nome: string): string | undefined;
  }
  interface Resposta {
    statusCode: number;
    /** A resposta já foi enviada? */
    headersSent: boolean;
    /** Muda o código de status (200 é o padrão). Encadeia: res.status(201).json(x). */
    status(codigo: number): Resposta;
    /** Envia o objeto como JSON. */
    json(corpo: unknown): Resposta;
    /** Envia texto (ou um objeto, como JSON). */
    send(corpo?: unknown): Resposta;
    /** Muda o status e envia o texto dele: res.sendStatus(204). */
    sendStatus(codigo: number): Resposta;
    /** Termina a resposta sem corpo. */
    end(corpo?: unknown): Resposta;
    /** Define um cabeçalho da resposta. */
    set(nome: string, valor: string): Resposta;
  }
  /** Passa a requisição para o próximo middleware/rota; next(erro) pula para o middleware de erro. */
  type Proximo = (erro?: unknown) => void;
  type Handler = (req: Requisicao, res: Resposta, next: Proximo) => unknown;
  type HandlerDeErro = (erro: any, req: Requisicao, res: Resposta, next: Proximo) => unknown;
  interface App {
    get(caminho: string, ...handlers: Handler[]): App;
    post(caminho: string, ...handlers: Handler[]): App;
    put(caminho: string, ...handlers: Handler[]): App;
    patch(caminho: string, ...handlers: Handler[]): App;
    delete(caminho: string, ...handlers: Handler[]): App;
    /** Middleware para todas as requisições (ou só as que começam com o caminho). */
    use(...handlers: (Handler | HandlerDeErro)[]): App;
    use(caminho: string, ...handlers: (Handler | HandlerDeErro)[]): App;
    /** Sobe o servidor. Aqui no site, ele atende as requisições da entrada e imprime as respostas. */
    listen(porta: number, aoSubir?: () => void): { close(): void };
  }
  interface Express {
    (): App;
    /** Middleware que lê o corpo JSON das requisições para req.body. */
    json(): Handler;
  }
  const express: Express;
  export default express;
  export type Request = Requisicao;
  export type Response = Resposta;
  export type NextFunction = Proximo;
}
`;
