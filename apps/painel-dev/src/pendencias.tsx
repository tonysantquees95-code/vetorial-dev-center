import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "./estado";
import { itensDeHoje, pendencias, type Fontes } from "./resumo";

export const EVENTO_DE_RELEITURA = "pdev:pendencias";
const EVENTO = EVENTO_DE_RELEITURA;
/** Chame depois de resolver algo, para os contadores se acertarem na hora. */
export const relerPendencias = () => window.dispatchEvent(new Event(EVENTO));

const VAZIO: Fontes = { painel: null, feedback: null, assinaturas: null, usuarios: null };
const Contexto = createContext<Fontes>(VAZIO);

export function ProvedorDePendencias({ children }: { children: ReactNode }) {
  const { api, endereco } = useApp();
  const [fontes, setFontes] = useState<Fontes>(VAZIO);
  const rodada = useRef(0);
  useEffect(() => {
    const minha = ++rodada.current;
    setFontes(VAZIO);
    // cada fonte é independente: uma que falha vira "sem leitura" sem apagar as outras
    const ler = <K extends keyof Fontes>(k: K, buscar: () => Promise<NonNullable<Fontes[K]>>) =>
      buscar().then((d) => { if (rodada.current === minha) setFontes((f) => ({ ...f, [k]: d })); })
        .catch(() => { if (rodada.current === minha) setFontes((f) => ({ ...f, [k]: null })); });
    const leves = () => { void ler("feedback", () => api.feedback()); void ler("assinaturas", () => api.assinaturas()); };
    // builds e usuários custam mais ao servidor (consultas ao GitHub): leitura mais espaçada
    const pesadas = () => { void ler("painel", () => api.painel()); void ler("usuarios", () => api.usuarios()); };
    const visivel = () => document.visibilityState === "visible";
    leves(); pesadas();
    const a = setInterval(() => { if (visivel()) leves(); }, 60_000);
    const b = setInterval(() => { if (visivel()) pesadas(); }, 300_000);
    const agora = () => { leves(); pesadas(); };
    window.addEventListener(EVENTO, agora);
    return () => { clearInterval(a); clearInterval(b); window.removeEventListener(EVENTO, agora); };
  }, [api, endereco]);
  return <Contexto.Provider value={fontes}>{children}</Contexto.Provider>;
}

export function usePendencias() {
  const f = useContext(Contexto);
  return { fontes: f, lista: pendencias(f), hoje: itensDeHoje(f) };
}

/** Cartões "Precisa de atenção": cada um abre a área correspondente. */
export function PrecisaDeAtencao({ ir }: { ir: (area: string) => void }) {
  const { lista } = usePendencias();
  return (
    <section aria-label="Precisa de atenção" className="mb-4">
      <h2 className="mb-2 text-[11px] uppercase tracking-[0.12em] text-suave">Precisa de atenção</h2>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {lista.map((p) => (
          <button key={p.area} type="button" onClick={() => ir(p.area)} className="vidro toque min-w-0 rounded-2xl p-3.5 text-left">
            <span className={`num block text-2xl font-semibold leading-tight ${p.grave ? "text-erro" : p.n ? "text-aviso" : p.n === 0 ? "text-ok" : "text-suave"}`}>{p.n ?? "—"}</span>
            <span className="block text-[13px] leading-snug">{p.rotulo}</span>
            <span className="mt-0.5 block text-[11.5px] leading-snug text-suave [overflow-wrap:anywhere]">{p.nota} ›</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ListaDeHoje({ ir }: { ir: (area: string) => void }) {
  const { hoje, lista } = usePendencias();
  const lendo = lista.some((p) => p.n === null);
  return (
    <aside aria-label="Hoje" className="vidro min-w-0 rounded-2xl p-4 2xl:w-72 2xl:flex-none">
      <h2 className="text-[15px] font-semibold">Hoje</h2>
      {!hoje.length && <p className="mt-2 text-xs text-suave">{lendo ? "Ainda há leituras sem resposta." : "Nada pendente agora."}</p>}
      <ul className="mt-2 grid gap-2 sm:grid-cols-2 2xl:grid-cols-1">
        {hoje.map((i, n) => (
          <li key={n}><button type="button" onClick={() => ir(i.area)} className="toque block h-full w-full rounded-xl border-l-[3px] border-ciano bg-white/5 px-3 py-2 text-left"><span className="block text-[13px] font-semibold">{i.titulo}</span><span className="block text-xs text-suave [overflow-wrap:anywhere]">{i.detalhe}</span></button></li>
        ))}
      </ul>
    </aside>
  );
}
