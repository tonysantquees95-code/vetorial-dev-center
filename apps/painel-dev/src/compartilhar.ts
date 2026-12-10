// "Compartilhar" do Android: o app aparece como "Enviar ao DeepNux" na lista de compartilhar e o que a pessoa mandar
// (texto, link, foto, arquivo) segue direto para a Caixa de entrada. A parte nativa fica em android-widget/.
// No navegador e no Windows nada disto existe; a aba "Enviar ao DeepNux" continua valendo.
import { registerPlugin } from "@capacitor/core";

export interface ArquivoCompartilhado { indice: number; nome: string; mime: string; tamanho: number }
export interface Compartilhado { texto: string; assunto: string; arquivos: ArquivoCompartilhado[] }
interface PluginCompartilhar {
  pegar(): Promise<Partial<Compartilhado>>;
  ler(d: { indice: number; inicio: number; tamanho: number }): Promise<{ dados: string; lidos: number }>;
  limpar(): Promise<void>;
}
export const Compartilhar = registerPlugin<PluginCompartilhar>("Compartilhar");

export const PEDACO_DA_LEITURA = 768 * 1024;

export const temAlgo = (c: Partial<Compartilhado> | undefined): c is Compartilhado => !!c && (!!c.texto?.trim() || !!c.assunto?.trim() || (c.arquivos?.length ?? 0) > 0);

export function dePedaco(base64: string): Uint8Array {
  const bin = atob(base64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}

/** Lê o arquivo compartilhado inteiro, em pedaços, sem deixar a ponte do app pesada. */
export async function lerArquivo(a: ArquivoCompartilhado): Promise<Uint8Array> {
  const todo = new Uint8Array(a.tamanho);
  let pos = 0;
  while (pos < a.tamanho) {
    const r = await Compartilhar.ler({ indice: a.indice, inicio: pos, tamanho: Math.min(PEDACO_DA_LEITURA, a.tamanho - pos) });
    const p = dePedaco(r.dados);
    if (!p.length) break;
    todo.set(p, pos);
    pos += p.length;
  }
  return pos === a.tamanho ? todo : todo.subarray(0, pos);
}
