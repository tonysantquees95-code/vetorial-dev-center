import { useEffect, useState } from "react";
import { rodandoNoApp } from "@venus/nucleo";
import { ErroApi, PRODUCAO, type Telemetria } from "../api";
import { useApp } from "../estado";
import { useBusca } from "../hooks";
import { AMBIENTES, compacto, haQuanto, nomeDoProvedor, restante } from "../logica";
import { Aviso, Barra, Botao, BotaoConfirmar, Cartao, Carregando, Chave, Selo } from "../ui";
import { Aplicativos } from "./Aplicativos";
import { SeletorDeAmbiente } from "./Ambiente";
import { CartaoPixo } from "./CartaoPixo";
import { FUNDOS, guardarFoto, minhaFoto, useAparencia } from "../aparencia";

interface LeituraLocal { bateria: { nivel: number | null; carregando: boolean; temperatura: null }; hardware: { modelo: string; so: string; ramMb: number | null; nucleos: number | null; armazenamentoLivreMb: number | null; rede: string } }

/** Lê bateria e hardware deste aparelho (APIs do navegador/WebView; o que não existir fica vazio). */
async function lerAparelho(): Promise<LeituraLocal> {
  const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }>; deviceMemory?: number; connection?: { effectiveType?: string }; userAgentData?: { platform?: string } };
  let bat: { level: number; charging: boolean } | null = null;
  try {
    bat = (await nav.getBattery?.()) ?? null;
  } catch {
    bat = null;
  }
  let livre: number | null = null;
  try {
    const e = await navigator.storage?.estimate?.();
    if (e?.quota && e.usage !== undefined) livre = Math.round((e.quota - e.usage) / 1e6);
  } catch {
    livre = null;
  }
  const modelo = /\(([^)]*Android[^)]*)\)/.exec(navigator.userAgent)?.[1]?.split(";").slice(-1)[0]?.trim() ?? navigator.platform ?? "";
  return {
    bateria: { nivel: bat ? Math.round(bat.level * 100) : null, carregando: !!bat?.charging, temperatura: null },
    hardware: { modelo: modelo.slice(0, 60), so: (nav.userAgentData?.platform ?? navigator.platform ?? "").slice(0, 40), ramMb: nav.deviceMemory ? nav.deviceMemory * 1024 : null, nucleos: navigator.hardwareConcurrency ?? null, armazenamentoLivreMb: livre, rede: nav.connection?.effectiveType ?? "" }
  };
}

export function Ajustes() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
      <Aplicativos />
      {rodandoNoApp() && <CartaoPixo />}
      <CartaoAparencia />
      <CartaoAmbiente />
      <CartaoSessao />
      <CartaoSegundoCodigo />
      <CartaoIA />
      <CartaoCache />
      <CartaoEscuta />
      <CartaoHardware />
    </div>
  );
}

