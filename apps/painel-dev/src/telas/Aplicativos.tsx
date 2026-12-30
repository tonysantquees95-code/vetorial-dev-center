import { irPara } from "../deepnux";
import { useEffect, useState } from "react";
import { rodandoNoApp } from "@venus/nucleo";
import { useApp } from "../estado";
import { REPOSITORIO, plataformaDe, ultimoApk, ultimoWindows } from "../logica";
import { Aviso, Botao, Cartao } from "../ui";

const BUILD = Number(((import.meta.env as Record<string, string | undefined>).VITE_BUILD) ?? 0) || 0;

interface PromptInstalar extends Event { prompt: () => Promise<void> }
let guardado: PromptInstalar | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); guardado = e as PromptInstalar; });
}

/** Última versão do APK publicada (API pública do GitHub); null enquanto carrega ou se falhar. */
function useUltimoApk() {
  return useUltimas().apk;
}
function useUltimas() {
  const [v, setV] = useState<{ apk: { build: number; url: string } | null; windows: { build: number; url: string } | null }>({ apk: null, windows: null });
  useEffect(() => {
    let vivo = true;
    fetch(`https://api.github.com/repos/${REPOSITORIO}/releases?per_page=20`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (vivo) setV({ apk: ultimoApk(j), windows: ultimoWindows(j) }); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  return v;
}

const abrir = (url: string) => { irPara(url); };

/** Faixa de atualização: aparece sozinha dentro do APK quando há versão mais nova (o site/PWA já se atualiza sozinho). */
export function AvisoDeAtualizacao() {
  const ultimo = useUltimoApk();
  if (!rodandoNoApp() || !ultimo || BUILD === 0 || ultimo.build <= BUILD) return null;
  return (
    <div className="mx-auto mb-3 max-w-3xl px-3 pt-3">
      <Aviso tom="neutro">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Versão nova do Painel Dev disponível (1.{ultimo.build}).</span>
          <Botao variante="primario" onClick={() => abrir(ultimo.url)}>Atualizar agora</Botao>
        </div>
      </Aviso>
    </div>
  );
}

/** Download do app Android e instalação no Windows; aparece destacado conforme o aparelho de quem entra. */
export function Aplicativos() {
  const { apk: ultimo, windows: ultimoWin } = useUltimas();
  const plataforma = plataformaDe(navigator.userAgent);
  const [podeInstalar, setPodeInstalar] = useState(!!guardado);
  const [instalado, setInstalado] = useState(false);
  useEffect(() => {
    const a = () => setPodeInstalar(!!guardado);
    const b = () => setInstalado(true);
    window.addEventListener("beforeinstallprompt", a);
    window.addEventListener("appinstalled", b);
    return () => { window.removeEventListener("beforeinstallprompt", a); window.removeEventListener("appinstalled", b); };
  }, []);
  if (rodandoNoApp()) return null;
  const instalarWeb = async () => {
    if (!guardado) return;
    await guardado.prompt();
    guardado = null;
    setPodeInstalar(false);
  };
  const android = (
    <div className="space-y-2">
      <p className="text-sm text-suave">App Android: baixe, toque no arquivo e instale. Depois ele avisa sozinho quando sair versão nova.</p>
      <Botao variante="primario" className="w-full" disabled={!ultimo} onClick={() => ultimo && abrir(ultimo.url)}>
        {ultimo ? `Baixar APK para Android (1.${ultimo.build})` : "Procurando a versão…"}
      </Botao>
    </div>
  );
  const windows = (
    <div className="space-y-2">
      <p className="text-sm text-suave">Windows: baixe o instalador (tela de instalação e atalho na área de trabalho). O app abre sempre na versão mais recente. Também dá para instalar direto do navegador:</p>
      <Botao variante="primario" className="w-full" disabled={!ultimoWin} onClick={() => ultimoWin && abrir(ultimoWin.url)}>
        {ultimoWin ? `Baixar instalador para Windows (1.${ultimoWin.build})` : "Procurando o instalador…"}
      </Botao>
      {instalado ? <Aviso tom="ok">Painel Dev instalado neste computador.</Aviso> : podeInstalar ? (
        <Botao variante="primario" className="w-full" onClick={() => void instalarWeb()}>Instalar no Windows</Botao>
      ) : (
        <p className="text-xs text-suave">No Edge ou Chrome, abra o menu (⋯) e escolha “Instalar este site como aplicativo”.</p>
      )}
    </div>
  );
  return (
    <Cartao titulo="Baixar o aplicativo" descricao="O Painel Dev como app, sempre na versão mais recente.">
      <div className="space-y-4">
        {plataforma === "windows" ? <>{windows}{android}</> : plataforma === "android" ? <>{android}{windows}</> : <>{windows}{android}</>}
      </div>
    </Cartao>
  );
}

/** Todos os links da suíte num lugar só: abrir, copiar e compartilhar (sem procurar no GitHub nem em pastas). */
export function LinksDaVenus() {
  const { endereco } = useApp();
  const [msg, setMsg] = useState("");
  const base = endereco.replace(/\/+$/, "");
  const grupos: { titulo: string; itens: { rotulo: string; detalhe: string; url: string; abrir?: boolean }[] }[] = [
    { titulo: "Vetorial Tech", itens: [
      { rotulo: "Site da Vetorial Tech", detalhe: "A página da suíte: apps, planos, teste grátis e entrar.", url: `${base}/`, abrir: true },
    ] },
    { titulo: "Minha conta", itens: [
      { rotulo: "Minha conta (Vetorial ID)", detalhe: "Assinatura, pacotes, aparelhos e downloads.", url: `${base}/conta.html`, abrir: true },
    ] },
    { titulo: "Mayvis AI", itens: [
      { rotulo: "Mayvis AI no navegador (iPhone)", detalhe: "Para iPhone e qualquer navegador. No Safari: Compartilhar › Adicionar à Tela de Início.", url: `${base}/app/`, abrir: true },
      { rotulo: "Mayvis AI para Android", detalhe: "APK: baixe e toque no arquivo para instalar.", url: `${base}/venus/android` },
      { rotulo: "Mayvis AI para Windows", detalhe: "Instalador: abra no computador.", url: `${base}/venus/windows` },
      { rotulo: "Página de download da Mayvis AI", detalhe: "Uma página curta com todos os botões, boa para mandar a clientes.", url: `${base}/venus`, abrir: true },
    ] },
    { titulo: "Marvin", itens: [
      { rotulo: "Marvin para Android", detalhe: "APK do mordomo pessoal: baixe e toque no arquivo para instalar.", url: `${base}/marvin/android` },
      { rotulo: "Marvin para Windows", detalhe: "Instalador do Marvin: abra no computador.", url: `${base}/marvin/windows` },
      { rotulo: "Marvin para Linux", detalhe: "Pacote .deb (Mint, Ubuntu): baixe e dê dois cliques.", url: `${base}/marvin/linux` },
      { rotulo: "Página de download do Marvin", detalhe: "Página curta com as 4 caixinhas (Android, Windows, Web em breve e Linux).", url: `${base}/marvin`, abrir: true },
    ] },
    { titulo: "V-Space", itens: [
      { rotulo: "V-Space para Android", detalhe: "APK do launcher da suíte: baixe e toque no arquivo para instalar. Windows, Web e Linux ainda não têm versão.", url: `${base}/vspace/android` },
      { rotulo: "Página de download do V-Space", detalhe: "Página curta com as 4 caixinhas (só Android liberado por enquanto).", url: `${base}/vspace`, abrir: true },
    ] },
    { titulo: "Vetorial Authentique", itens: [
      { rotulo: "Authentique para Android", detalhe: "APK do segundo código: baixe e toque no arquivo para instalar.", url: `${base}/authentique/android` },
      { rotulo: "Página de download do Authentique", detalhe: "Página curta para mandar a quem vai ligar o segundo código.", url: `${base}/authentique`, abrir: true },
    ] },
    { titulo: "Wittly", itens: [
      { rotulo: "Wittly para Windows", detalhe: "Instalador da barra multifunções: tradutor Alt+T, copiados, saúde do PC e personalizador.", url: `${base}/wittly/windows` },
      { rotulo: "Wittly para Windows sem instalar", detalhe: "Versão portátil: abre direto, sem instalar.", url: `${base}/wittly/portatil` },
      { rotulo: "Wittly para Linux (.deb)", detalhe: "Ubuntu, Mint, Debian: baixe e dê dois cliques.", url: `${base}/wittly/linux` },
      { rotulo: "Wittly para Linux (.rpm)", detalhe: "Fedora e openSUSE: baixe e abra com o instalador de programas.", url: `${base}/wittly/rpm` },
      { rotulo: "Wittly para Linux (AppImage)", detalhe: "Qualquer distro: permita executar e abra.", url: `${base}/wittly/appimage` },
      { rotulo: "Página de download do Wittly", detalhe: "Página curta com todos os botões do Wittly.", url: `${base}/wittly`, abrir: true },
    ] },
    { titulo: "Mudanux", itens: [
      { rotulo: "Mudanux para Windows", detalhe: "Instalador do assistente de mudança: no Windows, copia arquivos e favoritos para o pendrive.", url: `${base}/mudanux/windows` },
      { rotulo: "Mudanux para Windows sem instalar", detalhe: "Versão portátil: abre direto, bom para usar uma vez só.", url: `${base}/mudanux/portatil` },
      { rotulo: "Mudanux para Linux (.deb)", detalhe: "Ubuntu, Mint, Debian: baixe e dê dois cliques para trazer tudo.", url: `${base}/mudanux/linux` },
      { rotulo: "Mudanux para Linux (.rpm)", detalhe: "Fedora e openSUSE: baixe e abra com o instalador de programas.", url: `${base}/mudanux/rpm` },
      { rotulo: "Mudanux para Linux (AppImage)", detalhe: "Qualquer distro: permita executar e abra.", url: `${base}/mudanux/appimage` },
      { rotulo: "Página de download do Mudanux", detalhe: "Página curta com todos os botões, boa para mandar a quem vai sair do Windows.", url: `${base}/mudanux`, abrir: true },
    ] },
    { titulo: "Token Fácil", itens: [
      { rotulo: "Token Fácil para Linux (.deb)", detalhe: "Certificado digital A3 (token) no Linux: Ubuntu, Mint, Debian. Baixe e dê dois cliques. Android, Windows e Web ainda não têm versão.", url: `${base}/tokenfacil/linux` },
      { rotulo: "Token Fácil para Linux (AppImage)", detalhe: "Roda sem instalar: permita executar e abra.", url: `${base}/tokenfacil/appimage` },
      { rotulo: "Página de download do Token Fácil", detalhe: "Página curta com as 4 caixinhas (só Linux liberado por enquanto).", url: `${base}/tokenfacil`, abrir: true },
      { rotulo: "Página do Token Fácil", detalhe: "Página de produto no site, boa para mandar a clínicas e escritórios que usam token A3.", url: `${base}/token-facil.html`, abrir: true },
    ] },
    { titulo: "Vetorial One", itens: [
      { rotulo: "Abrir o Vetorial One", detalhe: "App web para desenvolvedores, sem instalador. Para instalar: Android, menu ⋮ › Instalar app; iPhone, Safari › Compartilhar › Adicionar à Tela de Início; computador, “Instalar este site como aplicativo”.", url: "https://tonysantquees95-code.github.io/vetorial-one/", abrir: true },
      { rotulo: "Atalho curto do Vetorial One", detalhe: "Endereço fácil de mandar: leva direto ao app.", url: `${base}/one`, abrir: true },
    ] },
    { titulo: "Vlop Clean", itens: [
      { rotulo: "Vlop Clean para Android", detalhe: "APK do otimizador e organizador.", url: `${base}/vindex/android` },
      { rotulo: "Vlop Clean para Windows", detalhe: "Instalador do Vlop Clean.", url: `${base}/vindex/windows` },
      { rotulo: "Vlop Clean para Linux", detalhe: "Pacote .deb (Mint, Ubuntu).", url: `${base}/vindex/linux` },
      { rotulo: "Página de download do Vlop Clean", detalhe: "Página curta com os três botões.", url: `${base}/vindex`, abrir: true },
    ] },
    { titulo: "DeepNux", itens: [
      { rotulo: "DeepNux para Linux", detalhe: "Pacote .deb (Mint, Ubuntu).", url: `${base}/deepnux/linux` },
      { rotulo: "DeepNux para Windows", detalhe: "Instalador do DeepNux.", url: `${base}/deepnux/windows` },
      { rotulo: "Página de download do DeepNux", detalhe: "Página curta com os dois botões.", url: `${base}/deepnux`, abrir: true },
    ] },
    { titulo: "VibeMusic Hub", itens: [
      { rotulo: "VibeMusic Hub para Linux (.deb)", detalhe: "Linux Mint, Ubuntu, Debian: baixe e dê dois cliques.", url: `${base}/vibemusic/linux` },
      { rotulo: "VibeMusic Hub para Linux (AppImage)", detalhe: "Qualquer distro: permita executar e abra.", url: `${base}/vibemusic/appimage` },
      { rotulo: "Página de download do VibeMusic Hub", detalhe: "Página curta com os dois botões, boa para mandar a quem usa Linux.", url: `${base}/vibemusic`, abrir: true },
    ] },
    { titulo: "RoyalHub", itens: [
      { rotulo: "RoyalHub para Android", detalhe: "APK da central de jogos retrô.", url: `${base}/vortex/android` },
      { rotulo: "RoyalHub para Windows", detalhe: "Instalador do RoyalHub.", url: `${base}/vortex/windows` },
      { rotulo: "Página de download do RoyalHub", detalhe: "Página curta com os dois botões.", url: `${base}/vortex`, abrir: true },
    ] },
    { titulo: "Aetheris", itens: [
      { rotulo: "Aetheris para Android", detalhe: "APK do RPG de criaturas (em testes).", url: `${base}/aetheris/android` },
      { rotulo: "Página de download do Aetheris", detalhe: "Página curta com o botão.", url: `${base}/aetheris`, abrir: true },
    ] },
    { titulo: "Brazzuca", itens: [
      { rotulo: "Brazzuca para Android", detalhe: "APK dos jogos de mesa.", url: `${base}/brazzuca/android` },
      { rotulo: "Brazzuca (web e iPhone)", detalhe: "Joga no navegador. Dá para instalar na tela inicial.", url: `${base}/brazzuca/`, abrir: true },
    ] },
    { titulo: "Vetogoshi", itens: [
      { rotulo: "Vetogoshi para Android", detalhe: "APK do bichinho virtual.", url: `${base}/vetogoshi/android` },
      { rotulo: "Página de download do Vetogoshi", detalhe: "Página curta com o botão.", url: `${base}/vetogoshi`, abrir: true },
    ] },
    { titulo: "Vyntenial", itens: [
      { rotulo: "Vyntenial para Android", detalhe: "APK do controle de gastos com IA.", url: `${base}/vyntem/android` },
      { rotulo: "Vyntenial para Windows", detalhe: "Instalador do Vyntenial.", url: `${base}/vyntem/windows` },
      { rotulo: "Página de download do Vyntenial", detalhe: "Página curta com os dois botões.", url: `${base}/vyntem`, abrir: true },
    ] },
    { titulo: "15 Browser", itens: [
      { rotulo: "15 Browser para Android", detalhe: "APK do navegador (busca e central gamer).", url: `${base}/velox/android` },
      { rotulo: "15 Browser para Windows", detalhe: "Instalador do 15 Browser.", url: `${base}/velox/windows` },
      { rotulo: "15 Browser para Linux (.deb)", detalhe: "Mint, Ubuntu e Debian. Quem já tem o app atualiza por dentro.", url: `${base}/velox/linux` },
      { rotulo: "15 Browser para Linux (AppImage)", detalhe: "Qualquer Linux, sem instalar.", url: `${base}/velox/appimage` },
      { rotulo: "Página de download do 15 Browser", detalhe: "Página curta com os botões de baixar.", url: `${base}/velox`, abrir: true },
    ] },
    { titulo: "DroidNux", itens: [
      { rotulo: "DroidNux para Android (APK)", detalhe: "Instalador guiado do desktop Linux no celular (Termux, Termux:X11 e atalho).", url: "https://github.com/tonysantquees95-code/Droidnux/releases/download/apk-latest/DroidNux.apk" },
      { rotulo: "DroidNux (versões e comando de instalação)", detalhe: "Página do projeto no GitHub, com o README e as versões.", url: "https://github.com/tonysantquees95-code/Droidnux", abrir: true },
    ] },
    { titulo: "Caderninho Roxo MEI", itens: [
      { rotulo: "Caderninho Roxo MEI (web)", detalhe: "Caderno grátis do MEI no navegador: diz se precisa nota, teto de 2027 e fechamento do mês. As vendas ficam só no aparelho de quem usa.", url: `${base}/caderninho/`, abrir: true },
      { rotulo: "Página do Caderninho Roxo MEI", detalhe: "Página de produto no site, boa para mandar a quem é MEI.", url: `${base}/caderninho-roxo-mei.html`, abrir: true },
      { rotulo: "Página de download do Caderninho Roxo MEI", detalhe: "Página curta com as 4 caixinhas (só Web liberada por enquanto).", url: `${base}/caderninho/baixar`, abrir: true },
    ] },
    { titulo: "Fiado com Limite", itens: [
      { rotulo: "Fiado com Limite (web)", detalhe: "Fiado grátis do lojista no navegador: limite por cliente, trava acima do limite e cobrança com Pix e mensagem pronta. Os dados ficam só no aparelho de quem usa.", url: `${base}/fiado/`, abrir: true },
      { rotulo: "Página do Fiado com Limite", detalhe: "Página de produto no site, boa para mandar a quem vende fiado.", url: `${base}/fiado-com-limite.html`, abrir: true },
      { rotulo: "Página de download do Fiado com Limite", detalhe: "Página curta com as 4 caixinhas (só Web liberada por enquanto).", url: `${base}/fiado/baixar`, abrir: true },
    ] },
    { titulo: "Escala Inteligente", itens: [
      { rotulo: "Escala Inteligente (web)", detalhe: "Escala de trabalho no navegador: o coordenador monta e libera com o Vetorial ID, e cada colaborador vê a sua pelo link da equipe. Os dados ficam na conta do coordenador.", url: `${base}/escala/`, abrir: true },
    ] },
    { titulo: "Vetorial Drive", itens: [
      { rotulo: "Vetorial Drive para Android", detalhe: "APK dos seus arquivos na nuvem.", url: `${base}/drive/android` },
      { rotulo: "Página de download do Vetorial Drive", detalhe: "Página curta com o botão de baixar.", url: `${base}/drive`, abrir: true },
    ] },
    { titulo: "Administração", itens: [
      { rotulo: "Painel Dev para Android", detalhe: "APK do painel de administrador.", url: `${base}/paineldev/android` },
      { rotulo: "Painel Dev para Windows", detalhe: "Instalador do painel de administrador.", url: `${base}/paineldev/windows` },
      { rotulo: "Painel Dev (site)", detalhe: "Abre o painel em qualquer navegador e pode ser instalado como app.", url: `${location.origin}${import.meta.env.BASE_URL}`, abrir: true },
    ] },
  ];
  const todos = grupos.flatMap((g) => g.itens);
  const copiar = async (u: string, nome: string) => {
    try { await navigator.clipboard.writeText(u); setMsg(`Link de “${nome}” copiado.`); } catch { setMsg(u); }
  };
  const compartilhar = async (u: string, nome: string) => {
    try { await navigator.share({ title: nome, url: u }); } catch { await copiar(u, nome); }
  };
  const copiarTudo = async () => {
    const texto = todos.map((i) => `${i.rotulo}: ${i.url}`).join("\n");
    try { await navigator.clipboard.writeText(texto); setMsg("Todos os links foram copiados."); } catch { setMsg(texto); }
  };
  return (
    <Cartao titulo="Links e downloads" descricao="Tudo num lugar só: toque para abrir, copiar ou compartilhar." acao={<Botao onClick={() => void copiarTudo()}>Copiar todos</Botao>}>
      <div className="space-y-5">
        {grupos.map((g) => (
          <section key={g.titulo}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-suave">{g.titulo}</h3>
            <div className="space-y-3">
              {g.itens.map((i) => (
                <div key={i.rotulo} className="rounded-xl border border-borda bg-white/3 px-3 py-2">
                  <div className="text-sm">{i.rotulo}</div>
                  <div className="text-xs text-suave">{i.detalhe}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {i.abrir ? <Botao variante="primario" onClick={() => { window.open(i.url, "_blank", "noopener"); }}>Abrir</Botao> : <Botao variante="primario" onClick={() => { window.location.href = i.url; }}>Baixar</Botao>}
                    <Botao onClick={() => void copiar(i.url, i.rotulo)}>Copiar link</Botao>
                    {typeof navigator.share === "function" && <Botao onClick={() => void compartilhar(i.url, i.rotulo)}>Compartilhar</Botao>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
        {msg && <p className="break-all text-xs text-suave" role="status">{msg}</p>}
        <p className="text-xs text-suave">Se um download ainda não aparecer, a primeira versão está sendo gerada. A Mayvis AI web só aparece depois que o servidor for publicado com ela.</p>
      </div>
    </Cartao>
  );
}
