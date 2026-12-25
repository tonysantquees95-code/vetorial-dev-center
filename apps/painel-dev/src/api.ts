import { URL_API, rodandoNoApp } from "@venus/nucleo";
import { ehAmbiente, normalizarUrl, urlDoAmbiente, URLS_PADRAO, type Ambiente, type UrlsSalvas } from "./logica";
import type { ListaDaCaixa } from "./entrada";

export class ErroApi extends Error {
  constructor(
    public status: number,
    public codigo: string,
    mensagem: string,
    public dados: Record<string, any> = {}
  ) {
    super(mensagem);
  }
}

// ------------------------------------------------------------------ respostas do servidor
export interface Fase { id: string; projeto: string; titulo: string; progresso: number; status: string; ordem: number }
export interface Build { workflow: string; estado: string; resultado: string | null; numero: number; commit: string; quando: number; url: string }
export interface ApkInfo { app: string; rotulo: string; versao: { numero: number; tag: string; pagina: string; tamanho: number; publicado: number } | null; baixar: string | null }
export interface Metricas { arquivos: number; linhas: number; linguagens: { nome: string; arquivos: number; linhas: number }[]; pastas?: { nome: string; arquivos: number; linhas: number }[]; fonte: "ci" | "estimado"; atualizado: number; commit?: string }
export interface Projeto {
  id: string; nome: string; descricao: string; repo: string | null; urlRepo: string | null; conectado: boolean; aviso?: string;
  fases: Fase[]; progresso: number; fasesConcluidas: number; metricas: Metricas | null; builds: Build[]; estadoBuild: string; apks: ApkInfo[]; compilando?: { workflow: string; percentual: number; etapa: string } | null;
}
export interface Movimentacao { sha: string; mensagem: string; quando: number; autor: string; url: string | null }
export interface ManualDoProjeto { projeto: string; nome: string; repo: string; url: string; texto: string | null; atualizado: number; movimentacoes: Movimentacao[]; falha: string | null }
export interface Painel { gerado: number; admin: string; projetos: Projeto[] }
export interface SegundoCodigo { ativo: boolean; reservaRestantes: number; ativadoEm: number; aviso: boolean }
export interface Bi {
  gerado: number; dias: string[]; faturamentoCentavos: number[]; novosLojistas: number[]; novasContas: number[];
  requisicoesIA: Record<string, number[]>; tokensIA: Record<string, number[]>; errosIA: Record<string, number[]>;
  totais: { lojas: number; lojasAtivas: number; pagantes: number; faturamentoPeriodoCentavos: number; faturamentoTotalCentavos: number; pagamentosTotal: number; requisicoesIA: number; tokensIA: number; respostasDoCache: number };
}
export interface Automacao { id: string; rotulo: string; executor: string; reserva: string | null; funcoes: { tarefa: string; provedor: string }[]; emUso: string | null; requisicoes24h: number; ativaAgora: boolean }
export interface Servico { id: string; rotulo: string; executor: string; configurado: boolean; atividadeHora: number | null }
export interface ProvedorIa { id: string; chaveConfigurada: boolean; ligado: boolean; requisicoes24h: number; erros24h: number }
export interface Ferramentas { gerado: number; provedores: ProvedorIa[]; automacoes: Automacao[]; servicos: Servico[] }
export interface Trafego {
  agora: number; ultimo: number;
  itens: { id: number; quando: number; metodo: string; rota: string; status: number; ms: number; origem: string }[];
  ultimos5min: { total: number; erros: number; recusados: number; p50: number; p95: number; rotas: { rota: string; n: number }[] };
}
export interface SessaoAtiva { sessao: string; usuario: string; email: string; nome: string; plataforma: string; criado: number; ultimoPing: number }
export interface ContaDisp { usuario: string; email: string; nome: string; dispositivos: number; ativas: number; sessoes: SessaoAtiva[] }
export interface AparelhoDoApp { id: string; nome: string; plataforma: string; criado: number; ultimo: number; usado?: number; emUso: boolean }
export interface UsuarioApp { dispositivos: number; ativas: number; ultimo: number; aparelhos: AparelhoDoApp[] }
export interface UsuarioDoPainel {
  id: string; email: string; nome: string; telefone: string; criado: number; recuperacao: boolean;
  situacao: "admin" | "testador" | "pagante" | "cortesia" | "teste" | "gratis"; admin: boolean; testeAte?: number; bloqueado: boolean; pagante: boolean; pacote: string; ativoAte: number;
  liberacao?: { inicio: number; fim: number; mensagens: { dia: number; rotulo: string; quando: number; texto: string }[] } | null;
  apps: Record<string, UsuarioApp>;
  sessoes: { sessao: string; app: string; nome: string; plataforma: string; ultimoPing: number }[];
}
export interface Relato {
  id: number; criado: number; app: string; versao: string; plataforma: string; tipo: "problema" | "ideia" | "elogio" | "pesquisa" | "assinatura"; texto: string; nota: number | null;
  respostas: { decisao?: string; motivo?: string; plano?: string; dias_de_uso?: number | null; como_conheceu?: string; ajuda?: string; indicaria?: string; chamou?: string[]; falta?: string; por_que?: string }; contato: string; aparelho: string; status: "novo" | "visto" | "resolvido"; resposta_dev: string;
}
export interface Contagem { id: string; nome: string; n: number }
export interface Feedback {
  relatos: Relato[]; apps: Record<string, string>; rotulos: Record<string, Record<string, string>>;
  resumo: { total: number; novos: number; problemas: number; ideias: number; elogios: number; pesquisas: number; notaMedia: number | null; comoConheceu: Contagem[]; ajuda: Contagem[]; chamou: Contagem[]; indicaria: Contagem[]; assinaturas: number; decisoes: Contagem[]; motivosNao: Contagem[] };
}
export interface Usuarios {
  agora: number; apps: string[]; maxDispositivos: number; maxAtivas: number;
  total: number; pagantes: number; bloqueados: number; emTeste: number; soGratis: number; usandoAgora: number; semRecuperacao: number;
  usuarios: UsuarioDoPainel[];
}
export interface Dispositivos { agora: number; maxDispositivos: number; maxAtivas: number; ttlMs: number; sessoesAtivas: number; contas: ContaDisp[] }
export interface ConfigDev { escutaContinua: boolean; provedores: Record<string, { ligado: boolean; chaveConfigurada: boolean }>; repos: { vindex: string; vortex: string } }
export interface EstadoCache { exato: boolean; semantico: boolean; acertos24h: number; chamadas24h: number; taxa: number }
export interface Telemetria { origem: string; atualizado: number; bateria: { nivel: number | null; carregando: boolean; temperatura: number | null }; hardware: { modelo: string; so: string; ramMb: number | null; nucleos: number | null; armazenamentoLivreMb: number | null; rede: string } }
export interface ChaveCofre { nome: string; rotulo: string; noCofre: boolean; previa: string; atualizado: number; noServidor: boolean }
export interface EstadoCofre { configurado: boolean; bloqueadoAte: number; sugeridas: { nome: string; rotulo: string }[] }
export interface ListaCofre { chaves: ChaveCofre[]; historico: { quando: number; acao: string; nome: string; ok: number }[] }
export interface SessaoAdmin { token: string; papel: string; expira: number; sessao: string; usuario: { id: string; email: string; nome: string } }

