// Pendências do painel (lógica pura, testada em teste/resumo.test.mjs). Os contadores do menu,
// os cartões "Precisa de atenção" e a lista "Hoje" saem todos daqui, para nunca mostrarem números diferentes.
import type { Feedback, Painel, ResumoDeAssinaturas, Usuarios } from "./api";

export type AreaComPendencia = "projetos" | "feedback" | "assinaturas" | "usuarios";
export interface Pendencia { area: AreaComPendencia; n: number | null; rotulo: string; nota: string; grave: boolean }
export interface ItemDeHoje { area: AreaComPendencia; titulo: string; detalhe: string }
export interface Fontes { painel: Painel | null; feedback: Feedback | null; assinaturas: ResumoDeAssinaturas | null; usuarios: Usuarios | null }

const diaBR = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export const buildsComFalha = (p: Painel) => p.projetos.filter((x) => x.estadoBuild === "falhou");

/** Mensagens de pós-venda marcadas para o dia de hoje (o painel não sabe se já foram enviadas). */
export function mensagensDeHoje(u: Usuarios, agora = Date.now()) {
  const hoje = diaBR(agora);
  return u.usuarios.flatMap((x) => (x.situacao === "cortesia" ? x.liberacao?.mensagens ?? [] : []).filter((m) => diaBR(m.quando) === hoje).map((m) => ({ quem: x.nome || x.email, rotulo: m.rotulo })));
}

/** n = null quer dizer "ainda sem leitura": nunca mostrar como zero. */
export function pendencias(f: Fontes, agora = Date.now()): Pendencia[] {
  const falhas = f.painel ? buildsComFalha(f.painel) : null;
  // um projeto que não deu para ler no GitHub deixa a contagem incerta
  const incerto = !!f.painel && !falhas?.length && f.painel.projetos.some((p) => p.aviso);
  const nb = falhas && !incerto ? falhas.length : null;
  const novos = f.feedback ? f.feedback.relatos.filter((r) => r.status === "novo") : null;
  const nf = f.feedback ? f.feedback.resumo.novos : null;
  const erros = novos?.filter((r) => r.tipo === "problema").length ?? 0;
  const na = f.assinaturas ? f.assinaturas.vencendoEm7 : null;
  const nu = f.usuarios ? mensagensDeHoje(f.usuarios, agora).length : null;
  const sem = "Sem leitura agora";
  return [
    { area: "projetos", n: nb, rotulo: plural(nb ?? 0, "Build com falha", "Builds com falha"), nota: nb === null ? sem : nb ? falhas!.map((p) => p.nome).join(", ") : "Nenhuma falha", grave: !!nb },
    { area: "feedback", n: nf, rotulo: plural(nf ?? 0, "Feedback novo", "Feedbacks novos"), nota: nf === null ? sem : !nf ? "Tudo visto" : erros ? `${erros} ${plural(erros, "erro", "erros")} entre eles` : "Ver o que chegou", grave: erros > 0 },
    { area: "assinaturas", n: na, rotulo: plural(na ?? 0, "Plano vencendo", "Planos vencendo"), nota: na === null ? sem : "Nos próximos 7 dias", grave: false },
    { area: "usuarios", n: nu, rotulo: "Pós-venda hoje", nota: nu === null ? sem : nu ? plural(nu, "Mensagem com data de hoje", "Mensagens com data de hoje") : "Nada para hoje", grave: false }
  ];
}

export function itensDeHoje(f: Fontes, agora = Date.now()): ItemDeHoje[] {
  const itens: ItemDeHoje[] = [];
  if (f.painel) for (const p of buildsComFalha(f.painel)) itens.push({ area: "projetos", titulo: "Ver o build que falhou", detalhe: p.nome });
  if (f.feedback) for (const r of f.feedback.relatos.filter((x) => x.status === "novo" && x.tipo === "problema").slice(0, 3)) itens.push({ area: "feedback", titulo: "Ler o erro novo", detalhe: `${f.feedback.apps[r.app] ?? r.app}: ${r.texto.slice(0, 60)}${r.texto.length > 60 ? "…" : ""}` });
  if (f.usuarios) for (const m of mensagensDeHoje(f.usuarios, agora)) itens.push({ area: "usuarios", titulo: "Mensagem de pós-venda", detalhe: `${m.quem} · ${m.rotulo}` });
  const v = f.assinaturas?.vencendoEm7 ?? 0;
  if (v) itens.push({ area: "assinaturas", titulo: plural(v, "Acompanhar plano vencendo", "Acompanhar planos vencendo"), detalhe: `${v} nos próximos 7 dias` });
  return itens;
}
