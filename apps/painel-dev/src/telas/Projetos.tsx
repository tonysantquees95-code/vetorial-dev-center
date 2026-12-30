import { irPara } from "../deepnux";
import { Fragment, useState } from "react";
import { ErroApi, type ApkInfo, type Cliente, type Fase, type Projeto } from "../api";
import { useApp } from "../estado";
import { useBusca } from "../hooks";
import { bytes, compacto, haQuanto, rotuloDaFase, rotuloDoBuild, tomDaFase, tomDoBuild } from "../logica";
import { ManualDoApp } from "./Manual";
import { Aviso, Barra, Botao, BotaoConfirmar, Cartao, Carregando, Icone, Indicador, Ponto, Selo, Vazio } from "../ui";

export function Projetos() {
  const { api, endereco } = useApp();
  const { dado, erro, carregando, recarregar } = useBusca(() => api.painel(), 60_000, endereco);
  const [aberto, setAberto] = useState<string | null>(null);
  if (carregando && !dado) return <Carregando />;
  if (!dado) return <Aviso tom="erro">{erro || "Sem dados."}</Aviso>;
  // aposentados continuam na lista, no fim, e ficam fora da contagem de builds
  const ps = [...dado.projetos].sort((a, b) => Number(a.estadoBuild === "arquivado") - Number(b.estadoBuild === "arquivado"));
  const ativos = ps.filter((p) => p.conectado && p.estadoBuild !== "arquivado");
  const arquivados = ps.filter((p) => p.estadoBuild === "arquivado").length;
  const contar = (e: string) => ativos.filter((p) => p.estadoBuild === e).length;
  const outros = ativos.length - contar("ok");
  const situacaoDosBuilds = outros === 0 ? "todos os ativos ok" : [[contar("falhou"), "com falha"], [contar("rodando"), "compilando"], [contar("desconhecido"), "sem leitura"]].filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(" · ");
  const linhas = ps.reduce((s, p) => s + (p.metricas?.linhas ?? 0), 0);
  const arquivos = ps.reduce((s, p) => s + (p.metricas?.arquivos ?? 0), 0);
  const ok = ps.filter((p) => p.estadoBuild === "ok").length;
  return (
    <div className="space-y-4">
      {erro && <Aviso>{erro}</Aviso>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Projetos" valor={String(ps.length)} detalhe={`${ps.filter((p) => p.conectado).length} com repositório`} />
        <Indicador rotulo="Linhas de código" valor={compacto(linhas)} detalhe="soma dos repositórios" />
        <Indicador rotulo="Arquivos" valor={compacto(arquivos)} />
        <Indicador rotulo="Builds" valor={`${ok}/${ativos.length}`} detalhe={arquivados ? `${situacaoDosBuilds} · ${arquivados} arquivados fora` : situacaoDosBuilds} tom={ps.some((p) => p.estadoBuild === "falhou") ? "erro" : "ok"} />
      </div>
      {/* cartões pequenos, 2 por linha já no celular; tocar abre o projeto inteiro logo abaixo */}
      <div className="grid grid-flow-row-dense grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
        {ps.map((p) => (
          <Fragment key={p.id}>
            <Resumo p={p} aberto={aberto === p.id} aoTocar={() => setAberto((v) => (v === p.id ? null : p.id))} />
            {aberto === p.id && (
              <div id={`projeto-${p.id}`} className="col-span-full min-w-0" ref={(el) => el?.scrollIntoView({ block: "nearest" })}>
                <CartaoDoProjeto p={p} aoMudar={recarregar} />
                <Botao className="mt-2 w-full" onClick={() => setAberto(null)}>Fechar {p.nome}</Botao>
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function Resumo({ p, aberto, aoTocar }: { p: Projeto; aberto: boolean; aoTocar: () => void }) {
  const tom = tomDoBuild(p.estadoBuild);
  const faltam = p.fases.filter((f) => f.status !== "concluida").length;
  return (
    <button type="button" aria-expanded={aberto} aria-controls={`projeto-${p.id}`} aria-label={`Projeto ${p.nome}`} onClick={aoTocar}
      className={`vidro flex min-w-0 flex-col gap-2 rounded-2xl border-2 p-3 text-left ${aberto ? "border-ciano" : "border-transparent"}`}>
      <span className="line-clamp-2 min-h-10 text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{p.nome}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-suave"><Ponto tom={tom} vivo={p.estadoBuild === "rodando"} /><span className="truncate">{rotuloDoBuild(p.estadoBuild)}</span></span>
      <span className="flex items-center gap-2"><span className="min-w-0 flex-1"><Barra valor={p.compilando ? p.compilando.percentual : p.progresso} tom={p.compilando ? "aviso" : undefined} rotulo={`Resumo do ${p.nome}`} /></span><span className="num text-sm font-semibold">{p.compilando ? p.compilando.percentual : p.progresso}%</span></span>
      <span className="truncate text-xs text-suave">{p.compilando ? "Compilando agora" : p.fases.length === 0 ? "Sem fases" : faltam === 0 ? "Tudo concluído" : `${faltam} ${faltam === 1 ? "etapa aberta" : "etapas abertas"}`}</span>
    </button>
  );
}

function CartaoDoProjeto({ p, aoMudar }: { p: Projeto; aoMudar: () => void }) {
  const { api } = useApp();
  const [manualAberto, setManualAberto] = useState(false);
  return (
    <Cartao
      titulo={p.nome}
      descricao={p.descricao}
      acao={
        <div className="flex flex-col items-end gap-1.5">
          <Selo tom={tomDoBuild(p.estadoBuild)}><Ponto tom={tomDoBuild(p.estadoBuild)} vivo={p.estadoBuild === "rodando"} />{rotuloDoBuild(p.estadoBuild)}</Selo>
          {p.urlRepo && (
            <a href={p.urlRepo} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-xs text-ciano hover:underline"><Icone nome="link" tam={14} />Repositório</a>
          )}
        </div>
      }
    >
      <div className="mb-4">
        {p.compilando ? (
          <>
            <div className="mb-1.5 flex items-end justify-between gap-2">
              <span className="min-w-0 text-xs text-aviso"><span className="block truncate">Compilando · {p.compilando.workflow}</span>{p.compilando.etapa && <span className="block truncate text-suave">{p.compilando.etapa}</span>}</span>
              <span className="num text-2xl font-semibold text-aviso">{p.compilando.percentual}%</span>
            </div>
            <Barra valor={p.compilando.percentual} alto tom="aviso" rotulo={`Compilação do ${p.nome}`} />
          </>
        ) : (
          <>
            <div className="mb-1.5 flex items-end justify-between">
              <span className="text-xs text-suave">Progresso geral · {p.fasesConcluidas}/{p.fases.length} etapas concluídas</span>
              <span className="num text-2xl font-semibold">{p.progresso}%</span>
            </div>
            <Barra valor={p.progresso} alto rotulo={`Progresso do ${p.nome}`} />
          </>
        )}
      </div>

      {!p.conectado && <LigarRepositorio p={p} aoSalvar={aoMudar} api={api} />}
      {p.aviso && <div className="mb-3"><Aviso>{p.aviso}</Aviso></div>}

      {p.metricas && (
        <div className="mb-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini rotulo="linhas" valor={compacto(p.metricas.linhas)} />
            <Mini rotulo="arquivos" valor={compacto(p.metricas.arquivos)} />
            <Mini rotulo={p.metricas.fonte === "ci" ? "contagem exata" : "estimativa"} valor={p.metricas.atualizado ? haQuanto(p.metricas.atualizado) : "—"} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {p.metricas.linguagens.slice(0, 5).map((l) => <Selo key={l.nome}>{l.nome} · {compacto(l.linhas)}</Selo>)}
          </div>
        </div>
      )}

      {p.builds.length > 0 && (
        <div className="mb-4 space-y-1.5">
          <h3 className="text-xs font-medium uppercase tracking-wide text-suave">Builds</h3>
          {p.builds.map((b) => {
            const tom = b.estado !== "completed" ? "aviso" : b.resultado === "success" ? "ok" : "erro";
            return (
              <a key={b.workflow} href={b.url} target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center justify-between gap-2 rounded-xl border border-borda bg-white/3 px-3 text-sm hover:bg-white/6">
                <span className="flex min-w-0 items-center gap-2"><Ponto tom={tom} vivo={b.estado !== "completed"} /><span className="truncate">{b.workflow}</span></span>
                <span className="num flex-none text-xs text-suave">#{b.numero} · {b.commit} · {haQuanto(b.quando)}</span>
              </a>
            );
          })}
        </div>
      )}

      {p.conectado && (
        <div className="mb-4">
          <button type="button" aria-expanded={manualAberto} onClick={() => setManualAberto((v) => !v)} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-medium ${manualAberto ? "border-ciano bg-ciano/10 text-ciano" : "border-borda bg-white/3"}`}>
            <span className="flex items-center gap-2"><Icone nome="livro" tam={16} />Manual e movimentações</span>
            <span aria-hidden>{manualAberto ? "▲" : "▼"}</span>
          </button>
          {manualAberto && <div className="mt-2"><ManualDoApp id={p.id} /></div>}
        </div>
      )}

      <Plataformas p={p} />

      <Fases p={p} aoMudar={aoMudar} api={api} />
    </Cartao>
  );
}

const Mini = ({ rotulo, valor }: { rotulo: string; valor: string }) => (
  <div className="rounded-xl border border-borda bg-white/3 px-2 py-2"><div className="num text-lg font-semibold">{valor}</div><div className="text-[11px] text-suave">{rotulo}</div></div>
);

type Destino = { tipo: "app"; app: string } | { tipo: "site"; url: string; nota?: string; rotulo?: string } | { tipo: "breve" };
type Plataforma = "android" | "windows" | "linux" | "rpm" | "appimage" | "mac" | "web" | "ios" | "vitrine";
const ROTULOS: Record<Plataforma, string> = { android: "Android", windows: "Windows", linux: "Linux (.deb)", rpm: "Linux (.rpm)", appimage: "Linux (AppImage)", mac: "Mac", web: "Versão web", ios: "iOS", vitrine: "Mayvis Vitrine" };

/** Plataforma do aparelho que está usando o painel: o botão dela vem primeiro (num PC, baixar o APK não serve para nada). */
function plataformaAtual(): Plataforma | undefined {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Linux|X11/i.test(ua)) return "linux";
  if (/Macintosh/i.test(ua)) return "mac";
  return undefined;
}

/** Onde cada projeto é usado. Regra do Toni (2026-12-25): 4 caixinhas por app (Android, Windows, Web, Linux);
 *  botão liberado só onde existe versão daquela plataforma — o que ainda não existe fica "em breve" (desabilitado)
 *  e vira botão de verdade quando sair. Página de links sempre atualizada junto. */
function destinos(id: string, site: string): Partial<Record<Plataforma, Destino>> {
  switch (id) {
    case "venus": return { android: { tipo: "app", app: "venus" }, windows: { tipo: "app", app: "windows" }, mac: { tipo: "app", app: "mac" }, web: { tipo: "site", url: `${site}/app/` }, ios: { tipo: "site", url: `${site}/app/`, nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } };
    case "vindex": return { android: { tipo: "app", app: "vindex-android" }, windows: { tipo: "app", app: "vindex-windows" }, linux: { tipo: "app", app: "vindex-linux" }, web: { tipo: "site", url: `${site}/pdf/`, rotulo: "PDFácil (web)", nota: "Ferramentas de PDF no navegador. Dá para instalar como app." }, ios: { tipo: "site", url: `${site}/pdf/`, rotulo: "PDFácil (iPhone)", nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } };
    case "vortex": return { android: { tipo: "app", app: "vortex-android" }, windows: { tipo: "app", app: "vortex-windows" }, web: { tipo: "breve" }, ios: { tipo: "breve" } };
    case "velox": return { android: { tipo: "app", app: "velox-android" }, windows: { tipo: "app", app: "velox-windows" }, web: { tipo: "breve" }, linux: { tipo: "app", app: "velox-linux" }, appimage: { tipo: "app", app: "velox-appimage" } };
    case "vexperyon": return { android: { tipo: "app", app: "vexperyon-android" }, windows: { tipo: "app", app: "vexperyon-windows" }, web: { tipo: "site", url: `${site}/vexperyon`, rotulo: "Painel de testes (web)" } };
    case "vyntem": return { android: { tipo: "app", app: "vyntem-android" }, windows: { tipo: "app", app: "vyntem-windows" }, web: { tipo: "breve" }, ios: { tipo: "breve" } };
    case "vynx": return { windows: { tipo: "app", app: "vynx-windows" }, linux: { tipo: "app", app: "vynx-linux" } };
    case "authentique": return { android: { tipo: "app", app: "authentique-android" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, linux: { tipo: "breve" } };
    case "marvin": return { android: { tipo: "app", app: "marvin-android" }, windows: { tipo: "app", app: "marvin-windows" }, web: { tipo: "breve" }, linux: { tipo: "app", app: "marvin-linux" } };
    case "mudanux": return { windows: { tipo: "app", app: "mudanux-windows" }, linux: { tipo: "app", app: "mudanux-linux" }, rpm: { tipo: "app", app: "mudanux-rpm" }, appimage: { tipo: "app", app: "mudanux-appimage" } };
    case "wittly": return { windows: { tipo: "app", app: "wittly-windows" }, linux: { tipo: "app", app: "wittly-linux" }, rpm: { tipo: "app", app: "wittly-rpm" }, appimage: { tipo: "app", app: "wittly-appimage" } };
    case "tokenfacil": return { android: { tipo: "breve" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, linux: { tipo: "app", app: "token-facil-linux" }, appimage: { tipo: "app", app: "token-facil-appimage" } };
    case "one": { const one = "https://tonysantquees95-code.github.io/vetorial-one/"; return { web: { tipo: "site", url: one, rotulo: "Abrir o Vetorial One" }, android: { tipo: "site", url: one, nota: "No Chrome: menu ⋮ › Instalar app" }, windows: { tipo: "site", url: one, nota: "No Edge ou Chrome: Instalar este site como aplicativo" }, ios: { tipo: "site", url: one, nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } }; }
    case "vibemusic": return { linux: { tipo: "app", app: "vibemusic-linux" }, appimage: { tipo: "app", app: "vibemusic-appimage" } };
    case "vspace": return { android: { tipo: "app", app: "vspace-android" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, linux: { tipo: "breve" } };
    case "caderninho": return { android: { tipo: "breve" }, windows: { tipo: "breve" }, web: { tipo: "site", url: `${site}/caderninho/` }, linux: { tipo: "breve" } };
    case "fiado": return { android: { tipo: "breve" }, windows: { tipo: "breve" }, web: { tipo: "site", url: `${site}/fiado/` }, linux: { tipo: "breve" } };
    case "aetheris": return { android: { tipo: "app", app: "aetheris-android" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, ios: { tipo: "breve" } };
    case "brazzuca": return { android: { tipo: "app", app: "brazzuca-android" }, windows: { tipo: "breve" }, web: { tipo: "site", url: `${site}/brazzuca/` }, ios: { tipo: "site", url: `${site}/brazzuca/`, nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } };
    case "vetogoshi": return { android: { tipo: "app", app: "vetogoshi-android" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, ios: { tipo: "breve" } };
    case "drive": return { android: { tipo: "app", app: "drive-android" }, windows: { tipo: "breve" }, web: { tipo: "breve" }, ios: { tipo: "breve" } };
    case "voxix": return { android: { tipo: "app", app: "voxix-android" }, windows: { tipo: "app", app: "voxix-windows" }, web: { tipo: "site", url: `${site}/voxix-app/` }, ios: { tipo: "site", url: `${site}/voxix-app/`, nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } };
    case "devcenter": { const painel = `${location.origin}${import.meta.env.BASE_URL}`; return { android: { tipo: "app", app: "dev" }, windows: { tipo: "breve" }, web: { tipo: "site", url: painel }, ios: { tipo: "site", url: painel, nota: "No Safari: Compartilhar › Adicionar à Tela de Início" } }; }
    default: return {};
  }
}

function Plataformas({ p }: { p: Projeto }) {
  const { api, endereco } = useApp();
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState("");
  const d = destinos(p.id, endereco.replace(/\/+$/, ""));
  const aqui = plataformaAtual();
  const ordem = (["android", "windows", "web", "linux", "rpm", "appimage", "mac", "ios", "vitrine"] as Plataforma[]).filter((k) => d[k]).sort((a, b) => Number(b === aqui) - Number(a === aqui));
  if (ordem.length === 0) return null;
  async function compartilhar(url: string, titulo: string) {
    setMsg("");
    try {
      if (typeof navigator.share === "function") { await navigator.share({ title: titulo, url }); return; }
      await navigator.clipboard.writeText(url);
      setMsg("Link copiado. É só colar onde quiser compartilhar.");
    } catch (e) {
      if ((e as { name?: string }).name === "AbortError") return;
      setMsg(`Não consegui compartilhar agora. O link é ${url}`);
    }
  }
  async function baixar(app: string) {
    setOcupado(app);
    setMsg("");
    try {
      const r = await api.apk(app);
      setMsg("Download iniciado. O link vale por poucos minutos.");
      irPara(r.url); // abrir em nova janela depois de esperar a rede é bloqueado no celular
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não consegui o link agora.");
    }
    setOcupado("");
  }
  return (
    <div className="mb-4">
      <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-suave">Baixar e abrir</h3>
      <div className="grid grid-cols-2 gap-2">
        {ordem.map((k) => {
          const x = d[k] as Destino;
          const info: ApkInfo | undefined = x.tipo === "app" ? p.apks.find((a) => a.app === x.app) : undefined;
          const pronto = x.tipo === "site" || (x.tipo === "app" && !!info?.versao && p.conectado);
          const detalhe = x.tipo === "breve" ? "Em breve" : x.tipo === "site" ? (x.nota ?? "Abre no navegador") : info?.versao ? `1.${info.versao.numero} · ${bytes(info.versao.tamanho)} · ${haQuanto(info.versao.publicado)}` : "Ainda sem versão publicada";
          return (
            <div key={k} className="flex flex-col justify-between gap-2 rounded-xl border border-borda bg-white/3 px-3 py-2">
              <div className="min-w-0">
                <div className="text-sm">{x.tipo === "site" && x.rotulo ? x.rotulo : ROTULOS[k]}{k === aqui && <span className="ml-1.5 text-xs text-suave">· este aparelho</span>}</div>
                <div className="num text-xs text-suave">{detalhe}</div>
              </div>
              <Botao variante={pronto ? "primario" : undefined} disabled={!pronto || (x.tipo === "app" && ocupado === x.app)}
                aria-label={`${x.tipo === "site" ? "Abrir" : "Baixar"} ${x.tipo === "site" && x.rotulo ? x.rotulo : `${p.nome} para ${ROTULOS[k]}`}`}
                onClick={() => { if (x.tipo === "site") window.open(x.url, "_blank", "noopener,noreferrer"); else if (x.tipo === "app") void baixar(x.app); }}>
                {x.tipo === "site" ? "Abrir" : <><Icone nome="baixar" tam={16} />{x.tipo === "breve" ? "Em breve" : "Baixar"}</>}
              </Botao>
              {x.tipo === "site" && <Botao aria-label={`Compartilhar o link de ${x.rotulo ?? `${p.nome} para ${ROTULOS[k]}`}`} onClick={() => void compartilhar(x.url, x.rotulo ?? p.nome)}><Icone nome="link" tam={16} />Compartilhar link</Botao>}
            </div>
          );
        })}
      </div>
      {msg && <p className="mt-1 text-xs text-suave" role="status">{msg}</p>}
    </div>
  );
}

function LigarRepositorio({ p, aoSalvar, api }: { p: Projeto; aoSalvar: () => void; api: Cliente }) {
  const [repo, setRepo] = useState("");
  const [msg, setMsg] = useState("");
  if (p.id === "venus") return null;
  async function salvar() {
    setMsg("");
    try {
      await api.definirConfig(`repo:${p.id}`, repo);
      setRepo("");
      aoSalvar();
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
  }
  return (
    <div className="mb-4 rounded-xl border border-dashed border-borda p-3">
      <p className="mb-2 text-xs text-suave">Ligue o repositório do {p.nome} para ver linhas de código, builds e APKs.</p>
      <div className="flex gap-2">
        <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="dono/repositório" aria-label={`Repositório do ${p.nome}`} autoCapitalize="none" className="min-h-10 min-w-0 flex-1 rounded-xl border border-borda bg-white/5 px-3 text-sm" />
        <Botao variante="primario" disabled={!repo.trim()} onClick={salvar}>Ligar</Botao>
      </div>
      {msg && <p className="mt-1 text-xs text-erro" role="alert">{msg}</p>}
    </div>
  );
}

function Fases({ p, aoMudar, api }: { p: Projeto; aoMudar: () => void; api: Cliente }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const [novo, setNovo] = useState("");
  const [msg, setMsg] = useState("");
  const [todas, setTodas] = useState(false);
  // das concluídas aparecem só as 3 últimas; as abertas aparecem sempre
  const feitas = p.fases.filter((f) => f.status === "concluida");
  const escondidas = new Set(feitas.slice(0, Math.max(0, feitas.length - 3)).map((f) => f.id));
  const visiveis = todas ? p.fases : p.fases.filter((f) => !escondidas.has(f.id));
  async function tentar(f: () => Promise<unknown>) {
    setMsg("");
    try {
      await f();
      aoMudar();
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
  }
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-suave">Fases de desenvolvimento</h3>
      {p.fases.length === 0 && <Vazio>Nenhuma fase cadastrada. Adicione a primeira abaixo.</Vazio>}
      {escondidas.size > 0 && <Botao className="mb-1.5 w-full" aria-expanded={todas} onClick={() => setTodas((v) => !v)}>{todas ? "Mostrar só as últimas concluídas" : `Abrir mais (${escondidas.size} ${escondidas.size === 1 ? "concluída" : "concluídas"})`}</Botao>}
      <ul className="space-y-1.5">
        {visiveis.map((f) => (
          <li key={f.id} className="rounded-xl border border-borda bg-white/3">
            <button type="button" className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left" aria-expanded={aberta === f.id} onClick={() => setAberta(aberta === f.id ? null : f.id)}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-sm">{f.titulo}</span><span className="num text-sm font-medium">{f.progresso}%</span></div>
                <div className="mt-1.5 flex items-center gap-2"><div className="flex-1"><Barra valor={f.progresso} tom={tomDaFase(f.status) === "neutro" ? "neutro" : tomDaFase(f.status) === "erro" ? "erro" : "ok"} rotulo={f.titulo} /></div><Selo tom={tomDaFase(f.status)}>{rotuloDaFase(f.status)}</Selo></div>
              </div>
            </button>
            {aberta === f.id && <EditorDeFase f={f} tentar={tentar} api={api} aoFechar={() => setAberta(null)} />}
          </li>
        ))}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (novo.trim()) void tentar(async () => { await api.novaFase(p.id, novo.trim(), 0); setNovo(""); }); }}>
        <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Nova fase…" aria-label={`Nova fase do ${p.nome}`} className="min-h-10 min-w-0 flex-1 rounded-xl border border-borda bg-white/5 px-3 text-sm" maxLength={120} />
        <Botao type="submit" disabled={!novo.trim()}><Icone nome="mais" tam={16} />Adicionar</Botao>
      </form>
      {msg && <p className="mt-1 text-xs text-erro" role="alert">{msg}</p>}
    </div>
  );
}

function EditorDeFase({ f, tentar, api, aoFechar }: { f: Fase; tentar: (fn: () => Promise<unknown>) => Promise<void>; api: Cliente; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(f.titulo);
  const [prog, setProg] = useState(f.progresso);
  const [status, setStatus] = useState(f.status);
  return (
    <div className="space-y-3 border-t border-borda px-3 py-3">
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} aria-label="Nome da fase" maxLength={120} className="min-h-10 w-full rounded-xl border border-borda bg-white/5 px-3 text-sm" />
      <label className="block text-xs text-suave">Progresso: <b className="num text-texto">{prog}%</b>
        <input type="range" min={0} max={100} step={5} value={prog} onChange={(e) => { const v = Number(e.target.value); setProg(v); setStatus(v >= 100 ? "concluida" : v > 0 && status !== "bloqueada" ? "em_andamento" : status); }} className="mt-1 w-full" />
      </label>
      <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="min-h-10 w-full rounded-xl border border-borda bg-painel px-3 text-sm">
        {["planejada", "em_andamento", "concluida", "bloqueada"].map((s) => <option key={s} value={s}>{rotuloDaFase(s)}</option>)}
      </select>
      <div className="flex flex-wrap items-center gap-2">
        <Botao variante="primario" onClick={() => void tentar(async () => { await api.salvarFase(f.id, { titulo, progresso: prog, status }); aoFechar(); })}>Salvar</Botao>
        <Botao onClick={aoFechar}>Fechar</Botao>
        <BotaoConfirmar rotulo="Excluir" aoConfirmar={() => void tentar(() => api.apagarFase(f.id))} />
      </div>
    </div>
  );
}
