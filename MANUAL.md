# Manual — Painel Dev

> Escrito para a Vetorial Tech. Não contém segredos: só diz ONDE ficam. Visão de todos os apps: Manual da Vetorial Tech (Drive).

Painel do administrador: builds, versões, avisos, assinaturas, feedback, visitas, cofre e este manual.

## Onde fica cada coisa
- `apps/painel-dev/src/telas/`: uma tela por aba (Projetos, Avisos, Assinaturas, Feedback, Visitas, Cadastros, Usuarios, Trafego, Bi, Cofre, Manual...). `api.ts` fala com o servidor. `desktop/`: casca Windows. `legado/`: versão antiga.
- Aviso novo: `TOM`/`NOME` em `telas/Avisos.tsx` + `AlertaDev` em `api.ts` + o servidor gera o tipo.
- O botão Manual lê o `MANUAL.md` de cada repositório pelo servidor (`/dev/manual`).
- Fluxo `painel.yml`: gera `dev-1.N`.


## Como voltar atrás se algo quebrar
- No GitHub: aba **Actions** mostra o fluxo vermelho; **Code › Commits** mostra o commit culpado; abra o commit e toque em **⋯ › Revert** (cria um commit novo que desfaz o anterior).
- O número da versão sempre sobe: a versão boa volta como número novo, nunca se republica um número antigo.
- Banco de dados e dados dos usuários não voltam com o código (migrações só andam para frente).

## Movimentações importantes
Uma linha por mudança que valha lembrar (a mais nova em cima). O Painel Dev também mostra os últimos commits automaticamente.

