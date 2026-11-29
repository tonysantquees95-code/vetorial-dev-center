import { useState } from "react";
import { useApp } from "../estado";
import { useBusca } from "../hooks";
import type { PostDoInstagram } from "../api";
import { Aviso, Botao, Cartao, Carregando, Selo, Vazio } from "../ui";

const NOMES: Record<string, string> = { rascunho: "Para aprovar", aprovado: "Aprovado", enviando: "Enviando", processando: "Processando", publicando: "Publicando", publicado: "Publicado", erro: "Erro", conferir: "Conferir no perfil" };
const TOM = { rascunho: "aviso", aprovado: "ok", publicado: "ok", erro: "erro", conferir: "erro" } as const;
const TIPO: Record<string, string> = { foto: "Foto", reels: "Reels", story: "Story" };
const PARADO = ["rascunho", "aprovado", "erro", "conferir"];
const quandoTexto = (q: number | null) => (q ? new Date(q).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "assim que aprovar");
const campo = "w-full min-w-0 rounded-xl border border-borda bg-white/5 px-3 text-sm";

/** Resumo em texto dos posts publicados, para copiar e mandar ao Claude analisar. */
export function relatorioDoInstagram(posts: PostDoInstagram[], usuario: string): string {
  const linhas = posts.filter((p) => p.status === "publicado").map((p) => {
    const m = Object.entries(p.metricas).map(([k, v]) => `${k} ${v}`).join(", ") || "sem números ainda";
    return `- ${p.publicadoEm ? new Date(p.publicadoEm).toLocaleString("pt-BR") : ""} · ${TIPO[p.tipo]} · "${p.legenda.split("\n")[0]?.slice(0, 80)}" · ${m}`;
  });
  return `Relatório do Instagram @${usuario}\n${linhas.join("\n") || "Nenhum post publicado pelo painel ainda."}`;
}

