import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "./estado";
import { Ajustes } from "./telas/Ajustes";
import { AvisoDeAtualizacao, LinksDaVenus } from "./telas/Aplicativos";
import { Bi } from "./telas/Bi";
import { Cofre } from "./telas/Cofre";
import { Usuarios } from "./telas/Usuarios";
import { Feedback } from "./telas/Feedback";
import { FaixaDeAvisos } from "./telas/Avisos";
import { Ferramentas } from "./telas/Ferramentas";
import { AvisoDeEnvio, EnviarDeepNux } from "./telas/EnviarDeepNux";
import { Login } from "./telas/Login";
import { Projetos } from "./telas/Projetos";
import { Trafego } from "./telas/Trafego";
import { Visitas } from "./telas/Visitas";
import { Cadastros } from "./telas/Cadastros";
import { Instagram } from "./telas/Instagram";
import { Assinaturas } from "./telas/Assinaturas";
import { Icone } from "./ui";
import { BarraLateral, type Atalho } from "./Barra";
import { comTexto, irAte, pedirAtalho } from "./atalhos";
import { useAparencia } from "./aparencia";
import { ListaDeHoje, PrecisaDeAtencao, ProvedorDePendencias } from "./pendencias";
import { LogoVivo } from "./logo";
import { IlhaDoPixo } from "./Ilha";
import { rodandoNoApp } from "@venus/nucleo";
import { ligarWidget, Pixo } from "./pixo";

/** Se uma tela receber do servidor algo fora do esperado, mostra um aviso e deixa tentar de novo, em vez de apagar o painel inteiro. */
class ProtegeTela extends Component<{ children: ReactNode; chave: string }, { quebrou: boolean }> {
  state = { quebrou: false };
  static getDerivedStateFromError() { return { quebrou: true }; }
  componentDidUpdate(anterior: { chave: string }) { if (anterior.chave !== this.props.chave && this.state.quebrou) this.setState({ quebrou: false }); }
  render() {
    if (!this.state.quebrou) return this.props.children;
    return (
      <div className="vidro mx-auto max-w-md rounded-2xl p-5 text-center">
        <p className="font-semibold">Esta tela não conseguiu carregar</p>
        <p className="mt-1 text-sm text-suave">O servidor respondeu algo diferente do esperado. Tente de novo; se continuar, atualize a página.</p>
        <button type="button" onClick={() => this.setState({ quebrou: false })} className="mt-3 rounded-xl border border-borda px-4 py-2 text-sm">Tentar de novo</button>
      </div>
    );
  }
}

function Links() {
  return <div className="mx-auto max-w-3xl"><LinksDaVenus /></div>;
}

/** Atualizar a página: limpa os caches do app instalado e recarrega, para pegar a versão nova na hora. */
async function atualizarPagina() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if ("caches" in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  } catch { /* segue para o recarregamento mesmo assim */ }
  const u = new URL(location.href);
  u.searchParams.set("r", String(Date.now()));
  location.replace(u.toString());
}

function BotaoAtualizar({ className = "" }: { className?: string }) {
  const [girando, setGirando] = useState(false);
  return (
    <button type="button" aria-label="Atualizar a página" title="Atualizar" disabled={girando}
      onClick={() => { setGirando(true); void atualizarPagina(); }}
      className={`toque flex h-11 w-11 flex-none items-center justify-center rounded-full border border-borda bg-white/8 hover:bg-white/15 ${className}`}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={girando ? "animate-spin" : ""} aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 4v5h-5" /></svg>
    </button>
  );
}

const ABAS = [
  { id: "projetos", rotulo: "Projetos", detalhe: "Builds, versões e downloads", icone: "pasta", tela: Projetos },
  { id: "links", rotulo: "Links e atalhos", detalhe: "Sites, downloads e páginas", icone: "link", tela: Links },
  { id: "enviar", rotulo: "Enviar ao DeepNux", detalhe: "Textos, links e arquivos", icone: "enviar", tela: EnviarDeepNux },
  { id: "bi", rotulo: "BI", detalhe: "Números e gráficos", icone: "grafico", tela: Bi },
  { id: "ferramentas", rotulo: "Funções", detalhe: "IA e automações", icone: "chip", tela: Ferramentas },
  { id: "trafego", rotulo: "Tráfego", detalhe: "Uso e atividade", icone: "pulso", tela: Trafego },
  { id: "instagram", rotulo: "Instagram", detalhe: "Aprovar, publicar e medir", icone: "camera", tela: Instagram },
  { id: "visitas", rotulo: "Visitas", detalhe: "Quem entrou no site e baixou", icone: "grafico", tela: Visitas },
  { id: "cadastros", rotulo: "Cadastros", detalhe: "De onde vêm e quantos criam conta", icone: "funil", tela: Cadastros },
  { id: "assinaturas", rotulo: "Assinaturas", detalhe: "Quem paga e quanto entrou", icone: "cartao", tela: Assinaturas },
  { id: "usuarios", rotulo: "Usuários", detalhe: "Quem usa cada aplicativo", icone: "pessoas", tela: Usuarios },
  { id: "feedback", rotulo: "Feedback", detalhe: "Erros, ideias e pesquisa", icone: "conversa", tela: Feedback },
  { id: "cofre", rotulo: "Cofre", detalhe: "Chaves e senhas das APIs", icone: "cadeado", tela: Cofre },
  { id: "ajustes", rotulo: "Ajustes", detalhe: "Conta, ambiente e cache", icone: "engrenagem", tela: Ajustes }
] as const;
type Id = (typeof ABAS)[number]["id"];

