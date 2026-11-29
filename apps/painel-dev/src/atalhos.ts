// Atalhos da barra lateral: quem toca pede uma ação; a tela da área atende, mesmo que ainda esteja abrindo.
import { useEffect, useRef } from "react";

let pendente: { area: string; acao: string } | null = null;
const EVENTO = "pdev:atalho";

export function pedirAtalho(area: string, acao: string) {
  pendente = { area, acao };
  window.dispatchEvent(new Event(EVENTO));
}

export function useAtalho(area: string, atender: (acao: string) => void) {
  const f = useRef(atender);
  f.current = atender;
  useEffect(() => {
    const ver = () => {
      if (pendente?.area !== area) return;
      const { acao } = pendente;
      pendente = null;
      f.current(acao);
    };
    ver();
    window.addEventListener(EVENTO, ver);
    return () => window.removeEventListener(EVENTO, ver);
  }, [area]);
}

/** Espera o elemento aparecer (a tela pode ainda estar carregando), rola até ele e executa algo. */
export function irAte(achar: () => HTMLElement | null | undefined, depois?: (e: HTMLElement) => void, tentativas = 25) {
  const e = achar();
  if (e) {
    const parado = document.documentElement.classList.contains("sem-movimento") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    e.scrollIntoView({ behavior: parado ? "auto" : "smooth", block: "center" });
    depois?.(e);
  } else if (tentativas > 0) setTimeout(() => irAte(achar, depois, tentativas - 1), 200);
}
export const comTexto = (seletor: string, texto: string) => () => [...document.querySelectorAll<HTMLElement>(seletor)].find((e) => e.textContent?.includes(texto));
