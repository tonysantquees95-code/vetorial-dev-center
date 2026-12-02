// Ilha do Pixo (lógica pura, testada em teste/ilha.test.mjs): a situação mostrada na pílula e o que cada comando faz.
// As regras de situação são as mesmas do widget Android: nunca dizer "tudo certo" com projeto sem leitura.
import type { AlertasDev, Painel, Projeto } from "./api";

export type Humor = "ok" | "rodando" | "falhou" | "dormindo";
export interface Situacao { humor: Humor; titulo: string; detalhe: string; falhas: Projeto[]; rodando: Projeto[] }

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const nomes = (ps: Projeto[]) => ps.map((p) => p.nome).join(", ");

export function situacao(painel: Painel | null): Situacao {
  const ativos = painel?.projetos.filter((p) => p.estadoBuild !== "arquivado") ?? [];
  const falhas = ativos.filter((p) => p.estadoBuild === "falhou");
  const rodando = ativos.filter((p) => p.estadoBuild === "rodando" || p.compilando);
  const semLeitura = ativos.filter((p) => p.aviso || (p.conectado && p.estadoBuild === "desconhecido")).length;
  const de = (humor: Humor, titulo: string, detalhe: string): Situacao => ({ humor, titulo, detalhe, falhas, rodando });
  if (!painel) return de("dormindo", "Sem leitura", "Ainda não li os builds.");
  if (falhas.length) return de("falhou", n(falhas.length, "build falhou", "builds falharam"), nomes(falhas));
  if (rodando.length) return de("rodando", n(rodando.length, "build rodando", "builds rodando"), nomes(rodando));
  if (semLeitura || !ativos.length) return de("dormindo", "Leitura incompleta", semLeitura ? n(semLeitura, "projeto sem resposta", "projetos sem resposta") : "Nenhum projeto lido.");
  return de("ok", "Tudo certo", "Nada falhou nem está rodando.");
}

export interface Resposta { texto: string; ir?: string; acao?: "atualizar" | "marcar-vistos" }
export interface Contexto {
  painel: Painel | null;
  alertas: AlertasDev | null;
  hoje: { titulo: string; detalhe: string }[];
  /** abas do painel, para "abrir cofre" etc. */
  areas: readonly { id: string; rotulo: string }[];
}

const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export const SUGESTOES = ["Situação", "Avisos", "O que tem hoje", "Atualizar"];
const AJUDA = "Sei responder: situação, falhas, rodando, avisos, marcar avisos como vistos, o que tem hoje, atualizar e abrir (nome da área).";

/** Comandos do próprio painel. Nada aqui roda código nem publica: o servidor só tem leitura do GitHub. */
export function responder(entrada: string, c: Contexto): Resposta {
  const t = simples(entrada);
  if (!t) return { texto: AJUDA };
  const abrir = /^(?:abrir|abre|abra|ir para|ir pra|va para|mostrar a aba)(?: (?:o|a|os|as))? (.+)$/.exec(t);
  if (abrir) {
    const alvo = abrir[1]!;
    const area = c.areas.find((a) => simples(a.rotulo) === alvo || a.id === alvo) ?? c.areas.find((a) => alvo.length >= 3 && simples(a.rotulo).startsWith(alvo));
    return area ? { texto: `Abrindo ${area.rotulo}.`, ir: area.id } : { texto: `Não achei a área "${alvo}".` };
  }
  if (/\b(marcar|marca|limpar|limpa)\b.*\bavisos?\b/.test(t)) {
    if (!c.alertas) return { texto: "Ainda não consegui ler os avisos." };
    return c.alertas.novos ? { texto: `Marquei ${n(c.alertas.novos, "aviso", "avisos")} como visto.`, acao: "marcar-vistos" } : { texto: "Não há aviso novo." };
  }
  if (/^(atualizar|atualiza|atualize|recarregar)\b/.test(t)) return { texto: "Lendo tudo de novo.", acao: "atualizar" };
  const s = situacao(c.painel);
  if (/\b(falha|falhas|falhou|falharam|erro de build|quebrou|quebrado)\b/.test(t)) {
    if (!c.painel) return { texto: s.detalhe };
    if (s.falhas.length) return { texto: `Com falha: ${nomes(s.falhas)}.` };
    return { texto: s.humor === "dormindo" ? `Não vi falha, mas a leitura está incompleta: ${s.detalhe}.` : "Nenhum build com falha." };
  }
  if (/\b(rodando|compilando|andamento)\b/.test(t)) {
    if (!c.painel) return { texto: s.detalhe };
    return { texto: s.rodando.length ? `Rodando: ${s.rodando.map((p) => (p.compilando ? `${p.nome} (${p.compilando.percentual}%)` : p.nome)).join(", ")}.` : "Nada compilando agora." };
  }
  if (/\b(situacao|status|builds?|como (?:estao|esta|vai|vao)|tudo certo)\b/.test(t)) return { texto: `${s.titulo}. ${s.detalhe}` };
  if (/\bavisos?\b/.test(t)) {
    if (!c.alertas) return { texto: "Ainda não consegui ler os avisos." };
    const abertos = c.alertas.alertas.filter((a) => a.status !== "resolvido");
    return { texto: abertos.length ? `${n(abertos.length, "aviso em aberto", "avisos em aberto")}: ${abertos.slice(0, 3).map((a) => a.titulo).join("; ")}.` : "Nenhum aviso em aberto." };
  }
  if (/\b(hoje|pendencias?|atencao)\b/.test(t)) return { texto: c.hoje.length ? c.hoje.slice(0, 4).map((i) => `${i.titulo}: ${i.detalhe}`).join("\n") : "Não vi nada pendente." };
  if (/^(ajuda|comandos|help)\b/.test(t)) return { texto: AJUDA };
  return { texto: `Ainda não sei fazer isso. ${AJUDA}` };
}
