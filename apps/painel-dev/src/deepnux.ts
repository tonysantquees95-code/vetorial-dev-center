// Quando o painel está aberto dentro do DeepNux (moldura), links e downloads são entregues a ele, que abre no navegador.
const DEEPNUX = typeof window !== "undefined" && window.parent !== window && new URLSearchParams(location.search).get("deepnux") === "1";

function pedir(url: string) {
  // só um endereço https vai para fora; o DeepNux confere de onde veio antes de abrir
  window.parent.postMessage({ tipo: "deepnux:abrir", url }, "*");
}
/** Para onde havia `window.location.href = url` (downloads e sites). */
export function irPara(url: string) {
  if (DEEPNUX) pedir(new URL(url, location.href).href);
  else window.location.href = url;
}
export function ligarDeepNux() {
  if (!DEEPNUX) return;
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
    if (!a) return;
    e.preventDefault();
    pedir(a.href);
  }, true);
  window.open = (url?: string | URL) => { if (url) pedir(new URL(url, location.href).href); return null; };
}
