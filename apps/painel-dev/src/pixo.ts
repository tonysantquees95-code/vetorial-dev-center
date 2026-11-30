// Widget do Pixo no Android: ponte com a parte nativa (android-widget/). No navegador e no Windows nada disto aparece.
import { registerPlugin } from "@capacitor/core";
import type { Cliente } from "./api";

export interface SituacaoDoPixo { widgets: number; podeFixar: boolean; animado: boolean; demo: string; temChave: boolean; expira: number; lidoEm: number }
interface PluginDoPixo {
  situacao(): Promise<SituacaoDoPixo>;
  configurar(d: { url: string; chave: string; expira: number }): Promise<void>;
  desligar(): Promise<{ chave: string }>;
  definir(d: { animado?: boolean; demo?: string }): Promise<void>;
  atualizar(): Promise<void>;
  fixar(): Promise<{ pediu: boolean }>;
  destino(): Promise<{ aba: string }>;
}
export const Pixo = registerPlugin<PluginDoPixo>("Pixo");

export const RENOVAR_ANTES_MS = 15 * 86_400_000;
export const precisaDeChave = (s: Pick<SituacaoDoPixo, "temChave" | "expira">, agora = Date.now()) => !s.temChave || s.expira - agora < RENOVAR_ANTES_MS;

/** Com o painel aberto e logado em produção: cria ou renova a chave do widget. `querendo` vale para quem vai adicionar o widget agora. */
export async function ligarWidget(api: Cliente, url: string, querendo = false) {
  const s = await Pixo.situacao();
  if ((!s.widgets && !querendo) || !url.startsWith("https://")) return;
  if (precisaDeChave(s)) {
    const nova = await api.criarChaveDoWidget();
    await Pixo.configurar({ url, ...nova });
  } else if (s.widgets) await Pixo.atualizar();
}

/** Antes de sair: apaga a chave no aparelho e no servidor. Nunca impede a saída. */
export async function desligarWidget(api: Cliente) {
  try {
    const { chave } = await Pixo.desligar();
    if (chave) await api.apagarChaveDoWidget(chave);
  } catch { /* sem internet: a chave já saiu do aparelho e vence sozinha */ }
}
