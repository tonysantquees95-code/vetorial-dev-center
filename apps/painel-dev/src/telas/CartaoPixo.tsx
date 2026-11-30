import { useCallback, useEffect, useState } from "react";
import { ErroApi } from "../api";
import { useApp } from "../estado";
import { ligarWidget, Pixo, type SituacaoDoPixo } from "../pixo";
import { Aviso, Botao, Cartao, Carregando } from "../ui";

const TESTES = [
  { id: "", rotulo: "Ao vivo" }, { id: "ok", rotulo: "Passou" }, { id: "rodando", rotulo: "Rodando" },
  { id: "falhou", rotulo: "Falhou" }, { id: "pc", rotulo: "PC ligado" }, { id: "dormindo", rotulo: "PC desligado" }
];
const MOVIMENTO = [{ id: true, rotulo: "Animado" }, { id: false, rotulo: "Parado" }];
const opcao = (marcado: boolean) => `toque min-h-11 min-w-0 rounded-xl border-2 px-2 text-sm ${marcado ? "border-ciano bg-ciano/15 font-semibold text-ciano" : "border-borda bg-white/5"}`;

export function CartaoPixo() {
  const { api, endereco, g } = useApp();
  const [s, setS] = useState<SituacaoDoPixo | null>(null);
  const [msg, setMsg] = useState<{ tom: "ok" | "erro" | "aviso"; t: string } | null>(null);
  const ler = useCallback(async () => {
    try { setS(await Pixo.situacao()); }
    catch { setMsg({ tom: "erro", t: "Este APK não tem o widget do Pixo. Atualize o Painel Dev." }); }
  }, []);
  useEffect(() => {
    void ler();
    const voltar = () => { if (document.visibilityState === "visible") void ler(); };
    document.addEventListener("visibilitychange", voltar);
    return () => document.removeEventListener("visibilitychange", voltar);
  }, [ler]);
  const producao = g.ambiente === "producao";
  async function fazer(acao: () => Promise<unknown>) {
    setMsg(null);
    try { await acao(); }
    catch (e) { setMsg({ tom: "erro", t: e instanceof ErroApi ? e.message : "Não deu certo." }); }
    await ler();
  }
  const adicionar = () => fazer(async () => {
    await ligarWidget(api, endereco, producao);
    const r = await Pixo.fixar();
    setMsg(r.pediu ? { tom: "ok", t: "Confirme na janela do Android para colocar o Pixo na tela inicial." }
      : { tom: "aviso", t: "Sua tela inicial não aceita pelo botão: segure um espaço vazio dela, toque em Widgets e escolha Vetorial Dev › Pixo." });
  });
  return (
    <Cartao titulo="Pixo na tela inicial" descricao="Widget de teste. Ele confere os builds a cada 15 minutos, mais ou menos (o Android pode atrasar), e quando você toca em Atualizar. Ainda não avisa na hora e ainda não recebe o estado do PC.">
      {!s ? (msg ? <Aviso tom={msg.tom}>{msg.t}</Aviso> : <Carregando />) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Botao onClick={() => void adicionar()}>Adicionar à tela inicial</Botao>
            <span className="text-xs text-suave" role="status">{s.widgets ? `${s.widgets} na tela inicial` : "Ainda não está na tela inicial"}</span>
          </div>
          <div>
            <p id="pixo-mov" className="mb-2 text-sm">Pixo no widget</p>
            <div role="radiogroup" aria-labelledby="pixo-mov" className="grid grid-cols-2 gap-2.5">
              {MOVIMENTO.map((m) => <button key={m.rotulo} type="button" role="radio" aria-checked={s.animado === m.id} className={opcao(s.animado === m.id)} onClick={() => void fazer(() => Pixo.definir({ animado: m.id }))}>{s.animado === m.id ? "✓ " : ""}{m.rotulo}</button>)}
            </div>
          </div>
          <div>
            <p id="pixo-teste" className="mb-2 text-sm">Testar as situações no widget</p>
            <div role="radiogroup" aria-labelledby="pixo-teste" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TESTES.map((t) => <button key={t.id} type="button" role="radio" aria-checked={s.demo === t.id} className={opcao(s.demo === t.id)} onClick={() => void fazer(() => Pixo.definir({ demo: t.id }))}>{s.demo === t.id ? "✓ " : ""}{t.rotulo}</button>)}
            </div>
            <p className="mt-2 text-xs text-suave">“Ao vivo” mostra os builds de verdade. As outras opções são só de teste e saem quando você toca em Atualizar no widget.</p>
          </div>
          {!producao && <Aviso tom="aviso">O widget usa só o ambiente de produção.</Aviso>}
          {msg && <Aviso tom={msg.tom}>{msg.t}</Aviso>}
        </div>
      )}
    </Cartao>
  );
}