function CartaoAparencia() {
  const a = useAparencia();
  const linha = (titulo: string, dica: string, ligado: boolean, mudar: (v: boolean) => void) => (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-white/3 px-3 py-2.5">
      <div className="text-sm">{titulo}<div className="text-xs text-suave">{dica}</div></div>
      <Chave ligado={ligado} rotulo={titulo} aoMudar={mudar} />
    </div>
  );
  const [falha, setFalha] = useState("");
  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setFalha("");
    if (await guardarFoto(arquivo)) a.mudar({ fundo: "foto" });
    else setFalha("Não consegui usar essa foto. Tente outra imagem.");
  }
  const moldura = (marcado: boolean) => `toque flex min-w-0 flex-col gap-1.5 rounded-2xl border-2 p-1.5 text-center text-xs ${marcado ? "border-ciano bg-ciano/15 font-semibold text-ciano" : "border-borda bg-white/5"}`;
  return (
    <Cartao titulo="Aparência" descricao="Vale só neste aparelho. A sua foto não é enviada ao servidor.">
      <div role="radiogroup" aria-label="Imagem de fundo" className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {FUNDOS.map((f) => {
          const marcado = a.fundo === f.id;
          const imagem = f.id === "foto" ? minhaFoto() : f.imagem;
          const miolo = (
            <>
              <span className="flex h-16 items-center justify-center rounded-xl bg-black bg-cover bg-center text-lg" style={imagem ? { backgroundImage: `url("${imagem}")` } : undefined}>{f.id === "foto" && !imagem ? "+" : ""}</span>
              <span>{marcado ? "✓ " : ""}{f.rotulo}</span>
            </>
          );
          return f.id === "foto" ? (
            <label key={f.id} role="radio" aria-checked={marcado} className={`${moldura(marcado)} cursor-pointer focus-within:outline-2 focus-within:outline-ciano`}>
              {miolo}
              <input type="file" accept="image/*" className="sr-only" aria-label="Escolher minha foto de fundo" onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          ) : <button key={f.id} type="button" role="radio" aria-checked={marcado} className={moldura(marcado)} onClick={() => a.mudar({ fundo: f.id })}>{miolo}</button>;
        })}
      </div>
      {falha && <div className="mb-2"><Aviso tom="erro">{falha}</Aviso></div>}
      <div className="space-y-2">
        {linha("Vidro", "Desligue se o computador ficar lento.", a.vidro, (v) => a.mudar({ vidro: v }))}
        {linha("Movimento", "Animações ao tocar e abrir.", a.movimento, (v) => a.mudar({ movimento: v }))}
      </div>
    </Cartao>
  );
}

function CartaoAmbiente() {
  const { g, endereco, salvarUrl } = useApp();
  const { api } = useApp();
  const [h, setH] = useState(g.urls.homologacao);
  const [l, setL] = useState(g.urls.local);
  const [msg, setMsg] = useState<{ tom: "ok" | "erro" | "aviso"; t: string } | null>(null);
  async function testar() {
    setMsg(null);
    try {
      const r = await api.saude();
      setMsg({ tom: r.ms > 1500 ? "aviso" : "ok", t: `Servidor respondeu em ${r.ms} ms.` });
    } catch (e) {
      setMsg({ tom: "erro", t: e instanceof ErroApi ? e.message : "Sem resposta." });
    }
  }
  const salvar = (qual: "homologacao" | "local", v: string) => {
    const e = salvarUrl(qual, v);
    setMsg(e ? { tom: "erro", t: e } : { tom: "ok", t: "Endereço salvo." });
  };
  const campo = "min-h-10 min-w-0 flex-1 rounded-xl border border-borda bg-white/5 px-3 text-sm";
  return (
    <Cartao titulo="Ambiente do servidor" descricao="Troque entre produção, homologação e teste local. Cada ambiente guarda a sua própria sessão de administrador.">
      <SeletorDeAmbiente />
      <div className="mt-3 space-y-3">
        {AMBIENTES.filter((a) => a.id !== "producao").map((a) => (
          <label key={a.id} className="block text-xs text-suave">{a.rotulo} · {a.dica}
            <div className="mt-1 flex gap-2">
              <input className={campo} value={a.id === "homologacao" ? h : l} onChange={(e) => (a.id === "homologacao" ? setH : setL)(e.target.value)} placeholder={a.id === "local" ? "http://10.0.2.2:8787" : "https://homologacao.exemplo.dev"} inputMode="url" autoCapitalize="none" autoCorrect="off" />
              <Botao onClick={() => salvar(a.id as "homologacao" | "local", a.id === "homologacao" ? h : l)}>Salvar</Botao>
            </div>
          </label>
        ))}
        <p className="text-xs text-suave">Produção: <span className="num">{PRODUCAO}</span>{rodandoNoApp() ? " · No emulador, o computador é 10.0.2.2." : ""}</p>
        <div className="flex items-center gap-2"><Botao onClick={testar} disabled={!endereco}>Testar conexão</Botao><span className="num truncate text-xs text-suave">{endereco}</span></div>
        {msg && <Aviso tom={msg.tom}>{msg.t}</Aviso>}
      </div>
    </Cartao>
  );
}

