// JSPI (WebAssembly JavaScript Promise Integration): no Chrome/Edge e no Node; ainda não nos tipos do TypeScript.
declare namespace WebAssembly {
  class Suspending {
    constructor(f: (...args: never[]) => unknown);
  }
  function promising<F extends (...args: never[]) => unknown>(f: F): (...args: Parameters<F>) => Promise<ReturnType<F>>;
}
