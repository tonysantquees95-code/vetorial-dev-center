// Ilha do Pixo: pílula no alto com a situação dos builds; ao tocar, abre a caixa de comando.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./estado";
import { responder, situacao, SUGESTOES, type Humor } from "./ilha";
import { relerPendencias, usePendencias } from "./pendencias";
import type { AlertasDev } from "./api";
import { SeloTrabalhando } from "./SeloTrabalhando";

const QUADROS = import.meta.glob("../android-widget/res/drawable-nodpi/pixo_{ok,rodando,falhou,dormindo}_*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const quadrosDe = (h: Humor) => Object.keys(QUADROS).filter((k) => k.includes(`pixo_${h}_`)).sort().map((k) => QUADROS[k]!);
const COR: Record<Humor, string> = { ok: "bg-ok", rodando: "bg-aviso ponto-vivo", falhou: "bg-erro", dormindo: "bg-suave/60" };

function Pixo({ humor, tam }: { humor: Humor; tam: number }) {
  const [i, setI] = useState(0);
  const quadros = quadrosDe(humor);
  useEffect(() => {
    setI(0);
    if (document.documentElement.classList.contains("sem-movimento") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") setI((x) => x + 1); }, 220);
    return () => clearInterval(t);
  }, [humor]);
  return <img src={quadros[i % quadros.length]} alt="" width={tam} height={tam} className="flex-none" draggable={false} />;
}

export function IlhaDoPixo({ areas, ir }: { areas: readonly { id: string; rotulo: string }[]; ir: (id: string) => void }) {
  const { api, endereco } = useApp();
  const { fontes, hoje } = usePendencias();
  const [aberta, setAberta] = useState(false);
  const [alertas, setAlertas] = useState<AlertasDev | null>(null);
  const [texto, setTexto] = useState("");
  const [conversa, setConversa] = useState<{ eu: string; pixo: string }[]>([]);
  const fim = useRef<HTMLDivElement>(null);
  const s = situacao(fontes.painel);

  const lerAlertas = () => api.alertas().then(setAlertas).catch(() => setAlertas(null));
  useEffect(() => { setAlertas(null); setConversa([]); }, [api, endereco]);
  useEffect(() => {
    if (!aberta) return;
    void lerAlertas();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAberta(false); };
    window.addEventListener("keydown", tecla);
    // o botão voltar do aparelho fecha a ilha em vez de sair da aba
    let porVoltar = false;
    const voltar = () => { porVoltar = true; setAberta(false); };
    try { history.pushState({ ilha: 1 }, ""); window.addEventListener("popstate", voltar, { once: true }); } catch { /* sem histórico */ }
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("popstate", voltar);
      if (!porVoltar && history.state?.ilha) history.back();
    };
  }, [aberta, api]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fim.current?.scrollIntoView({ block: "nearest" }); }, [conversa]);

  const mandar = (pedido: string) => {
    if (!pedido.trim()) return;
    const r = responder(pedido, { painel: fontes.painel, alertas, hoje, areas });
    setConversa((c) => [...c.slice(-5), { eu: pedido.trim(), pixo: r.texto }]);
    setTexto("");
    if (r.acao === "atualizar") { relerPendencias(); void lerAlertas(); }
    if (r.acao === "marcar-vistos") {
      void api.marcarAlertas({ todos: true })
        .then(() => { relerPendencias(); void lerAlertas(); })
        .catch(() => setConversa((c) => [...c, { eu: "", pixo: "Não consegui marcar agora. Tente de novo." }]));
    }
    if (r.ir) {
      const destino = r.ir;
      setAberta(false);
      // espera a ilha devolver o histórico antes de trocar de aba
      setTimeout(() => ir(destino), 120);
    }
  };
  const enviar = (e: FormEvent) => { e.preventDefault(); mandar(texto); };

  return (
    <>
      <button type="button" onClick={() => setAberta(!aberta)} aria-expanded={aberta} aria-haspopup="dialog" aria-label={`Pixo: ${s.titulo}. Abrir comandos`}
        className={`ilha toque flex min-h-10 w-full min-w-0 max-w-xs items-center gap-2 rounded-full py-0.5 pl-1 pr-3 text-left ${s.humor === "rodando" ? "ilha-trabalhando" : ""}`}>
        <Pixo humor={s.humor} tam={34} />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{s.titulo}</span>
        {/* rodando: o selo de "trabalhando" da suíte (o mesmo da Mayvis AI) no lugar do ponto */}
        {s.humor === "rodando"
          ? <SeloTrabalhando tamanho={16} className="text-ciano" />
          : <span className={`h-2 w-2 flex-none rounded-full ${COR[s.humor]}`} aria-hidden="true" />}
      </button>
      {/* fora do cabeçalho: o vidro dele prenderia a caixa lá dentro */}
      {aberta && createPortal(
        <div className="ilha-palco" role="dialog" aria-modal="true" aria-label="Pixo">
          <button type="button" aria-label="Fechar o Pixo" onClick={() => setAberta(false)} className="absolute inset-0 bg-black/60" />
          <div className="ilha-painel entra-ilha">
            <div className="flex items-center gap-3">
              <Pixo humor={s.humor} tam={64} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{s.titulo}</div>
                <div className="text-xs text-suave [overflow-wrap:anywhere]">{s.detalhe}</div>
              </div>
              <button type="button" onClick={() => setAberta(false)} aria-label="Fechar" className="toque flex h-10 w-10 flex-none items-center justify-center rounded-full border border-borda bg-white/8">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
            <div className="ilha-meio">
              {[...s.falhas, ...s.rodando.filter((p) => !s.falhas.includes(p))].map((p) => {
                const falhou = p.estadoBuild === "falhou";
                const url = p.builds.find((b) => b.url?.startsWith("https://github.com/"))?.url ?? p.urlRepo;
                return (
                  <div key={p.id} className="flex items-center gap-2 rounded-xl border border-borda bg-white/5 px-3 py-2">
                    <span className={`h-2 w-2 flex-none rounded-full ${falhou ? "bg-erro" : "bg-aviso"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[13px]">{p.nome} · {falhou ? "falhou" : p.compilando ? `${p.compilando.percentual}%` : "rodando"}</span>
                    {url && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-xs text-ciano">Ver</a>}
                  </div>
                );
              })}
              <div aria-live="polite" className="grid gap-2">
                {conversa.map((m, i) => (
                  <div key={i} className="grid gap-1">
                    {m.eu && <div className="max-w-[85%] justify-self-end rounded-2xl bg-ciano/20 px-3 py-1.5 text-[13px] [overflow-wrap:anywhere]">{m.eu}</div>}
                    <div className="max-w-[92%] justify-self-start whitespace-pre-line rounded-2xl bg-white/8 px-3 py-1.5 text-[13px] [overflow-wrap:anywhere]">{m.pixo}</div>
                  </div>
                ))}
              </div>
              <div ref={fim} />
            </div>
            <div className="rolagem-x flex flex-none gap-2">
              {SUGESTOES.map((x) => <button key={x} type="button" onClick={() => mandar(x)} className="toque min-h-9 flex-none rounded-full border border-borda bg-white/8 px-3 text-xs">{x}</button>)}
            </div>
            <form onSubmit={enviar} className="flex flex-none gap-2">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={200} aria-label="Comando para o Pixo" placeholder="Peça ao Pixo" enterKeyHint="send"
                className="min-h-11 min-w-0 flex-1 rounded-full border border-borda bg-black/30 px-4 text-sm" />
              <button type="submit" aria-label="Enviar comando" className="toque flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gradient-to-br from-ciano to-violeta text-[#04101c]">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
