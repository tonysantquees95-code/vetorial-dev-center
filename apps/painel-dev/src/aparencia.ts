// Preferências de aparência deste aparelho: imagem de fundo, vidro, movimento e barra recolhida.
import { useEffect, useState } from "react";
import entardecer from "./fundos/entardecer.jpg";
import aurora from "./fundos/aurora.jpg";
import cidade from "./fundos/cidade.jpg";

export const FUNDOS = [
  { id: "marca", rotulo: "Logo do app", imagem: `${import.meta.env.BASE_URL}icons/logo-v-dev.png` },
  { id: "entardecer", rotulo: "Entardecer", imagem: entardecer },
  { id: "aurora", rotulo: "Aurora", imagem: aurora },
  { id: "cidade", rotulo: "Cidade", imagem: cidade },
  { id: "foto", rotulo: "Minha foto", imagem: "" },
  { id: "liso", rotulo: "Preto liso", imagem: "" }
] as const;
export type Fundo = (typeof FUNDOS)[number]["id"];

export interface Aparencia { fundo: Fundo; vidro: boolean; movimento: boolean; recolhida: boolean | null }
const CHAVE = "vdev.aparencia";
const CHAVE_DA_FOTO = "vdev.fundo-foto";
const EVENTO = "pdev:aparencia";
const PADRAO: Aparencia = { fundo: "marca", vidro: true, movimento: true, recolhida: null };

export function minhaFoto(): string {
  try {
    const f = localStorage.getItem(CHAVE_DA_FOTO) ?? "";
    return f.startsWith("data:image/jpeg;base64,") ? f : "";
  } catch {
    return "";
  }
}
function ler(): Aparencia {
  try {
    const a = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
    return { fundo: FUNDOS.some((f) => f.id === a.fundo) ? a.fundo : PADRAO.fundo, vidro: a.vidro !== false, movimento: a.movimento !== false, recolhida: typeof a.recolhida === "boolean" ? a.recolhida : null };
  } catch {
    return { ...PADRAO };
  }
}
let atual: Aparencia | null = null;
function aplicar(a: Aparencia) {
  const raiz = document.documentElement;
  const imagem = a.fundo === "foto" ? minhaFoto() || entardecer : FUNDOS.find((f) => f.id === a.fundo)?.imagem ?? "";
  raiz.classList.toggle("com-fundo", !!imagem);
  raiz.classList.toggle("com-marca", a.fundo === "marca");
  raiz.classList.toggle("com-foto", a.fundo === "foto" && !!minhaFoto());
  raiz.style.setProperty("--imagem-de-fundo", imagem ? `url("${imagem}")` : "none");
  raiz.classList.toggle("sem-vidro", !a.vidro);
  raiz.classList.toggle("sem-movimento", !a.movimento);
}

// vale desde a abertura, inclusive na tela de entrada
if (typeof document !== "undefined") aplicar((atual = ler()));

/** Reduz a foto escolhida e guarda só neste aparelho (nada é enviado ao servidor). */
export async function guardarFoto(arquivo: File): Promise<boolean> {
  try {
    const img = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(img.width * escala);
    tela.height = Math.round(img.height * escala);
    tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
    localStorage.setItem(CHAVE_DA_FOTO, tela.toDataURL("image/jpeg", 0.8));
    return true;
  } catch {
    return false; // não é imagem, ou não coube no armazenamento
  }
}

export function useAparencia() {
  const [a, setA] = useState<Aparencia>(() => (atual ??= ler()));
  useEffect(() => {
    aplicar(atual ?? a);
    const f = () => setA(atual ?? ler());
    window.addEventListener(EVENTO, f);
    return () => window.removeEventListener(EVENTO, f);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mudar = (m: Partial<Aparencia>) => {
    atual = { ...(atual ?? ler()), ...m };
    try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem armazenamento: vale só agora */ }
    aplicar(atual);
    window.dispatchEvent(new Event(EVENTO));
  };
  return { ...a, mudar };
}