// ------------------------------------------------------------------ armazenamento local (por ambiente)
const CHAVE = "vdev.v1";
export interface Guardado {
  ambiente: Ambiente;
  urls: UrlsSalvas;
  sessoes: Partial<Record<Ambiente, { token: string; email: string; expira: number }>>;
  aparelho: string;
}
function novoAparelho(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return "vdev-" + [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function lerGuardado(): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
    return {
      ambiente: ehAmbiente(g.ambiente) ? g.ambiente : "producao",
      urls: { ...URLS_PADRAO, ...(g.urls ?? {}) },
      sessoes: g.sessoes && typeof g.sessoes === "object" ? g.sessoes : {},
      aparelho: typeof g.aparelho === "string" && g.aparelho.length >= 8 ? g.aparelho : novoAparelho()
    };
  } catch {
    return { ambiente: "producao", urls: { ...URLS_PADRAO }, sessoes: {}, aparelho: novoAparelho() };
  }
}
export function gravarGuardado(g: Guardado) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(g));
  } catch {
    /* modo privado: segue sem guardar */
  }
}

export const PRODUCAO = URL_API;
export const enderecoAtual = (g: Guardado) => urlDoAmbiente(g.ambiente, g.urls, PRODUCAO);
export const dispositivoDoPainel = (g: Guardado) => ({ id: g.aparelho, nome: rodandoNoApp() ? "Vetorial Dev (APK)" : "Painel Dev (navegador)", plataforma: rodandoNoApp() ? "android" : "web" });
export { normalizarUrl };