| Data | O que mudou | Onde |
| --- | --- | --- |
| 2026-12-30 | O 15 Browser ganhou as caixinhas de Linux (.deb e AppImage), ligadas à versão `linux-1.N` que o GitHub publica sozinho | `apps/painel-dev/src/telas/Projetos.tsx`, `Aplicativos.tsx` |
| 2026-12-25 | Segundo código: Ajustes › Segundo código liga com a senha + QR do Vetorial Authentique + primeiro código e mostra 10 códigos reserva uma vez; o login pede o código ou espera o "Fui eu" no celular. Authentique em Projetos e em Links e atalhos | `apps/painel-dev/src/telas/Login.tsx`, `telas/Ajustes.tsx` (`CartaoSegundoCodigo`), `api.ts`, `public/icons/authentique.svg` |
| 2026-12-25 | Token Fácil (certificado digital A3 no Linux) no cartão do projeto (4 caixinhas: Android, Windows e Web em breve; Linux .deb e AppImage) e na página de Links (atalho `/tokenfacil` e página do produto) | `src/telas/Projetos.tsx`, `src/telas/Aplicativos.tsx` |
| 2026-12-18 | Mudanux (mudança do Windows para o Linux) no cartão do projeto (Windows, Linux .deb, .rpm e AppImage; plataforma nova "Linux (.rpm)") e na página de Links (com a versão portátil do Windows e atalho `/mudanux`) | `src/telas/Projetos.tsx`, `src/telas/Aplicativos.tsx` |
| 2026-12-30 | Wittly (barra multifunções e personalizador do PC) no cartão do projeto (Windows, Linux .deb, .rpm e AppImage) e na página de Links (com a versão portátil e atalho `/wittly`) | `src/telas/Projetos.tsx`, `src/telas/Aplicativos.tsx` |
| 2026-12-17 | Widget do Pixo em preto neutro (fundo, botões e carinha do robô sem roxo) | `apps/painel-dev/android-widget/res` |
| 2026-12-16 | Painel dentro do DeepNux: links e downloads são entregues ao DeepNux (`src/deepnux.ts`). | repositórios `vynx` e `vetorial-dev-center` |
| 2026-12-16 | Vetorial One (app web/PWA) entrou em Projetos (botões Abrir e instalar na tela inicial; sem APK) e na página de Links (grupo Vetorial One + atalho `/one`) | `src/telas/Projetos.tsx`, `src/telas/Aplicativos.tsx` |
| 2026-12-15 | Marvin com botões de baixar no cartão do projeto (Android, Windows e Linux) e na página de Links | `src/telas/Projetos.tsx`, `src/telas/Aplicativos.tsx` |
| 2026-12-14 | Aba Cadastros (grupo Negócio): funil de cadastro do servidor (`/dev/funil`) com entradas, cadastros, taxa e pagamentos do período (7, 14 ou 30 dias), gráfico por dia e barras por origem (Instagram, Google, WhatsApp...). Só números somados. Cor `neon` passou a existir no tema (a seleção de período de Visitas e o filtro de Usuários não apareciam marcados) | `src/telas/Cadastros.tsx`, `logica.ts` (nomes das origens), `api.ts` (`funil`), `index.css`, `teste-visual/config.mjs` |
| 2026-12-14 | Pixo da ilha em vetor (`PixoAnimado`, SVG com animação CSS) no lugar dos quadros PNG e da esfera da Mayvis: ok pisca; rodando varre com os olhos, pulsa a antena e tem a faísca girando; falhou balança a cabeça com antena vermelha; dormindo fecha os olhos e solta Zzz. Brilho da borda continua; parado com movimento reduzido | `apps/painel-dev/src/Ilha.tsx`, `PixoAnimado.tsx`, `PixoAnimado.css` |
| 2026-12-14 | Ilha do Pixo trabalhando: com build rodando, o selo de "trabalhando" da suíte (esfera de pontos da Mayvis AI, ciclo de 1,6 s) entra no lugar do ponto e um brilho ciano corre em volta da borda; parado com "menos movimento" | `apps/painel-dev/src/Ilha.tsx`, `SeloTrabalhando.tsx`, `barra.css` (`.ilha-trabalhando`) |
| 2026-12-11 | Lote 1 da auditoria: CSP via meta no Painel Dev, login sem e-mail pré-preenchido e sem "Primeiro acesso" exposto (só com `?primeiro-acesso` no endereço), `npm ci` nos jobs com lockfile (desktop ainda sem lockfile próprio) e exportar segredos por OIDC, sem código em input público (exige o servidor do lote 1 no ar antes) | `apps/painel-dev/index.html`, `src/telas/Login.tsx`, `.github/workflows/painel.yml`, `.github/workflows/exportar-segredos.yml` |
| 2026-12-10 | Lista de downloads: novo grupo DroidNux (APK instalador do desktop Linux no Android, direto da versão apk-latest do GitHub, e página do projeto) | apps/painel-dev/src/telas/Aplicativos.tsx |
| 2026-12-10 | Lista de downloads: Vixial virou 15 Browser e ganhou o link do Linux (página de versões do GitHub) | apps/painel-dev/src/telas/Aplicativos.tsx |
| 2026-12-09 | Aba "Enviar ao DeepNux" (texto, link e arquivos para a Caixa de entrada, rotas `/entrada` do servidor) e "Compartilhar" do Android: o app aparece como "Enviar ao DeepNux" na lista de compartilhar e manda direto | `src/entrada.ts`, `src/compartilhar.ts`, `src/telas/EnviarDeepNux.tsx`, `android-widget/java/.../CompartilharPlugin.java`, `android-widget/aplicar.mjs` |
| 2026-12-09 | Botão de Linux nos projetos (Vlop Clean, DeepNux e VibeMusic Hub com .deb e AppImage); VibeMusic Hub na página de Links | `apps/painel-dev/src/telas/Projetos.tsx`, `Aplicativos.tsx` |
| 2026-12-06 | Teste `nomes.test.mjs`: barra nome antigo em texto visível (roda com os outros testes e na publicação) | `apps/painel-dev/teste/nomes.test.mjs`, `nomes.permitidos.json` |
| 2026-12-06 | Textos do painel: "Vênus" vira "Mayvis AI" e "Vênus Vitrine" vira "Mayvis Vitrine" | `apps/painel-dev/src/telas/*` |
| 2026-12-06 | Links: Valeny AI vira Mayvis AI; saem Voxix, V-Space e Vexperyon da página de Links (não são mais usados como apps soltos) | `apps/painel-dev/src/telas/Aplicativos.tsx` |
| 2026-12-06 | Nomes visíveis trocados no Painel Dev: Vindexial → Vlop Clean, Vortexial → RoyalHub (links de download e telas) | `apps/painel-dev/src/telas/` |
| 2026-12-05 | Brazzuca entrou em Projetos, Links e Usuários | telas/Projetos.tsx, telas/Aplicativos.tsx, telas/Usuarios.tsx |
| 2026-12-04 | Aetheris entrou em Projetos e na página de Links | telas/Projetos.tsx, telas/Aplicativos.tsx |
| 2026-12-03 | Links: versões Linux do Vindexial e do DeepNux; nomes atuais dos apps | telas/Aplicativos.tsx |
| 2026-12-03 | Escala Inteligente entrou na página de Links | telas/Aplicativos.tsx |
| 2026-12-02 | Projetos viram cartões pequenos (2 por linha no celular); tocar abre o projeto; das etapas concluídas aparecem só as 3 últimas | `apps/painel-dev/src/telas/Projetos.tsx` |
| 2026-12-02 | Ilha do Pixo no topo: mostra a situação dos builds e aceita comandos do próprio painel (situação, falhas, avisos, hoje, atualizar, abrir área). Não roda código nem publica | `apps/painel-dev/src/Ilha.tsx`, `ilha.ts` (teste `teste/ilha.test.mjs`) |
| 2026-11-30 | App fica entre as barras do Android; Usuários mostra fim do teste, último contato e último uso; Projetos mostra arquivados fora da contagem de builds | `apps/painel-dev/` |
| 2026-11-29 | Correção: a 1.64 fechava sozinha com o widget do Pixo (faltava a permissão ACCESS_NETWORK_STATE; o agendamento agora também não derruba o app) | `apps/painel-dev/android-widget/` |
| 29/11/2026 | Widget de teste do Pixo na tela inicial do Android (animado quadro a quadro ou parado), com cartão em Ajustes. Usa `/dev/widget` do servidor com chave própria. A pasta `android-widget/` entra no projeto Android gerado na compilação (o `MainActivity.java` agora mora lá) | `apps/painel-dev/android-widget/`, `src/pixo.ts`, `src/telas/CartaoPixo.tsx`, `painel.yml` |
| 2026-11-29 | Tela Instagram (aprovar, publicar, medir); no celular, logo no canto com o menu logo abaixo; fundo padrão com a marca do app | `apps/painel-dev/src/telas/Instagram.tsx`, `App.tsx`, `aparencia.ts`, `barra.css` |
| 28/11/2026 | Análise de segurança do código (CodeQL) a cada mudança e toda segunda; os avisos ficam na aba Security. Não usa segredos nem publica | `.github/workflows/codeql.yml` |
| 28/11/2026 | Dependabot ligado por arquivo: abre pedidos de atualização uma vez por mês; nada entra sozinho. Testar antes de aceitar, porque aceitar muda a main | `.github/dependabot.yml` |
| 28/11/2026 | Barra lateral em dois níveis (menu agrupado + atalhos) no lugar da barra de baixo, um só botão de atualizar no topo, vidro sobre imagem de fundo escolhida em Ajustes, contadores e cartões "Precisa de atenção", lista "Hoje", minigráficos no BI e opção de desligar vidro e movimento | `apps/painel-dev/src/Barra.tsx`, `barra.css`, `resumo.ts`, `pendencias.tsx`, `atalhos.ts`, `aparencia.ts`, `fundos/` |
| 28/11/2026 | Em Usuários: data em que o lojista assinou e mensagens de acompanhamento para copiar; aviso "Pós-venda" na faixa de avisos | `apps/painel-dev/src/telas/Usuarios.tsx` |
| 2026-11-28 | Botão "Liberar 60 dias de Vênus" em Usuários (busque o e-mail do lojista), filtro Cortesia e indicador "Em cortesia" em Assinaturas. | `apps/painel-dev/src/telas/Usuarios.tsx`, `Assinaturas.tsx`, `api.ts` |
| 2026-11-27 | Cartão "Backup das chaves dos APKs" na aba Cofre (gerar, copiar e restaurar; texto criptografado). Cenário `cofre-backup` no teste visual. | `apps/painel-dev/src/telas/Cofre.tsx`, `api.ts` |
| 2026-11-27 | Manual criado | `MANUAL.md` |
