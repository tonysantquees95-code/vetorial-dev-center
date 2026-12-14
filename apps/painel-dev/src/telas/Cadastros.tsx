import { useState } from "react";
import { useApp } from "../estado";
import { useBusca } from "../hooks";
import { nomeDaOrigem, origensOrdenadas, taxaEmTexto } from "../logica";
import { Aviso, Cartao, Carregando, GraficoLinhas, Indicador, Vazio } from "../ui";

const PERIODOS = [{ dias: 7, rotulo: "7 dias" }, { dias: 14, rotulo: "14 dias" }, { dias: 30, rotulo: "30 dias" }] as const;
const COR_ENTRADAS = "#22d3ee";
const COR_CADASTROS = "#34d399";

/** Funil de cadastro: de onde as pessoas chegam ao site e quantas criam conta. Só números somados, sem dado de pessoa. */
export function Cadastros() {
  const { api, endereco } = useApp();
  const [dias, setDias] = useState<number>(7);
  const { dado, erro, carregando } = useBusca(() => api.funil(dias), 60_000, `${endereco}|${dias}`);
  if (carregando && !dado) return <Carregando />;
  if (!dado) return <Aviso tom="erro">{erro || "Sem dados."}</Aviso>;
  const origens = origensOrdenadas(dado.origens);
  const maior = Math.max(1, ...origens.map((o) => Math.max(o.entradas, o.cadastros)));
  const hoje = dado.serie?.[dado.serie.length - 1];
  return (
    <div className="space-y-4">
      {erro && <Aviso tom="aviso">{erro} Mostrando os últimos números que chegaram.</Aviso>}
      <div role="radiogroup" aria-label="Período" className="flex flex-wrap gap-2">
        {PERIODOS.map((p) => (
          <button key={p.dias} type="button" role="radio" aria-checked={dias === p.dias} onClick={() => setDias(p.dias)}
            className={`toque flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition ${dias === p.dias ? "border-ciano bg-ciano/15 text-ciano" : "border-borda text-suave hover:bg-white/5"}`}>
            {dias === p.dias && <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
            {p.rotulo}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Indicador rotulo="Entraram no site" valor={String(dado.entradas)} detalhe={hoje ? `hoje: ${hoje.entradas}` : `em ${dado.dias} dias`} serie={dado.serie?.map((s) => s.entradas)} />
        <Indicador rotulo="Cadastros" valor={String(dado.cadastros)} detalhe={hoje ? `hoje: ${hoje.cadastros}` : `em ${dado.dias} dias`} tom="ok" serie={dado.serie?.map((s) => s.cadastros)} />
        <Indicador rotulo="Taxa de cadastro" valor={taxaEmTexto(dado.taxa)} detalhe="cadastros a cada 100 entradas" />
        <Indicador rotulo="Pagamentos" valor={String(dado.pagamentos)} detalhe={`confirmados em ${dado.dias} dias`} tom={dado.pagamentos ? "ok" : "neutro"} />
      </div>
      <Cartao titulo="Por dia" descricao="Entradas no site e cadastros de cada dia, somando todas as origens.">
        {dado.serie && dado.serie.length > 1 ? (
          <GraficoLinhas dias={dado.serie.map((s) => s.dia)} series={[{ nome: "Entradas", cor: COR_ENTRADAS, valores: dado.serie.map((s) => s.entradas) }, { nome: "Cadastros", cor: COR_CADASTROS, valores: dado.serie.map((s) => s.cadastros) }]} descricao="Entradas e cadastros por dia" />
        ) : <Vazio>O gráfico por dia aparece assim que o servidor for atualizado.</Vazio>}
      </Cartao>
      <Cartao titulo="Por origem" descricao="De onde as pessoas vieram e quantas criaram conta. A origem vem do link (utm_source) ou do site que mandou a pessoa.">
        {origens.length === 0 ? <Vazio>Ainda ninguém entrou neste período. O contador começou em 14/12/2026.</Vazio> : (
          <ul className="divide-y divide-borda/60">
            {origens.map((o) => (
              <li key={o.origem} className="py-3">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">{nomeDaOrigem(o.origem)}</span>
                  <span className="num flex-none text-xs text-suave">{o.origem === "app" ? "cadastro feito no app" : `taxa ${taxaEmTexto(o.taxa)}`}</span>
                </div>
                <div className="mt-2 grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-x-2 gap-y-1.5 text-xs">
                  <span className="text-suave">Entradas</span>
                  <span className="h-2 overflow-hidden rounded-full bg-white/8"><span className="block h-full rounded-full" style={{ width: `${(o.entradas / maior) * 100}%`, background: COR_ENTRADAS }} /></span>
                  <span className="num text-right font-semibold">{o.entradas}</span>
                  <span className="text-suave">Cadastros</span>
                  <span className="h-2 overflow-hidden rounded-full bg-white/8"><span className="block h-full rounded-full" style={{ width: `${(o.cadastros / maior) * 100}%`, background: COR_CADASTROS }} /></span>
                  <span className="num text-right font-semibold">{o.cadastros}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      <p className="px-1 text-xs text-suave">Só números somados por dia e por origem. Não guardamos e-mail, IP, conta nem cookie.</p>
    </div>
  );
}
