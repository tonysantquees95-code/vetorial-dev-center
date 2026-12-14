// Telas que o teste visual visita no Painel Dev (cada aba abre pelo endereço #/aba).
import { readFileSync } from "node:fs";
const ABAS = [...readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8").match(/const ABAS = \[([\s\S]*?)\] as const/)[1].matchAll(/id: "([^"]+)"/g)].map((m) => m[1]);

const agora = Date.now();
const dias = Array.from({ length: 7 }, (_, i) => `2026-11-${String(12 + i).padStart(2, "0")}`);
const serie = (n) => dias.map((_, i) => n + i * 3);
const projeto = (id, nome) => ({ id, nome, descricao: "Aplicativo da Vetorial Tech com uma descrição razoavelmente comprida para testar a quebra de linha.", repo: `tonysantquees95-code/${id}`, urlRepo: `https://github.com/tonysantquees95-code/${id}`, conectado: true, fases: [{ id: `${id}-1`, projeto: id, titulo: "Primeira versão", progresso: 80, status: "andamento", ordem: 1 }], progresso: 80, fasesConcluidas: 0, metricas: { arquivos: 120, linhas: 25000, linguagens: [{ nome: "TypeScript", arquivos: 90, linhas: 20000 }], fonte: "ci", atualizado: agora }, builds: [{ workflow: "app.yml", estado: "completed", resultado: "success", numero: 12, commit: "abc1234", quando: agora, url: "https://github.com" }], estadoBuild: "success", apks: [] });
const usuario = (i, extra = {}) => ({ testeAte: agora - 86_400_000, id: `u${i}`, email: `pessoa.com.um.email.bem.comprido.${i}@exemplo.com.br`, nome: `Pessoa ${i}`, telefone: "", criado: agora, recuperacao: true, situacao: "gratis", admin: false, bloqueado: false, pagante: false, pacote: "", ativoAte: 0, apps: { venus: { dispositivos: 2, ativas: 1, ultimo: agora, aparelhos: [{ id: "a1", nome: "Celular (Mayvis AI)", plataforma: "android", criado: agora, ultimo: agora, emUso: true }] } }, sessoes: [], ...extra });
const respostas = {
  "/dev/painel": { gerado: agora, admin: "teste@exemplo.com", projetos: [{ ...projeto("venus-core", "Mayvis AI"), fases: [1, 2, 3, 4, 5].map((n) => ({ id: `f${n}`, projeto: "venus-core", titulo: `Feita ${n}`, progresso: 100, status: "concluida", ordem: n })) }, { ...projeto("voxix", "Voxix · agora dentro do Vortex"), estadoBuild: "arquivado" }, projeto("vindex", "Vindex Universal Tools")] },
  "/dev/bi": { gerado: agora, dias, faturamentoCentavos: serie(1000), novosLojistas: serie(1), novasContas: serie(2), requisicoesIA: { gemini: serie(10), deepseek: serie(5) }, tokensIA: { gemini: serie(100) }, errosIA: { gemini: serie(0) }, totais: { lojas: 10, lojasAtivas: 8, pagantes: 3, faturamentoPeriodoCentavos: 12345, faturamentoTotalCentavos: 99999, pagamentosTotal: 7, requisicoesIA: 500, tokensIA: 12000, respostasDoCache: 40 } },
  "/dev/ferramentas": { gerado: agora, provedores: [{ id: "gemini", chaveConfigurada: true, ligado: true, requisicoes24h: 50, erros24h: 1 }], automacoes: [{ id: "chat", rotulo: "Conversa", executor: "gemini", reserva: null, funcoes: [{ tarefa: "responder", provedor: "gemini" }], emUso: "gemini", requisicoes24h: 50, ativaAgora: true }], servicos: [{ id: "d1", rotulo: "Banco de dados", executor: "cloudflare", configurado: true, atividadeHora: 12 }] },
  "/dev/visitas": { dias: 7, hoje: 12, ontem: 9, ultimos7: 61, periodo: 61, serie: dias.map((dia, i) => ({ dia, pessoas: 3 + i * 2 })), paginas: [{ pagina: "vortex.html", visitas: 30 }, { pagina: "inicio", visitas: 21 }, { pagina: "pdf/", visitas: 10 }], downloads: [{ app: "vortex-android", nome: "Vortex (Android)", total: 14, hoje: 3 }, { app: "vortex-windows", nome: "Vortex (Windows)", total: 6, hoje: 1 }] },
  "/dev/funil": { dias: 7, desde: dias[0], entradas: 186, cadastros: 23, pagamentos: 2, taxa: 12.4, serie: dias.map((dia, i) => ({ dia, entradas: 18 + i * 4, cadastros: 2 + (i % 3) })), origens: [{ origem: "instagram", entradas: 120, cadastros: 15, taxa: 12.5 }, { origem: "google", entradas: 40, cadastros: 4, taxa: 10 }, { origem: "app", entradas: 0, cadastros: 3, taxa: null }, { origem: "direto", entradas: 20, cadastros: 1, taxa: 5 }, { origem: "outro", entradas: 6, cadastros: 0, taxa: 0 }] },
  "/dev/manual": { projeto: "vindex", nome: "Vindex", repo: "tonysantquees95-code/vindex", url: "https://github.com/tonysantquees95-code/vindex", atualizado: agora - 3600_000, falha: null, texto: "# Manual do Vindex\n\nLeitor de documentos, ferramentas de PDF e scanner.\n\n## Pastas\n\n| Pasta | O que é | Cuidados |\n| --- | --- | --- |\n| `app/src/leitor/` | Lê e edita Word, Excel, PowerPoint e PDF direto no XML do arquivo, com um texto bem comprido para testar a quebra | Módulos de lógica não usam `DOMParser` |\n| `app/src/pdf/` | Ferramentas de PDF | Uma entrada em `FERRAMENTAS` |\n\n- Item **importante** da lista\n- Outro item com [link](https://github.com/tonysantquees95-code/vindex)\n\n1. Primeiro passo\n2. Segundo passo", movimentacoes: [{ sha: "a1b2c3d", mensagem: "PDFácil: comparar dois PDFs com uma mensagem de commit bem comprida para ver se quebra a linha direito", quando: agora - 7200_000, autor: "Toni", url: null }, { sha: "e4f5a6b", mensagem: "Manual: scanner", quando: agora - 86400_000, autor: "Toni", url: null }] },
  "/dev/assinaturas": { assinantes: 4, emTeste: 3, vencendoEm7: 1, venceram: 1, semTeste: 2, testadores: 1, pacotes: [{ chave: "venus", nome: "Mayvis AI", n: 3 }, { chave: "completo", nome: "Mayvis AI + Vindex + Vortex", n: 1 }], mes: { pagamentos: 5, centavos: 29960 }, recentes: [{ id: "p1", email: "pessoa.com.um.email.bem.comprido.1@exemplo.com.br", valor: 4990, pacote: "Mayvis AI + Vindex + Vortex", gateway: "mercadopago", quando: agora, aguardandoLiberacao: true }, { id: "p2", email: "ana@exemplo.com", valor: 4990, pacote: "Mayvis AI", gateway: "infinitepay", quando: agora, aguardandoLiberacao: false }] },
  "/dev/trafego": { agora, ultimo: 1, itens: [{ id: 1, quando: agora, metodo: "GET", rota: "/voxix/historico?desde=0&limite=300", status: 200, ms: 40, origem: "venus" }], ultimos5min: { total: 1, erros: 0, recusados: 0, p50: 40, p95: 90, rotas: [{ rota: "/voxix/historico", n: 1 }] } },
  "/dev/usuarios": { agora, apps: ["venus", "vindex", "vortex", "vyntem", "voxix"], maxDispositivos: 3, maxAtivas: 2, total: 3, pagantes: 1, bloqueados: 0, emTeste: 0, soGratis: 2, usandoAgora: 1, semRecuperacao: 0, usuarios: [usuario(1, { situacao: "admin", admin: true }), usuario(2, { situacao: "pagante", pagante: true }), usuario(3), usuario(4, { situacao: "cortesia", ativoAte: agora + 60 * 86400000, liberacao: { inicio: agora, fim: agora + 60 * 86400000, mensagens: [{ dia: 1, rotulo: "Dia seguinte", quando: agora - 1000, texto: "Conseguiu divulgar o link? Precisa de ajuda em algo?" }, { dia: 7, rotulo: "Dia 7", quando: agora + 7 * 86400000, texto: "O que você mais usou? Conhece outra loja que precise disso?" }, { dia: 50, rotulo: "Dia 50", quando: agora + 50 * 86400000, texto: "Seus 2 meses acabam em 27/01/2027. Quer continuar com a Mayvis AI por R$ 49,90 por mês, no cartão ou Pix? É opcional." }] } })] },
  "/dev/dispositivos": { agora, maxDispositivos: 3, maxAtivas: 2, ttlMs: 600000, sessoesAtivas: 1, contas: [] },
  "/dev/config": { escutaContinua: false, provedores: { gemini: { ligado: true, chaveConfigurada: true } }, repos: { vindex: "tonysantquees95-code/vindex", vortex: "tonysantquees95-code/vortex" } },
  "/dev/feedback": {
    apps: { venus: "Mayvis AI", vindex: "Vindex" }, rotulos: { ajuda: { muito: "Ajuda muito" }, indicaria: { sim: "Sim" }, chamou: { agenda: "Agenda de serviços", assistente: "Assistente com IA e voz" }, como_conheceu: { instagram: "Instagram" } },
    resumo: { total: 3, novos: 2, problemas: 1, ideias: 1, elogios: 0, pesquisas: 1, notaMedia: 4.5, comoConheceu: [{ id: "instagram", nome: "Instagram", n: 1 }], ajuda: [{ id: "muito", nome: "Ajuda muito", n: 1 }], chamou: [{ id: "agenda", nome: "Agenda de serviços", n: 1 }], indicaria: [{ id: "sim", nome: "Sim", n: 1 }] },
    relatos: [
      { id: 3, criado: agora, app: "venus", versao: "1.210", plataforma: "android", tipo: "problema", texto: "O botão de enviar não responde quando eu toco, mesmo depois de reiniciar o aplicativo várias vezes seguidas.", nota: null, respostas: {}, contato: "51999990000", aparelho: "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36", status: "novo", resposta_dev: "" },
      { id: 2, criado: agora, app: "vindex", versao: "", plataforma: "windows", tipo: "ideia", texto: "Seria bom poder girar várias páginas de uma vez.", nota: null, respostas: {}, contato: "", aparelho: "", status: "visto", resposta_dev: "" },
      { id: 1, criado: agora, app: "venus", versao: "1.210", plataforma: "android", tipo: "pesquisa", texto: "", nota: 5, respostas: { ajuda: "muito", chamou: ["agenda", "assistente"], como_conheceu: "instagram", indicaria: "sim", falta: "Mais modelos de logo" }, contato: "", aparelho: "", status: "novo", resposta_dev: "" },
    ],
  },
  "/dev/alertas": { novos: 2, alertas: [
    { id: 2, criado: agora, tipo: "build", app: "vortex", titulo: "Build falhou: Vortex", detalhe: "App (interface e Windows) #98 · commit 84e0088", status: "novo" },
    { id: 1, criado: agora, tipo: "alta", app: "venus", titulo: "Erro em alta no Mayvis AI", detalhe: "3 relatos de problema na última hora", status: "novo" },
  ] },
  "/dev/instagram": { conectado: true, usuario: "vetorial_tech", renovado: agora, posts: [
    { id: 2, tipo: "foto", midia: "https://venus-servidor.exemplo/ig/a.jpg", legenda: "Uma legenda bem comprida de exemplo para testar a quebra de linha no celular pequeno.", quando: agora + 86400000, status: "rascunho", link: "", erro: "", metricas: {}, metricasEm: 0, publicadoEm: null },
    { id: 1, tipo: "reels", midia: "https://venus-servidor.exemplo/ig/b.mp4", legenda: "Publicado", quando: agora, status: "publicado", link: "https://instagram.com/reel/x", erro: "", metricas: { curtidas: 12, comentarios: 3, alcance: 240, salvos: 2, envios: 1, visualizacoes: 410 }, metricasEm: agora, publicadoEm: agora },
  ] },
  "/dev/cache": { exato: true, semantico: true, acertos24h: 5, chamadas24h: 50, taxa: 0.1 },
  "/dev/telemetria": { agora, itens: [] },
  "/entrada": { itens: [{ id: "a1", nome: "link.txt", tipo: "link", bytes: 40, criado: agora - 120000 }, { id: "a2", nome: "texto.txt", tipo: "texto", bytes: 180, criado: agora - 3600000 }], usado: 220, cota: 104857600, maxArquivo: 26214400, parte: 1048576 },
  "/dev/cofre/estado": { configurado: true, bloqueadoAte: 0, sugeridas: [] },
  "/dev/cofre/listar": { chaves: [], historico: [] },
  "/dev/cofre/backup-estado": { repositorios: ["tonysantquees95-code/Vindex-", "tonysantquees95-code/vortex"], ultimoBackup: 0 },
};

export default {
  porta: 4184,
  espera: 1000,
  guardado: (modo) => modo === "entrar" ? {} : {
    "vdev.v1": JSON.stringify({ ambiente: "producao", urls: {}, aparelho: "vdev-teste-aparelho", sessoes: { producao: { token: "teste", email: "teste@exemplo.com", expira: Date.now() + 86_400_000 } } }),
  },
  respostas,
  cenarios: [
    ["cadastros-periodo", "normal", async (p) => { await p.evaluate(() => { location.hash = "#/cadastros"; }); const origem = p.locator("section", { has: p.getByRole("heading", { name: "Por origem" }) }); await origem.waitFor(); await origem.getByText("Instagram", { exact: true }).waitFor(); const b = p.getByRole("radio", { name: "30 dias" }); await b.click(); if ((await b.getAttribute("aria-checked")) !== "true") throw new Error("30 dias deveria ficar marcado"); await origem.getByText("Dentro dos apps").waitFor(); }],
    ["avisos", "normal", async (p) => { await p.getByRole("button", { name: /aviso/ }).first().click(); await p.getByText("Build falhou: Vortex").waitFor(); }],
    ["projeto-aberto", "normal", async (p) => { await p.getByRole("button", { name: "Projeto Mayvis AI" }).first().click(); const b = p.getByRole("button", { name: "Abrir mais (2 concluídas)" }).first(); await b.waitFor(); if (await p.getByText("Feita 1", { exact: true }).count()) throw new Error("concluída antiga deveria estar escondida"); await b.click(); await p.getByText("Feita 1", { exact: true }).first().waitFor(); }],
    ["manual-do-app", "normal", async (p) => { await p.getByRole("button", { name: "Projeto Mayvis AI" }).first().click(); await p.getByRole("button", { name: /Manual e movimentações/ }).first().click(); await p.getByText("Últimas movimentações").first().waitFor(); }],
    ["cofre-backup", "normal", async (p) => { await p.evaluate(() => { location.hash = "#/cofre"; }); await p.getByPlaceholder("Senha do cofre").fill("senha-do-cofre-123"); await p.getByRole("button", { name: "Abrir", exact: true }).click(); await p.getByText("Backup das chaves dos APKs").waitFor(); await p.getByText(/2 chave\(s\) guardada/).waitFor(); }],
    ["enviar-deepnux", "normal", async (p) => {
      await p.evaluate(() => { location.hash = "#/enviar"; });
      await p.getByRole("button", { name: "Enviar texto" }).waitFor();
      await p.getByText("link.txt").first().waitFor();
      if (!(await p.getByRole("button", { name: "Enviar texto" }).isDisabled())) throw new Error("com o campo vazio, Enviar texto devia estar desligado");
      await p.getByLabel("Texto ou link").fill("https://vetorial.tech");
      if (await p.getByRole("button", { name: "Enviar texto" }).isDisabled()) throw new Error("com texto, Enviar texto devia estar ligado");
    }],
    ["liberar-cortesia", "normal", async (p) => { await p.evaluate(() => { location.hash = "#/usuarios"; }); const b = p.getByRole("button", { name: "Liberar 60 dias de Mayvis AI" }).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.getByRole("button", { name: "Confirmar 60 dias" }).waitFor(); }],
    ["pos-venda", "normal", async (p) => { await p.evaluate(() => { location.hash = "#/usuarios"; }); const s = p.getByText("Mensagens de acompanhamento"); await s.scrollIntoViewIfNeeded(); await s.click(); await p.getByRole("button", { name: "Copiar mensagem" }).last().scrollIntoViewIfNeeded(); }],
    // o cartão do Pixo só existe no APK: aqui o aparelho é imitado (ponte nativa de mentira)
    ["pixo-widget", "normal", async (p) => {
      await p.addInitScript(() => {
        const metodos = ["situacao", "configurar", "desligar", "definir", "atualizar", "fixar", "destino"];
        const estado = { widgets: 1, podeFixar: true, animado: true, demo: "falhou", temChave: true, expira: Date.now() + 25 * 86400000, lidoEm: Date.now() };
        window.androidBridge = { postMessage() {} };
        window.Capacitor = {
          PluginHeaders: [{ name: "Pixo", methods: metodos.map((name) => ({ name, rtype: "promise" })) }],
          nativePromise: async (_plugin, metodo) => (metodo === "situacao" ? { ...estado } : metodo === "destino" ? { aba: "" } : {}),
        };
      });
      await p.reload();
      await p.evaluate(() => { location.hash = "#/ajustes"; });
      const t = p.getByRole("radio", { name: "PC desligado" });
      await t.waitFor();
      await t.scrollIntoViewIfNeeded();
      if ((await p.getByRole("radio", { name: "✓ Falhou" }).count()) !== 1) throw new Error("a situação escolhida não aparece marcada");
    }],
    ["ilha-do-pixo", "normal", async (p) => { await p.getByRole("button", { name: /^Pixo:/ }).click(); await p.getByRole("button", { name: "Avisos", exact: true }).click(); await p.getByText(/avisos em aberto/).last().waitFor(); const c = p.getByLabel("Comando para o Pixo"); await c.fill("como estão os builds"); await c.press("Enter"); await p.getByText(/Tudo certo\./).waitFor(); const r = await p.locator(".ilha-painel").boundingBox(); const v = p.viewportSize(); if (!r || r.y < 0 || r.y + r.height > v.height + 1 || r.height < Math.min(240, v.height - 40)) throw new Error("a caixa do Pixo está cortada"); }],
    ["ilha-abre-area", "normal", async (p) => { await p.getByRole("button", { name: /^Pixo:/ }).click(); const c = p.getByLabel("Comando para o Pixo"); await c.fill("abrir assinaturas"); await c.press("Enter"); await p.getByText("No teste grátis").first().waitFor(); if (!(await p.evaluate(() => location.hash === "#/assinaturas"))) throw new Error("não abriu a área"); }],
    ["entrar", "entrar", async (p) => { await p.waitForTimeout(300); }],
    ...ABAS.map((a) => [`aba-${a}`, "normal", async (p) => { await p.evaluate((h) => { location.hash = `#/${h}`; }, a); await p.waitForTimeout(700); }]),
    ["menu-do-celular", "normal", async (p) => { const b = p.getByLabel("Abrir o menu"); if (!(await b.isVisible())) throw new Error("PULAR: sem menu nesta largura"); await b.click(); await p.waitForTimeout(400); }],
  ],
};
