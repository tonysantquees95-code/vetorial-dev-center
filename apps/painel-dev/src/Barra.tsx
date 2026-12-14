import { useEffect, useRef, useState, type ReactNode } from "react";
import { SeletorDeAmbiente } from "./telas/Ambiente";
import { usePendencias } from "./pendencias";
import { Icone } from "./ui";
import { LogoVivo } from "./logo";
import "./barra.css";

export interface Area { id: string; rotulo: string; icone: string }
export interface Atalho { rotulo: string; icone: string; fazer: () => void }

const GRUPOS: [string, string[]][] = [
  ["Desenvolvimento", ["projetos", "links", "ferramentas"]],
  ["Negócio", ["bi", "instagram", "visitas", "cadastros", "assinaturas", "usuarios", "feedback"]],
  ["Sistema", ["trafego", "cofre", "ajustes"]]
];
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** A mesma barra serve de coluna fixa (tablet e computador) e de gaveta (celular). */
export function BarraLateral({ areas, aba, ir, atalhos, email, recolhida, aoRecolher, aoFechar, className = "", children }: {
  areas: readonly Area[]; aba: string; ir: (id: string) => void; atalhos: Atalho[]; email: string; recolhida: boolean;
  aoRecolher?: () => void; aoFechar?: () => void; className?: string; children?: ReactNode;
}) {
  const { lista } = usePendencias();
  const [busca, setBusca] = useState("");
  const rolagem = useRef<HTMLElement>(null);
  // o item escolhido sempre aparece, mesmo em telas baixas
  useEffect(() => {
    const l = rolagem.current;
    const x = l?.querySelector<HTMLElement>("[aria-current]");
    if (!l || !x) return;
    const a = x.getBoundingClientRect(), b = l.getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) l.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }, [aba, recolhida]);
  const atual = areas.find((a) => a.id === aba);
  const grupos = GRUPOS.map(([titulo, ids]) => [titulo, ids.flatMap((id) => areas.filter((a) => a.id === id && semAcento(a.rotulo).includes(semAcento(busca.trim()))))] as const).filter(([, v]) => v.length);
  return (
    <div className={`barra ${recolhida ? "recolhida" : ""} ${atalhos.length ? "" : "sem-atalhos"} ${className}`}>
      <div className="barra-menu">
        <div className="barra-topo flex items-center gap-2 px-2.5 pb-1.5 pt-3">
          <LogoVivo tam={42} />
          <div className="marca min-w-0 flex-1 leading-tight"><div className="text-sm font-semibold">Painel Dev</div><div className="text-[11px] text-suave">Vetorial Tech</div></div>
          {aoRecolher && <button type="button" onClick={aoRecolher} aria-label={recolhida ? "Expandir a barra" : "Recolher a barra"} aria-expanded={!recolhida} className="toque flex h-9 w-9 flex-none items-center justify-center rounded-full border border-borda bg-white/5">{recolhida ? "›" : "‹"}</button>}
          {aoFechar && <button type="button" onClick={aoFechar} aria-label="Fechar" className="toque flex h-10 w-10 flex-none items-center justify-center rounded-full border border-borda bg-white/5">✕</button>}
        </div>
        {!recolhida && <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ir para…" aria-label="Procurar uma área" className="mx-2.5 mb-1 mt-1 min-h-9 flex-none rounded-full border border-borda bg-white/5 px-3 text-sm" />}
        <nav ref={rolagem} aria-label="Menu" className="barra-lista">
          {!grupos.length && <div className="barra-titulo">Nenhuma área</div>}
          {grupos.map(([titulo, itens]) => (
            <div key={titulo}>
              <div className="barra-titulo">{titulo}</div>
              {itens.map((a) => {
                const p = lista.find((x) => x.area === a.id);
                return (
                  <button key={a.id} type="button" className="barra-item" title={a.rotulo} aria-label={p?.n ? `${a.rotulo}: ${p.n} ${p.rotulo.toLowerCase()}` : a.rotulo} aria-current={aba === a.id ? "page" : undefined} onClick={() => { setBusca(""); ir(a.id); }}>
                    <Icone nome={a.icone} tam={19} /><span className="nome">{a.rotulo}</span>{!!p?.n && <span className={`conta ${p.grave ? "grave" : ""}`}>{p.n > 99 ? "99+" : p.n}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="barra-pe space-y-1.5 border-t border-borda p-2">{children ?? <><SeletorDeAmbiente compacto /><div className="truncate text-[11px] text-suave">{email}</div></>}</div>
      </div>
      <div className="barra-trilho" role="group" aria-label="Atalhos desta área">
        {atalhos.map((a) => <button key={`${aba}-${a.rotulo}`} type="button" className="atalho" onClick={a.fazer}><i><Icone nome={a.icone} /></i>{a.rotulo}</button>)}
        <span className="vertical" aria-hidden="true">{atual?.rotulo}</span>
      </div>
    </div>
  );
}
