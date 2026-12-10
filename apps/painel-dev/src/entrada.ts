// Enviar ao DeepNux: manda texto, link e arquivos para a Caixa de entrada do servidor (rotas /entrada, só a conta do dono).
// O login do Painel Dev já é uma sessão do Vetorial ID do administrador, então serve nessas rotas.
import type { Cliente } from "./api";

export const MAX_ARQUIVO = 25 * 1024 ** 2;
export type TipoDeItem = "texto" | "link" | "arquivo";
export interface ItemDaCaixa { id: string; nome: string; tipo: TipoDeItem; bytes: number; criado: number }
export interface ListaDaCaixa { itens: ItemDaCaixa[]; usado: number; cota: number; maxArquivo: number; parte: number }

export const ehLink = (t: string) => /^https?:\/\/\S+$/.test(t.trim());

/** Junta o assunto e o texto de um compartilhamento sem repetir (muitos apps mandam o mesmo texto nos dois). */
export function textoDoCompartilhado(assunto: string, texto: string): string {
  const a = assunto.trim(), t = texto.trim();
  if (!a) return t;
  if (!t || t.includes(a)) return t || a;
  return `${a}\n${t}`;
}

/** Nome e tipo com que um texto cai na Caixa de entrada. */
export function dadosDoTexto(texto: string): { nome: string; tipo: TipoDeItem; bytes: Uint8Array } {
  const t = texto.trim();
  const link = ehLink(t);
  return { nome: link ? "link.txt" : "texto.txt", tipo: link ? "link" : "texto", bytes: new TextEncoder().encode(t) };
}

export const numeroDePartes = (total: number, parte: number) => Math.max(1, Math.ceil(total / Math.max(1, parte)));

export class ErroDeEnvio extends Error {}

/** Cria o item, manda as partes e conclui. Devolve o nome enviado. */
export async function enviarItem(api: Cliente, nome: string, tipo: TipoDeItem, dados: Uint8Array, progresso?: (feitas: number, total: number) => void): Promise<string> {
  if (!dados.length) throw new ErroDeEnvio(`${nome}: está vazio.`);
  if (dados.length > MAX_ARQUIVO) throw new ErroDeEnvio(`${nome}: passa de 25 MB.`);
  const item = await api.entradaCriar(nome, tipo, dados.length);
  const total = numeroDePartes(dados.length, item.parte);
  for (let n = 1; n <= total; n++) {
    progresso?.(n, total);
    await api.entradaParte(item.id, n, dados.subarray((n - 1) * item.parte, Math.min(dados.length, n * item.parte)));
  }
  await api.entradaConcluir(item.id);
  window.dispatchEvent(new Event("entrada-mudou"));
  return nome;
}