// ------------------------------------------------------------------ cliente
export function criarCliente(base: () => string, token: () => string, aoNegar: () => void) {
  // leituras (GET) que falham na primeira tentativa (servidor frio, rede) repetem sozinhas antes de mostrar erro
  async function chamar<T>(metodo: string, caminho: string, corpo?: unknown, comToken = true): Promise<T> {
    const esperas = metodo === "GET" ? [400, 1200, 2500, 4000] : [];
    for (let i = 0; ; i++) {
      try {
        return await chamarUma<T>(metodo, caminho, corpo, comToken);
      } catch (e) {
        const temporario = e instanceof ErroApi && (e.status === 0 || e.status === 408 || e.status === 429 || e.status >= 500) && e.codigo !== "sem_endereco";
        if (!temporario || i >= esperas.length) throw e;
        await new Promise((r) => setTimeout(r, esperas[i]));
      }
    }
  }
  async function chamarUma<T>(metodo: string, caminho: string, corpo?: unknown, comToken = true): Promise<T> {
    const b = base();
    if (!b) throw new ErroApi(0, "sem_endereco", "Esse ambiente ainda não tem endereço. Configure em Ajustes.");
    let r: Response;
    try {
      r = await fetch(`${b}${caminho}`, {
        method: metodo,
        headers: { ...(corpo !== undefined ? { "content-type": "application/json" } : {}), ...(comToken && token() ? { authorization: `Bearer ${token()}` } : {}) },
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
        // sem limite, uma resposta que trava deixava a tela carregando para sempre; com ele, a leitura é repetida
        signal: AbortSignal.timeout(metodo === "GET" ? 25_000 : 60_000)
      });
    } catch (e) {
      if (e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError")) throw new ErroApi(0, "demorou", "O servidor demorou demais para responder.");
      throw new ErroApi(0, "sem_conexao", "Sem conexão com o servidor desse ambiente.");
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 401 && comToken) aoNegar();
      throw new ErroApi(r.status, d.codigo ?? "erro", `${d.error ?? "Algo deu errado."}${r.status >= 500 ? ` (erro ${r.status}${d.codigo ? `, ${d.codigo}` : ""})` : ""}`, d);
    }
    return d as T;
  }
  return {
    saude: async () => {
      const t0 = performance.now();
      const d = await chamar<{ ok: boolean; versao?: number }>("GET", "/saude", undefined, false);
      return { ...d, ms: Math.round(performance.now() - t0) };
    },
    entrar: (email: string, senha: string, dispositivo: object, extra: { encerrar?: string; remover?: string; codigo?: string; pedido?: string; chave?: string } = {}) => chamar<SessaoAdmin>("POST", "/dev/entrar", { email, senha, dispositivo, ...extra }, false),
    // segundo código (Vetorial Authentique): o navegador pergunta se o "Fui eu" já chegou
    situacaoDaEntrada: (pedido: string, chave: string) => chamar<{ estado: "esperando" | "aprovado" | "negado" | "vencido" }>("POST", "/dev/entrar/situacao", { pedido, chave }, false),
    segundoCodigo: () => chamar<SegundoCodigo>("GET", "/dev/2fa"),
    segundoCodigoIniciar: (senha: string) => chamar<{ segredo: string; otpauth: string; qr: string }>("POST", "/dev/2fa/iniciar", { senha }),
    segundoCodigoAtivar: (codigo: string) => chamar<{ reserva: string[] }>("POST", "/dev/2fa/ativar", { codigo }),
    segundoCodigoReserva: (codigo: string) => chamar<{ reserva: string[] }>("POST", "/dev/2fa/reserva", { codigo }),
    segundoCodigoDesligar: (senha: string, codigo: string) => chamar<{ ok: boolean }>("POST", "/dev/2fa/desligar", { senha, codigo }),
    primeiroAcesso: (senha: string, convite: string, dispositivo: object) => chamar<SessaoAdmin>("POST", "/dev/primeiro-acesso", { senha, convite, dispositivo }, false),
    sair: () => chamar<{ ok: boolean }>("POST", "/dev/sair", {}),
    // lista rápida (sem GitHub) + um projeto por chamada: o Cloudflare limita as consultas externas de cada chamada do servidor
    painel: async (): Promise<Painel> => {
      const lista = await chamar<Painel>("GET", "/dev/painel?rapido=1");
      const projetos = await Promise.all(lista.projetos.map(async (p) => {
        try { return (await chamar<Painel>("GET", `/dev/painel?projeto=${encodeURIComponent(p.id)}`)).projetos[0] ?? p; }
        catch { return { ...p, aviso: "Não consegui ler o GitHub agora. Toque em atualizar." }; }
      }));
      return { ...lista, projetos };
    },
    instagram: () => chamar<ResumoDoInstagram>("GET", "/dev/instagram"),
    instagramConectar: (token: string) => chamar<{ usuario: string }>("POST", "/dev/instagram/conta", { token }),
    instagramDesconectar: () => chamar<{ conectado: boolean }>("DELETE", "/dev/instagram/conta"),
    instagramAgir: (id: number, d: { acao: "aprovar" | "editar" | "cancelar"; legenda?: string }) => chamar<PostDoInstagram>("POST", `/dev/instagram/posts/${id}`, d),
    instagramMetricas: () => chamar<{ atualizados: number }>("POST", "/dev/instagram/metricas", {}),
    /** O pacote da semana fica no site do servidor (ig/semana.json); importar não publica nada. */
    instagramPacote: async () => {
      const r = await fetch(`${base()}/ig/semana.json`, { cache: "no-store", signal: AbortSignal.timeout(25_000) });
      if (!r.ok) throw new ErroApi(r.status, "sem_pacote", "Ainda não há pacote da semana.");
      const d = await r.json().catch(() => null);
      if (!d?.posts?.length) throw new ErroApi(0, "sem_pacote", "Ainda não há pacote da semana.");
      return chamar<{ novos: number; repetidos: number }>("POST", "/dev/instagram/posts", { posts: d.posts });
    },
    bi: (dias: number) => chamar<Bi>("GET", `/dev/bi?dias=${dias}`),
    ferramentas: () => chamar<Ferramentas>("GET", "/dev/ferramentas"),
    trafego: (desde = 0) => chamar<Trafego>("GET", `/dev/trafego?desde=${desde}&limite=80`),
    dispositivos: () => chamar<Dispositivos>("GET", "/dev/dispositivos"),
    usuarios: () => chamar<Usuarios>("GET", "/dev/usuarios"),
    alertas: () => chamar<AlertasDev>("GET", "/dev/alertas"),
    criarChaveDoWidget: () => chamar<{ chave: string; expira: number }>("POST", "/dev/widget/chave", {}),
    apagarChaveDoWidget: (chave: string) => chamar<{ ok: boolean }>("DELETE", "/dev/widget/chave", { chave }),
    manual: (projeto: string) => chamar<ManualDoProjeto>("GET", `/dev/manual?projeto=${encodeURIComponent(projeto)}`),
    assinaturas: () => chamar<ResumoDeAssinaturas>("GET", "/dev/assinaturas"),
    visitas: (dias = 14) => chamar<VisitasDoSite>("GET", `/dev/visitas?dias=${dias}`),
    funil: (dias = 7) => chamar<FunilDeCadastro>("GET", `/dev/funil?dias=${dias}`),
    marcarAlertas: (corpo: { id?: number; status?: string; todos?: boolean }) => chamar<{ ok: boolean }>("POST", corpo.id ? `/dev/alertas/${corpo.id}` : "/dev/alertas", corpo),
    feedback: (filtros = "") => chamar<Feedback>("GET", `/dev/feedback${filtros}`),
    marcarFeedback: (id: number, status: string, resposta_dev = "") => chamar<{ ok: boolean }>("POST", `/dev/feedback/${id}`, { status, resposta_dev }),
    bloquearUsuario: (id: string, bloquear: boolean) => chamar<{ ok: boolean }>("POST", `/dev/usuarios/${id}/${bloquear ? "bloquear" : "desbloquear"}`, {}),
    cortesia: (id: string, dar: boolean) => chamar<{ ok: boolean }>(dar ? "POST" : "DELETE", `/dev/usuarios/${id}/cortesia`, dar ? {} : undefined),
    removerAparelho: (usuario: string, aparelho: string) => chamar<{ ok: boolean }>("DELETE", `/dev/usuarios/${usuario}/aparelhos/${aparelho}`),
    excluirUsuario: (id: string) => chamar<{ ok: boolean }>("DELETE", `/dev/usuarios/${id}`),
    encerrarSessao: (id: string) => chamar<{ ok: boolean }>("POST", `/dev/sessoes/${id}/encerrar`, {}),
    cofreEstado: () => chamar<EstadoCofre>("GET", "/dev/cofre/estado"),
    cofreIniciar: (senha: string) => chamar<{ ok: boolean }>("POST", "/dev/cofre/iniciar", { senha }),
    cofreListar: (senha: string) => chamar<ListaCofre>("POST", "/dev/cofre/listar", { senha }),
    cofreGuardar: (senha: string, nome: string, valor: string) => chamar<{ ok: boolean; previa: string }>("POST", "/dev/cofre/guardar", { senha, nome, valor }),
    cofreCodigo: (senha: string) => chamar<{ codigo: string; expira: number }>("POST", "/dev/cofre/codigo", { senha }),
    cofreApagar: (senha: string, nome: string) => chamar<{ ok: boolean }>("POST", "/dev/cofre/apagar", { senha, nome }),
    cofreBackupEstado: (senha: string) => chamar<{ repositorios: string[]; ultimoBackup: number }>("POST", "/dev/cofre/backup-estado", { senha }),
    cofreBackup: (senha: string, frase: string) => chamar<Record<string, unknown>>("POST", "/dev/cofre/backup", { senha, frase }),
    cofreRestaurar: (senha: string, frase: string, arquivo: unknown) => chamar<{ restauradas: number; jaExistiam: number; invalidas: number }>("POST", "/dev/cofre/restaurar", { senha, frase, arquivo }),
    cofreTrocarSenha: (senha: string, nova: string) => chamar<{ ok: boolean }>("POST", "/dev/cofre/trocar-senha", { senha, nova }),
    entradaLista: () => chamar<ListaDaCaixa>("GET", "/entrada"),
    entradaCriar: (nome: string, tipo: string, bytes: number) => chamar<{ id: string; parte: number }>("POST", "/entrada/itens", { nome, tipo, bytes }),
    entradaConcluir: (id: string) => chamar<{ ok: boolean }>("POST", `/entrada/itens/${encodeURIComponent(id)}/concluir`, {}),
    entradaApagar: (id: string) => chamar<{ ok: boolean }>("DELETE", `/entrada/itens/${encodeURIComponent(id)}`),
    // as partes vão como bytes puros (não JSON), por isso não passam pelo chamar()
    entradaParte: async (id: string, n: number, dados: Uint8Array) => {
      const b = base();
      if (!b) throw new ErroApi(0, "sem_endereco", "Esse ambiente ainda não tem endereço. Configure em Ajustes.");
      let r: Response;
      try {
        r = await fetch(`${b}/entrada/itens/${encodeURIComponent(id)}/parte/${n}`, { method: "PUT", headers: { "content-type": "application/octet-stream", ...(token() ? { authorization: `Bearer ${token()}` } : {}) }, body: new Blob([dados as BlobPart]), signal: AbortSignal.timeout(60_000) });
      } catch { throw new ErroApi(0, "sem_conexao", "Sem conexão com o servidor desse ambiente."); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 401) aoNegar();
        throw new ErroApi(r.status, d.codigo ?? "erro", d.error ?? "Não consegui enviar uma parte.", d);
      }
    },
    apk: (app: string) => chamar<{ app: string; numero: number; tag: string; tamanho: number; url: string }>("GET", `/dev/apk?app=${encodeURIComponent(app)}`),
    config: () => chamar<ConfigDev>("GET", "/dev/config"),
    definirConfig: (chave: string, valor: string | boolean) => chamar<{ ok: boolean }>("PUT", "/dev/config", { chave, valor }),
    cache: () => chamar<EstadoCache>("GET", "/dev/cache"),
    limparCache: () => chamar<{ apagadas: number; restam: boolean }>("DELETE", "/dev/cache"),
    telemetria: () => chamar<{ agora: number; itens: Telemetria[] }>("GET", "/dev/telemetria"),
    enviarTelemetria: (d: object) => chamar<{ ok: boolean }>("POST", "/dev/telemetria", d),
    novaFase: (projeto: string, titulo: string, progresso: number) => chamar<Fase>("POST", "/dev/fases", { projeto, titulo, progresso }),
    salvarFase: (id: string, d: { titulo?: string; progresso?: number; status?: string }) => chamar<Fase>("PUT", `/dev/fases/${id}`, d),
    apagarFase: (id: string) => chamar<{ ok: boolean }>("DELETE", `/dev/fases/${id}`)
  };
}
export type Cliente = ReturnType<typeof criarCliente>;