function CartaoSessao() {
  const { email, expira, sair, g } = useApp();
  return (
    <Cartao titulo="Sessão do administrador" descricao="Vetorial ID com permissão de superadministrador. A chave de sessão é assinada pelo servidor e vale 12 horas.">
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-suave">E-mail</dt><dd className="truncate">{email}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-suave">Permissão</dt><dd><Selo tom="ok">superadmin</Selo></dd></div>
        <div className="flex justify-between gap-3"><dt className="text-suave">Expira em</dt><dd className="num">{restante(expira)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-suave">Ambiente</dt><dd>{AMBIENTES.find((a) => a.id === g.ambiente)?.rotulo}</dd></div>
      </dl>
      <div className="mt-4"><Botao variante="perigo" onClick={() => void sair()}>Sair deste aparelho</Botao></div>
    </Cartao>
  );
}

/** Segundo código do Painel Dev (Vetorial Authentique ou outro app autenticador). */
function CartaoSegundoCodigo() {
  const { api, endereco } = useApp();
  const { dado, erro, carregando, recarregar } = useBusca(() => api.segundoCodigo(), null, endereco);
  const [etapa, setEtapa] = useState<"" | "senha" | "qr" | "desligar">("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [qr, setQr] = useState<{ segredo: string; qr: string } | null>(null);
  const [reserva, setReserva] = useState<string[] | null>(null);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const campo = "min-h-11 w-full rounded-xl border border-borda bg-white/5 px-3 text-[15px] placeholder:text-suave/60";
  const base = endereco.replace(/\/+$/, "");
  async function rodar(f: () => Promise<void>) {
    setMsg(""); setOcupado(true);
    try { await f(); } catch (e) { setMsg(e instanceof Error ? e.message : "Não deu certo."); }
    setOcupado(false);
  }
  const limpar = () => { setEtapa(""); setSenha(""); setCodigo(""); setQr(null); };
  if (carregando && !dado) return <Cartao titulo="Segundo código"><Carregando /></Cartao>;
  const ativo = !!dado?.ativo;
  return (
    <Cartao titulo="Segundo código" descricao="Além da senha, o Painel Dev pede o código de 6 números do Vetorial Authentique, ou o toque em \u201cFui eu\u201d no aviso do celular." acao={<Selo tom={ativo ? "ok" : "aviso"}>{ativo ? "Ligado" : "Desligado"}</Selo>}>
      <div className="space-y-3 text-sm">
        {erro && <Aviso tom="erro">{erro}</Aviso>}
        {reserva && (
          <div className="space-y-2 rounded-2xl border border-ok/40 bg-ok/10 p-3">
            <p className="font-medium">Guarde estes 10 códigos reserva fora do celular e fora do GitHub (papel ou gerenciador de senhas).</p>
            <p className="text-xs text-suave">Cada um entra uma vez, se você perder o celular. Eles não aparecem de novo.</p>
            <ul className="num grid grid-cols-2 gap-1.5 text-[15px]">{reserva.map((c) => <li key={c} className="rounded-lg bg-white/5 px-2 py-1 text-center tracking-widest">{c}</li>)}</ul>
            <div className="flex flex-wrap gap-2">
              <Botao onClick={() => void navigator.clipboard?.writeText(reserva.join("\n")).then(() => setMsg("Códigos copiados."))}>Copiar os códigos</Botao>
              <Botao variante="primario" onClick={() => setReserva(null)}>Já guardei</Botao>
            </div>
          </div>
        )}
        {!ativo && etapa === "" && !reserva && (
          <>
            <p className="text-suave">Instale o Vetorial Authentique no celular, entre com o seu Vetorial ID e leia o QR que vai aparecer aqui. Qualquer app autenticador também serve.</p>
            <div className="flex flex-wrap gap-2">
              <Botao variante="primario" onClick={() => setEtapa("senha")}>Ligar o segundo código</Botao>
              <a className="inline-flex min-h-11 items-center rounded-xl border border-borda bg-white/5 px-4 text-sm font-medium" href={`${base}/authentique`} target="_blank" rel="noreferrer">Baixar o Authentique</a>
            </div>
          </>
        )}
        {etapa === "senha" && (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void rodar(async () => { const r = await api.segundoCodigoIniciar(senha); setSenha(""); setQr({ segredo: r.segredo, qr: r.qr }); setEtapa("qr"); }); }}>
            <label className="block"><span className="text-suave">Confirme a senha do Vetorial ID</span>
              <input className={campo} type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></label>
            <div className="flex gap-2"><Botao type="submit" variante="primario" disabled={ocupado}>Continuar</Botao><Botao type="button" onClick={limpar}>Cancelar</Botao></div>
          </form>
        )}
        {etapa === "qr" && qr && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void rodar(async () => { const r = await api.segundoCodigoAtivar(codigo.trim()); limpar(); setReserva(r.reserva); recarregar(); }); }}>
            <p>1. No Authentique, toque em <b>Adicionar</b> e leia este QR.</p>
            <img src={`data:image/svg+xml;base64,${btoa(qr.qr)}`} alt="QR do segundo código" className="mx-auto w-full max-w-[13rem] rounded-2xl bg-white p-2" />
            <details className="text-xs text-suave"><summary className="cursor-pointer">Não dá para ler o QR? Digite a chave</summary><p className="num mt-1 break-all rounded-lg bg-white/5 p-2 text-[13px] tracking-wider text-texto">{qr.segredo.replace(/(.{4})/g, "$1 ").trim()}</p></details>
            <label className="block"><span className="text-suave">2. Digite o código de 6 números que apareceu</span>
              <input className={`${campo} num tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} required /></label>
            <div className="flex gap-2"><Botao type="submit" variante="primario" disabled={ocupado}>Ligar</Botao><Botao type="button" onClick={limpar}>Cancelar</Botao></div>
          </form>
        )}
        {ativo && etapa === "" && !reserva && (
          <>
            <dl className="space-y-2">
              <div className="flex justify-between gap-3"><dt className="text-suave">Ligado desde</dt><dd>{dado?.ativadoEm ? new Date(dado.ativadoEm).toLocaleDateString("pt-BR") : "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-suave">Códigos reserva</dt><dd className="num">{dado?.reservaRestantes ?? 0} de 10</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-suave">Aviso no celular</dt><dd>{dado?.aviso ? <Selo tom="ok">pronto</Selo> : <Selo tom="aviso">falta ligar no servidor</Selo>}</dd></div>
            </dl>
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void rodar(async () => { const r = await api.segundoCodigoReserva(codigo.trim()); setCodigo(""); setReserva(r.reserva); recarregar(); }); }}>
              <label className="block"><span className="text-suave">Código do Authentique (para trocar os códigos reserva)</span>
                <input className={`${campo} num tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={9} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} /></label>
              <div className="flex flex-wrap gap-2">
                <Botao type="submit" disabled={ocupado || !codigo.trim()}>Gerar novos códigos reserva</Botao>
                <Botao type="button" variante="perigo" onClick={() => { setCodigo(""); setEtapa("desligar"); }}>Desligar</Botao>
              </div>
            </form>
          </>
        )}
        {etapa === "desligar" && (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void rodar(async () => { await api.segundoCodigoDesligar(senha, codigo.trim()); limpar(); setMsg("Segundo código desligado. O Painel Dev volta a entrar só com a senha."); recarregar(); }); }}>
            <Aviso tom="aviso">Desligado, quem souber a senha entra no Painel Dev e no cofre de chaves.</Aviso>
            <label className="block"><span className="text-suave">Senha do Vetorial ID</span>
              <input className={campo} type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></label>
            <label className="block"><span className="text-suave">Código do Authentique ou código reserva</span>
              <input className={`${campo} num tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={9} value={codigo} onChange={(e) => setCodigo(e.target.value)} required /></label>
            <div className="flex gap-2"><Botao type="submit" variante="perigo" disabled={ocupado}>Desligar o segundo código</Botao><Botao type="button" onClick={limpar}>Cancelar</Botao></div>
          </form>
        )}
        {msg && <Aviso tom="aviso">{msg}</Aviso>}
      </div>
    </Cartao>
  );
}

function CartaoIA() {
  const { api, endereco } = useApp();
  const { dado, erro, carregando, recarregar } = useBusca(async () => ({ config: await api.config(), ferr: await api.ferramentas() }), 30_000, endereco);
  const [msg, setMsg] = useState("");
  if (carregando && !dado) return <Cartao titulo="Chaves corporativas de IA"><Carregando /></Cartao>;
  async function alternar(id: string, ligar: boolean) {
    setMsg("");
    try {
      await api.definirConfig(`provedor:${id}`, ligar);
      await recarregar();
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
  }
  return (
    <Cartao titulo="Chaves corporativas de IA" descricao="Ligue ou desligue cada provedor. Desligado, ele sai da fila e a reserva assume na hora (o Gemini não tem reserva). As chaves em si ficam só nos segredos do Worker.">
      {(erro || msg) && <div className="mb-2"><Aviso tom="erro">{msg || erro}</Aviso></div>}
      <ul className="space-y-2">
        {dado?.config && Object.entries(dado.config.provedores).map(([id, p]) => {
          const uso = dado.ferr.provedores.find((x) => x.id === id);
          return (
            <li key={id} className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-white/3 px-3 py-2.5">
              <div className="min-w-0">
                <div className="text-sm font-medium">{nomeDoProvedor(id)}</div>
                <div className="num text-xs text-suave">{p.chaveConfigurada ? "chave configurada" : "sem chave no servidor"} · {compacto(uso?.requisicoes24h ?? 0)} req. em 24 h</div>
              </div>
              <Chave ligado={p.ligado} rotulo={`${nomeDoProvedor(id)} ligado`} aoMudar={(v) => void alternar(id, v)} />
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}

function CartaoCache() {
  const { api, endereco } = useApp();
  const { dado, erro, carregando, recarregar } = useBusca(() => api.cache(), 30_000, endereco);
  const [msg, setMsg] = useState<{ tom: "ok" | "erro"; t: string } | null>(null);
  async function limpar() {
    setMsg(null);
    try {
      const r = await api.limparCache();
      setMsg({ tom: "ok", t: r.restam ? `${r.apagadas} entradas apagadas. Ainda há mais: limpe de novo.` : `${r.apagadas} entradas apagadas.` });
      void recarregar();
    } catch (e) {
      setMsg({ tom: "erro", t: e instanceof ErroApi ? e.message : "Não deu certo." });
    }
  }
  return (
    <Cartao titulo="Cache vetorial" descricao="Respostas repetidas das IAs guardadas no KV (exato) e no Vectorize (parecidas). Limpar força respostas novas.">
      {carregando && !dado ? <Carregando /> : erro && !dado ? <Aviso tom="erro">{erro}</Aviso> : dado && (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            <Selo tom={dado.exato ? "ok" : "aviso"}>cache exato: {dado.exato ? "ligado" : "desligado"}</Selo>
            <Selo tom={dado.semantico ? "ok" : "aviso"}>semântico: {dado.semantico ? "ligado" : "desligado"}</Selo>
          </div>
          <div className="mb-1 flex justify-between text-xs text-suave"><span>Respostas vindas do cache (24 h)</span><span className="num">{dado.acertos24h} de {dado.acertos24h + dado.chamadas24h} · {dado.taxa}%</span></div>
          <Barra valor={dado.taxa} rotulo="Taxa de acerto do cache" />
          <div className="mt-4"><BotaoConfirmar rotulo="Limpar cache" confirmacao="Confirmar limpeza" desabilitado={!dado.exato} aoConfirmar={() => void limpar()} /></div>
        </>
      )}
      {msg && <div className="mt-3"><Aviso tom={msg.tom}>{msg.t}</Aviso></div>}
    </Cartao>
  );
}

function CartaoEscuta() {
  const { api, endereco } = useApp();
  const { dado, erro, recarregar } = useBusca(() => api.config(), null, endereco);
  const [msg, setMsg] = useState("");
  async function mudar(v: boolean) {
    setMsg("");
    try {
      await api.definirConfig("escuta_continua", v);
      await recarregar();
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
  }
  return (
    <Cartao titulo="Escuta contínua" descricao="Chave de liberação da escuta em segundo plano da Mayvis AI. Com ela ligada, o Android mostra o indicador de microfone enquanto escuta.">
      {(erro || msg) && <div className="mb-2"><Aviso tom="erro">{msg || erro}</Aviso></div>}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-white/3 px-3 py-2.5">
        <div className="text-sm">Liberar escuta contínua<div className="text-xs text-suave">{dado ? (dado.escutaContinua ? "Liberada para os aparelhos." : "Bloqueada: só escuta com o app aberto.") : "carregando…"}</div></div>
        <Chave ligado={!!dado?.escutaContinua} desabilitado={!dado} rotulo="Escuta contínua" aoMudar={(v) => void mudar(v)} />
      </div>
    </Cartao>
  );
}

function CartaoHardware() {
  const { api, endereco } = useApp();
  const { dado, erro, recarregar } = useBusca(() => api.telemetria(), 60_000, endereco);
  const [local, setLocal] = useState<LeituraLocal | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    void lerAparelho().then(setLocal);
  }, []);
  const vindex = dado?.itens.find((i) => i.origem === "vindex");
  const fresco = vindex && Date.now() - vindex.atualizado < 30 * 60_000;
  async function enviar() {
    if (!local) return;
    setMsg("");
    try {
      await api.enviarTelemetria(local);
      setMsg("Leitura enviada ao servidor.");
      void recarregar();
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
  }
  return (
    <Cartao titulo="Bateria e hardware" descricao="Os dados do Vlop Clean chegam pelo servidor quando ele envia a telemetria. Enquanto isso, aparece a leitura deste aparelho.">
      {erro && <div className="mb-2"><Aviso>{erro}</Aviso></div>}
      {fresco && vindex ? <Leitura titulo="Vlop Clean" t={vindex} /> : <p className="mb-3 text-xs text-aviso">{vindex ? `Última leitura do Vlop Clean ${haQuanto(vindex.atualizado)}.` : "O Vlop Clean ainda não enviou telemetria."}</p>}
      {!fresco && vindex && <Leitura titulo="Vlop Clean (antiga)" t={vindex} />}
      {local && <Leitura titulo="Este aparelho" t={{ origem: "dev", atualizado: Date.now(), ...local }} />}
      <div className="mt-3 flex flex-wrap items-center gap-2"><Botao onClick={() => void enviar()} disabled={!local}>Enviar leitura ao servidor</Botao>{msg && <span className="text-xs text-suave" role="status">{msg}</span>}</div>
    </Cartao>
  );
}

function Leitura({ titulo, t }: { titulo: string; t: Telemetria }) {
  const n = t.bateria.nivel;
  return (
    <div className="mb-3 rounded-xl border border-borda bg-white/3 p-3">
      <div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium">{titulo}</span><span className="text-xs text-suave">{haQuanto(t.atualizado)}</span></div>
      {n !== null ? (
        <div className="mb-2"><div className="mb-1 flex justify-between text-xs text-suave"><span>Bateria{t.bateria.carregando ? " · carregando" : ""}</span><span className="num">{n}%</span></div><Barra valor={n} tom={n <= 15 && !t.bateria.carregando ? "erro" : n <= 30 ? "aviso" : "ok"} rotulo="Bateria" /></div>
      ) : <p className="mb-2 text-xs text-suave">Bateria: sem leitura neste navegador.</p>}
      <div className="flex flex-wrap gap-1.5 text-xs">
        {t.hardware.modelo && <Selo>{t.hardware.modelo}</Selo>}
        {t.hardware.so && <Selo>{t.hardware.so}</Selo>}
        {t.hardware.nucleos ? <Selo>{t.hardware.nucleos} núcleos</Selo> : null}
        {t.hardware.ramMb ? <Selo>~{Math.round(t.hardware.ramMb / 1024)} GB de RAM</Selo> : null}
        {t.hardware.armazenamentoLivreMb ? <Selo>{compacto(t.hardware.armazenamentoLivreMb)} MB livres</Selo> : null}
        {t.hardware.rede && <Selo>rede {t.hardware.rede}</Selo>}
        {t.bateria.temperatura !== null && <Selo>{t.bateria.temperatura} °C</Selo>}
      </div>
    </div>
  );
}
