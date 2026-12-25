import { useEffect, useState, type FormEvent } from "react";
import { ErroApi } from "../api";
import { useApp } from "../estado";
import { Aviso, Botao, Cartao } from "../ui";
import { Aplicativos } from "./Aplicativos";
import { SeletorDeAmbiente } from "./Ambiente";

interface Escolha { tipo: "encerrar" | "remover"; itens: { id: string; titulo: string }[]; aprovacao?: { pedido: string; chave: string } }
/** Segundo código ligado: a entrada espera o código do Authentique ou o "Fui eu" no celular. */
interface Espera { pedido: string; chave: string; expira: number; avisados: number }

/** Entrada do administrador: Vetorial ID (só o e-mail corporativo passa) e, na primeira vez, o convite do servidor. */
export function Login() {
  const { api, iniciar, dispositivo } = useApp();
  // "Primeiro acesso" não fica exposto na tela de login: só aparece com ?primeiro-acesso no endereço
  // (o convite do servidor continua sendo exigido; isto só tira o alvo da vitrine).
  const mostrarPrimeiro = typeof location !== "undefined" && new URLSearchParams(location.search).has("primeiro-acesso");
  const [primeiro, setPrimeiro] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [convite, setConvite] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [espera, setEspera] = useState<Espera | null>(null);
  const [codigo, setCodigo] = useState("");

  async function enviar(extra: { encerrar?: string; remover?: string; codigo?: string; pedido?: string; chave?: string } = {}) {
    setErro("");
    if (primeiro && senha !== senha2) return setErro("As senhas não são iguais.");
    setOcupado(true);
    const comCodigo = espera && codigo.trim() && !extra.pedido ? { ...extra, codigo: codigo.trim() } : extra;
    try {
      const s = primeiro ? await api.primeiroAcesso(senha, convite.trim(), dispositivo()) : await api.entrar(email.trim(), senha, dispositivo(), comCodigo);
      setEspera(null);
      iniciar(s);
    } catch (e) {
      const aprovacao = e instanceof ErroApi && e.dados.pedido && e.dados.chave && e.codigo !== "precisa_codigo" ? { pedido: e.dados.pedido, chave: e.dados.chave } : undefined;
      if (e instanceof ErroApi && e.codigo === "precisa_codigo") {
        setEspera({ pedido: e.dados.pedido, chave: e.dados.chave, expira: e.dados.expira, avisados: e.dados.avisados ?? 0 });
        setCodigo("");
      } else if (e instanceof ErroApi && e.codigo === "limite_simultaneo") {
        setEscolha({ tipo: "encerrar", aprovacao, itens: (e.dados.ativas ?? []).map((a: any) => ({ id: a.sessao, titulo: `${a.nome} (${a.plataforma})` })) });
      } else if (e instanceof ErroApi && e.codigo === "limite_dispositivos") {
        setEscolha({ tipo: "remover", aprovacao, itens: (e.dados.dispositivos ?? []).map((d: any) => ({ id: d.id, titulo: `${d.nome} (${d.plataforma})` })) });
      } else {
        if (e instanceof ErroApi && e.codigo === "aprovacao_invalida") setEspera(null);
        setErro(e instanceof Error ? e.message : "Não deu certo.");
      }
    }
    setOcupado(false);
  }

  // "Fui eu" no Authentique: o painel pergunta a cada 2,5 s se a aprovação chegou (enquanto nada foi digitado)
  useEffect(() => {
    if (!espera || codigo.trim()) return;
    let parar = false;
    const t = setInterval(async () => {
      if (parar || Date.now() > espera.expira) { clearInterval(t); return; }
      try {
        const s = await api.situacaoDaEntrada(espera.pedido, espera.chave);
        if (s.estado === "aprovado") { parar = true; clearInterval(t); void enviar({ pedido: espera.pedido, chave: espera.chave }); }
        else if (s.estado === "negado") { parar = true; clearInterval(t); setEspera(null); setErro("Entrada negada no Vetorial Authentique. Se não foi você, troque a senha do Vetorial ID agora."); }
        else if (s.estado === "vencido") { parar = true; clearInterval(t); }
      } catch { /* sem rede: tenta de novo na próxima volta */ }
    }, 2500);
    return () => { parar = true; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [espera, codigo]);
  const aoEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    void enviar();
  };
  const campo = "min-h-11 w-full rounded-xl border border-borda bg-white/5 px-3 text-[15px] placeholder:text-suave/60";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="text-center">
        <img src={`${import.meta.env.BASE_URL}icons/logo-vetorial.png`} alt="Vetorial Tech: sempre um passo à frente" className="mx-auto w-full max-w-[10rem]" />
        <h1 className="mt-3 text-2xl font-semibold">Painel Dev</h1>
        <p className="text-sm text-suave">Vetorial Tech · acesso do administrador</p>
      </div>
      <SeletorDeAmbiente compacto />
      {escolha ? (
        <Cartao titulo={escolha.tipo === "encerrar" ? "Limite de 2 aparelhos ao mesmo tempo" : "Limite de 3 aparelhos vinculados"} descricao={escolha.tipo === "encerrar" ? "Encerre uma sessão para entrar neste aparelho." : "Remova um aparelho para vincular este."}>
          <div className="space-y-2">
            {escolha.itens.map((i) => (
              <Botao key={i.id} className="w-full justify-between" onClick={() => { const e = escolha; setEscolha(null); void enviar({ ...(e.aprovacao ?? {}), ...(e.tipo === "encerrar" ? { encerrar: i.id } : { remover: i.id }) }); }}>
                <span>{i.titulo}</span>
                <span className="text-xs text-suave">{escolha.tipo === "encerrar" ? "encerrar" : "remover"}</span>
              </Botao>
            ))}
            <Botao className="w-full" onClick={() => setEscolha(null)}>Cancelar</Botao>
          </div>
        </Cartao>
      ) : (
        <Cartao>
          <form onSubmit={aoEnviar} className="space-y-3" aria-label={primeiro ? "Primeiro acesso" : "Entrar"}>
            {!primeiro && (
              <label className="block text-sm">
                <span className="text-suave">E-mail do Vetorial ID</span>
                <input className={campo} type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </label>
            )}
            {primeiro && (
              <label className="block text-sm">
                <span className="text-suave">Convite do servidor</span>
                <input className={campo} type="text" autoComplete="off" autoCapitalize="none" value={convite} onChange={(e) => setConvite(e.target.value)} required />
              </label>
            )}
            <div className="block text-sm">
              <label htmlFor="vetorial-id-senha" className="text-suave">{primeiro ? "Crie uma senha (8 caracteres ou mais)" : "Senha"}</label>
              <div className="flex gap-2">
                <input id="vetorial-id-senha" className={`${campo} min-w-0 flex-1`} type={mostrarSenha ? "text" : "password"} autoComplete={primeiro ? "new-password" : "current-password"} placeholder="Sua senha do Vetorial ID" minLength={primeiro ? 8 : 1} value={senha} onChange={(e) => setSenha(e.target.value)} required />
                <button type="button" aria-pressed={mostrarSenha} onClick={() => setMostrarSenha((v) => !v)} className="min-h-11 shrink-0 rounded-xl border border-borda bg-white/5 px-3 text-sm font-medium">{mostrarSenha ? "Ocultar" : "Mostrar"}</button>
              </div>
            </div>
            {primeiro && (
              <label className="block text-sm">
                <span className="text-suave">Repita a senha</span>
                <input className={campo} type={mostrarSenha ? "text" : "password"} autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} required />
              </label>
            )}
            {espera && !primeiro && (
              <div className="space-y-2 rounded-2xl border border-ciano/40 bg-ciano/10 p-3">
                <div className="flex items-start gap-2.5">
                  <img src={`${import.meta.env.BASE_URL}icons/authentique.svg`} alt="" className="mt-0.5 h-8 w-8 shrink-0" />
                  <p className="text-sm">{espera.avisados > 0 ? "Toque em \u201cFui eu\u201d no aviso do Vetorial Authentique ou digite o código que está no app." : "Digite o código de 6 números do Vetorial Authentique."}</p>
                </div>
                <label className="block text-sm">
                  <span className="text-suave">Código do Authentique</span>
                  <input className={`${campo} num tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={9} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
                </label>
                <p className="text-xs text-suave">Sem o celular? Use um dos códigos reserva (como abcd-efgh).</p>
              </div>
            )}
            {erro && <Aviso tom="erro">{erro}</Aviso>}
            <Botao type="submit" variante="primario" className="w-full" disabled={ocupado || (!!espera && !primeiro && !codigo.trim())}>{ocupado ? "Aguarde…" : primeiro ? "Criar acesso do administrador" : espera ? "Confirmar código" : "Entrar"}</Botao>
          </form>
          {(mostrarPrimeiro || primeiro) && (
            <button type="button" className="mt-3 w-full text-center text-sm text-ciano underline-offset-2 hover:underline" onClick={() => { setPrimeiro(!primeiro); setErro(""); }}>
              {primeiro ? "Já tenho acesso" : "Primeiro acesso (tenho o convite)"}
            </button>
          )}
        </Cartao>
      )}
      <Aplicativos />
      <p className="text-center text-xs text-suave">Só a conta administrativa da Vetorial Tech entra aqui. A sessão dura 12 horas e conta nas regras de 3 aparelhos e 2 ativos.</p>
    </main>
  );
}