/** Instagram da Vetorial Tech (fila com aprovação). */
export type PostDoInstagram = { id: number; tipo: "foto" | "reels" | "story"; midia: string; legenda: string; quando: number | null; status: string; link: string; erro: string; metricas: Record<string, number>; metricasEm: number; publicadoEm: number | null };
export type ResumoDoInstagram = { conectado: boolean; usuario: string; renovado: number; posts: PostDoInstagram[] };

/** Avisos do Painel: build quebrado, erro relatado e erro em alta. */
export type AlertaDev = { id: number; criado: number; tipo: "build" | "relato" | "alta" | "cadastro" | "download" | "pagamento" | "cobranca" | "acompanhamento"; app: string; titulo: string; detalhe: string; status: "novo" | "visto" | "resolvido" };
export type AlertasDev = { alertas: AlertaDev[]; novos: number };

/** Assinantes, teste grátis e receita do mês (contas do dono e dos testadores ficam de fora). */
export type ResumoDeAssinaturas = {
  assinantes: number; emTeste: number; vencendoEm7: number; venceram: number; semTeste: number; testadores: number; cortesias?: number;
  pacotes: { chave: string; nome: string; n: number }[];
  mes: { pagamentos: number; centavos: number };
  recentes: { id: string; email: string; valor: number; pacote: string; gateway: string; quando: number; aguardandoLiberacao: boolean }[];
};

/** Quantas pessoas entraram no site (visitantes diferentes por dia) e quantos baixaram cada app. */
export type VisitasDoSite = {
  dias: number; hoje: number; ontem: number; ultimos7: number; periodo: number;
  serie: { dia: string; pessoas: number }[];
  paginas: { pagina: string; visitas: number }[];
  downloads: { app: string; nome: string; total: number; hoje: number }[];
};

/** Funil de cadastro: entradas no site e cadastros por origem (só números somados), pagamentos do período e a série por dia. */
export type FunilDeCadastro = {
  dias: number; desde: string; entradas: number; cadastros: number; pagamentos: number; taxa: number | null;
  origens: { origem: string; entradas: number; cadastros: number; taxa: number | null }[];
  /** chega com a versão do servidor que traz o gráfico por dia; antes disso fica ausente */
  serie?: { dia: string; entradas: number; cadastros: number }[];
};
