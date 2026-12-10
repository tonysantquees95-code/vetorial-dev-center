import { useCallback, useEffect, useRef, useState } from "react";
import { ErroApi } from "../api";
import { Compartilhar, lerArquivo, temAlgo, type Compartilhado } from "../compartilhar";
import { dadosDoTexto, enviarItem, ErroDeEnvio, MAX_ARQUIVO, textoDoCompartilhado, type ItemDaCaixa } from "../entrada";
import { useApp } from "../estado";
import { bytes, haQuanto } from "../logica";
import { Aviso, Botao, Cartao, Icone, Vazio } from "../ui";

const campo = "w-full rounded-xl border border-borda bg-white/5 px-3 py-2.5 text-sm outline-none focus:border-ciano";
const mensagemDe = (e: unknown) => (e instanceof ErroApi || e instanceof ErroDeEnvio ? e.message : "Não consegui enviar agora.");
const ROTULO = { texto: "Texto", link: "Link", arquivo: "Arquivo" } as const;

/** Aba "Enviar ao DeepNux": texto, links e arquivos vão para a Caixa de entrada, que o DeepNux abre no computador. */
export function EnviarDeepNux() {
  const { api, endereco } = useApp();
  const [texto, setTexto] = useState("");
  const [itens, setItens] = useState<ItemDaCaixa[]>([]);
  const [usado, setUsado] = useState({ usado: 0, cota: 0 });
  const [msg, setMsg] = useState<{ tom: "ok" | "erro"; t: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const arquivos = useRef<HTMLInputElement>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await api.entradaLista();
      setItens(r.itens);
      setUsado({ usado: r.usado, cota: r.cota });
    } catch (e) { setMsg({ tom: "erro", t: mensagemDe(e) }); }
  }, [api]);
  useEffect(() => { void carregar(); }, [carregar, endereco]);
  useEffect(() => {
    const f = () => void carregar();
    window.addEventListener("entrada-mudou", f);
    return () => window.removeEventListener("entrada-mudou", f);
  }, [carregar]);

  async function enviarTexto() {
    const t = texto.trim();
    if (!t) return;
    setOcupado(true); setMsg(null);
    try {
      const d = dadosDoTexto(t);
      await enviarItem(api, d.nome, d.tipo, d.bytes);
      setTexto("");
      setMsg({ tom: "ok", t: "Enviado. Já está na Caixa de entrada do DeepNux." });
    } catch (e) { setMsg({ tom: "erro", t: mensagemDe(e) }); }
    setOcupado(false);
  }

  async function enviarArquivos(lista: File[]) {
    if (!lista.length) return;
    setOcupado(true); setMsg(null);
    let certos = 0; const erros: string[] = [];
    for (const f of lista) {
      try {
        if (f.size > MAX_ARQUIVO) throw new ErroDeEnvio(`${f.name}: passa de 25 MB.`);
        await enviarItem(api, f.name, "arquivo", new Uint8Array(await f.arrayBuffer()));
        certos++;
      } catch (e) { erros.push(mensagemDe(e)); }
    }
    if (arquivos.current) arquivos.current.value = "";
    setMsg(erros.length ? { tom: "erro", t: `${certos ? `${certos} enviado(s). ` : ""}${erros.join(" ")}` } : { tom: "ok", t: `${certos} arquivo(s) enviado(s) ao DeepNux.` });
    setOcupado(false);
  }

  async function apagar(i: ItemDaCaixa) {
    try { await api.entradaApagar(i.id); setItens((l) => l.filter((x) => x.id !== i.id)); }
    catch (e) { setMsg({ tom: "erro", t: mensagemDe(e) }); }
  }

  return (
    <div className="space-y-4">
      <Cartao titulo="Enviar ao DeepNux" descricao="Mande textos, links e arquivos para o computador. Eles chegam na Caixa de entrada do DeepNux e ficam guardados por 7 dias.">
        <label htmlFor="texto-deepnux" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-suave">Texto ou link</label>
        <textarea id="texto-deepnux" rows={5} maxLength={20000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Cole aqui o que você quer levar para o DeepNux" className={`${campo} resize-y`} />
        <div className="mt-2 flex flex-wrap gap-2">
          <Botao variante="primario" disabled={ocupado || !texto.trim()} onClick={() => void enviarTexto()}><Icone nome="enviar" tam={16} />Enviar texto</Botao>
          <input ref={arquivos} id="arquivos-deepnux" type="file" multiple hidden onChange={(e) => void enviarArquivos(Array.from(e.target.files ?? []))} />
          <Botao disabled={ocupado} onClick={() => arquivos.current?.click()}><Icone nome="mais" tam={16} />Enviar arquivos</Botao>
        </div>
        <p className="mt-2 text-xs text-suave">Fotos, vídeos e documentos, até 25 MB cada.</p>
        {msg && <div className="mt-3"><Aviso tom={msg.tom}>{msg.t}</Aviso></div>}
      </Cartao>

      <Cartao titulo="Na Caixa de entrada" descricao={usado.cota ? `${bytes(usado.usado)} de ${bytes(usado.cota)} usados` : undefined}>
        {itens.length === 0 ? <Vazio>Nada esperando por você no DeepNux.</Vazio> : (
          <ul className="space-y-2">
            {itens.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-white/3 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm">{i.nome}</div>
                  <div className="num text-xs text-suave">{ROTULO[i.tipo] ?? "Arquivo"} · {bytes(i.bytes)} · {haQuanto(i.criado)}</div>
                </div>
                <Botao aria-label={`Apagar ${i.nome} da Caixa de entrada`} onClick={() => void apagar(i)}><Icone nome="lixeira" tam={16} /></Botao>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}

/** Mensagem rápida do "Compartilhar" do Android: recebe o que veio do aparelho, manda e avisa. Fica sempre montado no painel. */
export function AvisoDeEnvio() {
  const { api } = useApp();
  const [msg, setMsg] = useState<{ tom: "ok" | "erro"; t: string } | null>(null);
  const trabalhando = useRef(false);

  const verificar = useCallback(async () => {
    if (trabalhando.current) return;
    let c: Partial<Compartilhado>;
    try { c = await Compartilhar.pegar(); } catch { return; } // fora do app Android o plugin não existe
    if (!temAlgo(c)) return;
    trabalhando.current = true;
    try {
      location.hash = "#/enviar";
      setMsg({ tom: "ok", t: "Enviando ao DeepNux…" });
      let certos = 0; const erros: string[] = [];
      const t = textoDoCompartilhado(c.assunto ?? "", c.texto ?? "");
      if (t) {
        try { const d = dadosDoTexto(t); await enviarItem(api, d.nome, d.tipo, d.bytes); certos++; } catch (e) { erros.push(mensagemDe(e)); }
      }
      for (const a of c.arquivos ?? []) {
        try {
          if (a.tamanho > MAX_ARQUIVO) throw new ErroDeEnvio(`${a.nome}: passa de 25 MB.`);
          await enviarItem(api, a.nome, "arquivo", await lerArquivo(a));
          certos++;
        } catch (e) { erros.push(mensagemDe(e)); }
      }
      await Compartilhar.limpar().catch(() => undefined);
      setMsg(erros.length ? { tom: "erro", t: `${certos ? `${certos} enviado(s). ` : ""}${erros.join(" ")}` } : { tom: "ok", t: `Enviado ao DeepNux (${certos}).` });
      setTimeout(() => setMsg(null), erros.length ? 9000 : 4000);
    } finally { trabalhando.current = false; }
  }, [api]);

  useEffect(() => {
    void verificar();
    const ao = () => { if (document.visibilityState === "visible") void verificar(); };
    document.addEventListener("visibilitychange", ao);
    window.addEventListener("focus", ao);
    return () => { document.removeEventListener("visibilitychange", ao); window.removeEventListener("focus", ao); };
  }, [verificar]);

  if (!msg) return null;
  return <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 mx-auto w-[min(92vw,26rem)]"><Aviso tom={msg.tom}>{msg.t}</Aviso></div>;
}