function Post({ p, depois }: { p: PostDoInstagram; depois: (e?: unknown) => void }) {
  const { api } = useApp();
  const [legenda, setLegenda] = useState(p.legenda);
  const [confirmar, setConfirmar] = useState(false);
  const mudou = legenda !== p.legenda;
  const video = /\.(mp4|mov)(\?|$)/i.test(p.midia);
  const agir = (d: Parameters<typeof api.instagramAgir>[1]) => api.instagramAgir(p.id, d).then(() => depois(), depois);
  return (
    <Cartao>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Selo tom={TOM[p.status as keyof typeof TOM] ?? "neutro"}>{NOMES[p.status] ?? p.status}</Selo>
        <Selo>{TIPO[p.tipo]}</Selo>
        <span className="text-xs text-suave">{quandoTexto(p.publicadoEm ?? p.quando)}</span>
      </div>
      {video ? <video src={p.midia} controls preload="metadata" playsInline className="mx-auto mb-3 max-h-96 w-full rounded-xl bg-black" />
        : <img src={p.midia} alt="Prévia do post" loading="lazy" className="mx-auto mb-3 max-h-96 w-full rounded-xl bg-black object-contain" />}
      {PARADO.includes(p.status)
        ? <textarea aria-label="Legenda" value={legenda} onChange={(e) => setLegenda(e.target.value)} rows={4} maxLength={2200} className={`${campo} py-2`} />
        : <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{p.legenda}</p>}
      {p.erro && <p className="mt-2 text-xs text-erro [overflow-wrap:anywhere]">{p.erro}</p>}
      {Object.keys(p.metricas).length > 0 && <p className="num mt-2 text-sm text-suave">{Object.entries(p.metricas).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {mudou && <Botao onClick={() => agir({ acao: "editar", legenda })}>Salvar legenda</Botao>}
        {!mudou && ["rascunho", "erro", "conferir"].includes(p.status) && <Botao variante="primario" onClick={() => agir({ acao: "aprovar" })}>{p.status === "rascunho" ? "Aprovar" : "Aprovar de novo"}</Botao>}
        {PARADO.includes(p.status) && (confirmar
          ? <Botao variante="perigo" onClick={() => agir({ acao: "cancelar" })}>Confirmar: tirar da fila</Botao>
          : <Botao onClick={() => setConfirmar(true)}>Tirar da fila</Botao>)}
        {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="flex min-h-11 items-center rounded-xl border border-borda px-4 text-sm">Ver no Instagram</a>}
      </div>
    </Cartao>
  );
}

/** Instagram da Vetorial Tech: o Claude prepara a semana, você aprova aqui e o servidor publica. */
export function Instagram() {
  const { api, endereco } = useApp();
  const [versao, setVersao] = useState(0);
  const [token, setToken] = useState("");
  const [aviso, setAviso] = useState<{ tom: "ok" | "erro"; texto: string } | null>(null);
  const [sair, setSair] = useState(false);
  const { dado, erro, carregando } = useBusca(() => api.instagram(), 60_000, `${endereco}|${versao}`);
  const recarregar = () => setVersao((v) => v + 1);
  const falha = (e: unknown) => setAviso({ tom: "erro", texto: e instanceof Error ? e.message : "Não deu certo." });
  const fazer = (p: Promise<unknown>, ok: string) => p.then(() => { setAviso({ tom: "ok", texto: ok }); recarregar(); }, falha);
  if (carregando && !dado) return <Carregando />;
  if (!dado?.posts) return <Aviso tom="erro">{erro || "Esta área depende da versão nova do servidor."}</Aviso>;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {aviso && <Aviso tom={aviso.tom}>{aviso.texto}</Aviso>}
      {!dado.conectado ? (
        <Cartao titulo="Conectar a @vetorial_tech" descricao="Cole o token do Instagram (começa com IG) ou o do Facebook (começa com EAA, o mesmo caminho da loja). Ele é guardado cifrado no servidor e não volta a aparecer.">
          <input type="password" autoComplete="off" aria-label="Token do Instagram" placeholder="Token que começa com IG ou EAA" value={token} onChange={(e) => setToken(e.target.value)} className={`${campo} min-h-11`} />
          <Botao variante="primario" className="mt-3" disabled={!token.trim()} onClick={() => api.instagramConectar(token).then(() => { setToken(""); setAviso({ tom: "ok", texto: "Instagram conectado." }); recarregar(); }, falha)}>Conectar</Botao>
        </Cartao>
      ) : (
        <Cartao titulo={`Conectado: @${dado.usuario}`} descricao="Nada é publicado sem a sua aprovação. Depois de aprovado, sai no horário marcado (o servidor confere a cada 10 minutos).">
          <div className="flex flex-wrap gap-2">
            <Botao variante="primario" onClick={() => api.instagramPacote().then((r) => { setAviso({ tom: "ok", texto: r.novos ? `${r.novos} post(s) novos para aprovar.` : "Nada novo no pacote da semana." }); recarregar(); }, falha)}>Buscar posts da semana</Botao>
            <Botao onClick={() => fazer(api.instagramMetricas(), "Números atualizados.")}>Atualizar números</Botao>
            <Botao onClick={() => navigator.clipboard.writeText(relatorioDoInstagram(dado.posts, dado.usuario)).then(() => setAviso({ tom: "ok", texto: "Relatório copiado. Cole na conversa com o Claude." }), falha)}>Copiar relatório</Botao>
            {sair ? <Botao variante="perigo" onClick={() => fazer(api.instagramDesconectar(), "Desconectado.")}>Confirmar: desconectar</Botao> : <Botao onClick={() => setSair(true)}>Desconectar</Botao>}
          </div>
        </Cartao>
      )}
      {dado.posts.length === 0 ? <Vazio>Nenhum post na fila.</Vazio> : dado.posts.map((p) => <Post key={`${p.id}-${p.status}`} p={p} depois={(e) => { if (e) falha(e); else setAviso(null); recarregar(); }} />)}
    </div>
  );
}