const daHash = (): Id => (ABAS.find((a) => `#/${a.id}` === location.hash)?.id ?? "projetos") as Id;

/** Tela estreita para a barra completa (tablet): começa recolhida, a menos que a pessoa escolha. */
function useEstreita() {
  const [e, setE] = useState(() => window.matchMedia("(max-width: 1099px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 1099px)");
    const f = () => setE(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return e;
}

export function App() {
  const { logado } = useApp();
  if (!logado) return <Login />;
  return <ProvedorDePendencias><Painel /></ProvedorDePendencias>;
}

function Painel() {
  const { email, g } = useApp();
  const aparencia = useAparencia();
  const estreita = useEstreita();
  const recolhida = aparencia.recolhida ?? estreita;
  const [aba, setAba] = useState<Id>(daHash);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const f = () => setAba(daHash());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  // o botão voltar do aparelho fecha o menu em vez de sair da aba
  useEffect(() => {
    if (!menu) return;
    try { history.pushState({ menu: 1 }, ""); } catch { return; }
    let porVoltar = false;
    const f = () => { porVoltar = true; setMenu(false); };
    window.addEventListener("popstate", f, { once: true });
    return () => { window.removeEventListener("popstate", f); if (!porVoltar && history.state?.menu) history.back(); };
  }, [menu]);
  // widget do Pixo: mantém a chave em dia e leva para a aba pedida pelo atalho
  const { api, endereco } = useApp();
  useEffect(() => {
    if (!rodandoNoApp()) return;
    const aoVoltar = () => {
      if (document.visibilityState !== "visible") return;
      if (g.ambiente === "producao") void ligarWidget(api, endereco).catch(() => undefined);
      void Pixo.destino().then(({ aba }) => { if (aba) location.hash = `/${aba}`; }).catch(() => undefined);
    };
    aoVoltar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, [api, endereco, g.ambiente]);
  const ir = (id: Id) => {
    location.hash = `/${id}`;
    setAba(id);
    setMenu(false);
    window.scrollTo({ top: 0 });
  };
  /** Leva para outra área e já pede a ação lá. */
  const levar = (area: Id, acao: string) => { if (area !== aba) ir(area); pedirAtalho(area, acao); };
  const atalhos = atalhosDa(aba, levar);
  const nomeDoAmbiente = g.ambiente === "producao" ? "Produção" : g.ambiente === "homologacao" ? "Homologação" : "Teste local";
  const corDoAmbiente = g.ambiente === "producao" ? "border-ok/30 bg-ok/15 text-ok" : g.ambiente === "homologacao" ? "border-aviso/30 bg-aviso/15 text-aviso" : "border-violeta/40 bg-violeta/20 text-violet-200";
  const Atual = (ABAS.find((a) => a.id === aba) ?? ABAS[0]).tela;
  return (
    <div className="palco mx-auto flex min-h-dvh w-full max-w-[1680px]">
      <div className="sticky top-0 hidden h-dvh flex-none py-2.5 pl-2.5 md:flex">
        <BarraLateral areas={ABAS} aba={aba} ir={(id) => ir(id as Id)} atalhos={atalhos} email={email ?? ""} recolhida={recolhida} aoRecolher={() => aparencia.mudar({ recolhida: !recolhida })} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="z-20 px-3 md:sticky md:top-0 md:px-4" style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}>
          <header className="topo flex min-h-14 items-center gap-2.5 rounded-2xl px-2.5 py-1.5 md:px-4">
            {/* padrão da suíte no celular: a marca no canto de cima e o botão do menu logo abaixo dela */}
            <div className="flex flex-none flex-col items-center gap-1 md:hidden">
              <LogoVivo tam={46} />
              <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-label="Abrir o menu" className="toque flex h-10 w-12 items-center justify-center rounded-xl border border-borda bg-white/8">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              </button>
            </div>
            {/* no celular: título em cima e a ilha do Pixo embaixo; em telas largas, tudo numa linha */}
            <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-3">
              <div className="flex items-center gap-2 md:contents">
                <div className="min-w-0 flex-1 leading-tight md:hidden"><div className="text-[11px] text-suave">Painel Dev</div><div className="truncate text-[17px] font-semibold">{ABAS.find((a) => a.id === aba)?.rotulo}</div></div>
                <h1 className="titulo-do-topo hidden min-w-0 truncate text-lg font-semibold md:order-1 md:block md:flex-1">{ABAS.find((a) => a.id === aba)?.rotulo}</h1>
                <div className="flex flex-none items-center gap-2 md:order-3 md:flex-1 md:justify-end">
                  <span className={`flex-none rounded-full border px-2.5 py-1 text-[11px] font-medium ${corDoAmbiente} ${recolhida ? "" : "md:hidden"}`}>{nomeDoAmbiente}</span>
                  <BotaoAtualizar />
                </div>
              </div>
              <div className="flex min-w-0 md:order-2 md:w-64 md:flex-none md:justify-center">
                <IlhaDoPixo areas={ABAS} ir={(id) => ir(id as Id)} />
              </div>
            </div>
          </header>
        </div>
        {atalhos.length > 0 && <div role="group" aria-label="Atalhos da área" className="rolagem-x flex gap-2 px-4 pt-3 md:hidden">
          {atalhos.map((x) => <button key={x.rotulo} type="button" onClick={x.fazer} className="vidro toque flex min-h-10 flex-none items-center gap-1.5 rounded-full px-3.5 text-xs"><Icone nome={x.icone} tam={15} />{x.rotulo}</button>)}
        </div>}
        <AvisoDeAtualizacao />
        <FaixaDeAvisos />
        <main className="px-4 pt-4 md:px-6" style={{ paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom))" }}>
          {aba === "projetos" ? (
            <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-start">
              <div className="min-w-0 flex-1">
                <PrecisaDeAtencao ir={(a) => ir(a as Id)} />
                <div className="mb-4 2xl:hidden"><ListaDeHoje ir={(a) => ir(a as Id)} /></div>
                <ProtegeTela chave={aba}><Atual /></ProtegeTela>
              </div>
              <div className="hidden 2xl:block"><ListaDeHoje ir={(a) => ir(a as Id)} /></div>
            </div>
          ) : <ProtegeTela chave={aba}><Atual /></ProtegeTela>}
        </main>
        <AvisoDeEnvio />
      </div>
      {menu && <Gaveta fechar={() => setMenu(false)}><BarraLateral areas={ABAS} aba={aba} ir={(id) => ir(id as Id)} atalhos={atalhos.map((x) => ({ ...x, fazer: () => { setMenu(false); setTimeout(x.fazer, 150); } }))} email={email ?? ""} recolhida={false} aoFechar={() => setMenu(false)} className="gaveta-aberta relative h-full max-w-full shadow-2xl" /></Gaveta>}
    </div>
  );
}

/** Atalhos de cada área (no trilho da barra e, no celular, abaixo do topo). Todos fazem algo de verdade. */
function atalhosDa(aba: Id, levar: (area: Id, acao: string) => void): Atalho[] {
  const rolar = (rotulo: string, icone: string, achar: () => HTMLElement | null | undefined, depois?: (e: HTMLElement) => void): Atalho => ({ rotulo, icone, fazer: () => irAte(achar, depois) });
  const pedir = (area: Id, rotulo: string, icone: string, acao: string): Atalho => ({ rotulo, icone, fazer: () => levar(area, acao) });
  switch (aba) {
    case "projetos": return [rolar("Baixar versão", "baixar", comTexto("main h3", "Baixar e abrir")), rolar("Manual", "livro", comTexto("main button", "Manual e movimentações"), (e) => { if (e.getAttribute("aria-expanded") !== "true") e.click(); })];
    case "links": return [rolar("Copiar todos", "link", comTexto("main button", "Copiar todos"), (e) => e.click())];
    case "assinaturas": return [pedir("usuarios", "Ver cortesias", "pessoas", "cortesia")];
    case "usuarios": return [pedir("usuarios", "Buscar", "pessoas", "buscar"), pedir("usuarios", "Em teste", "pulso", "teste"), pedir("usuarios", "Pós-venda", "conversa", "cortesia")];
    case "feedback": return [pedir("feedback", "Novos", "conversa", "novos"), pedir("feedback", "Erros", "pulso", "problema"), pedir("feedback", "Vai assinar?", "cartao", "assinatura")];
    case "cofre": return [rolar("Senha", "cadeado", () => document.querySelector<HTMLElement>('main input[type="password"]'), (e) => e.focus())];
    case "ajustes": return [rolar("Aparência", "engrenagem", comTexto("main h2", "Aparência")), rolar("Ambiente", "link", comTexto("main h2", "Ambiente do servidor")), rolar("Cache", "chip", comTexto("main h2", "Cache vetorial"))];
    default: return [];
  }
}

/** Menu no celular: a barra lateral entra pela esquerda, entre a barra de notificações e a de navegação. */
function Gaveta({ fechar, children }: { fechar: () => void; children: ReactNode }) {
  const f = useRef(fechar);
  f.current = fechar;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") f.current(); };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", tecla); document.body.style.overflow = antes; };
  }, []);
  return (
    <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu do Painel Dev">
      <button type="button" aria-label="Fechar o menu" onClick={fechar} className="absolute inset-0 bg-black/65" />
      <div className="entra-lado absolute inset-y-0 left-0 flex max-w-[calc(100%-24px)] pl-2" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))", paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>{children}</div>
    </div>
  );
}
