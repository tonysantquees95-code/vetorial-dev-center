// Ilha do Pixo: situação mostrada e comandos aceitos.
import test from "node:test";
import assert from "node:assert/strict";
import { responder, situacao } from "../src/ilha.ts";

const p = (nome, estadoBuild, extra = {}) => ({ id: nome, nome, estadoBuild, conectado: true, builds: [], ...extra });
const painel = (...projetos) => ({ projetos });
const areas = [{ id: "projetos", rotulo: "Projetos" }, { id: "links", rotulo: "Links e atalhos" }, { id: "cofre", rotulo: "Cofre" }];
const ctx = (x = {}) => ({ painel: painel(p("Mayvis AI", "ok")), alertas: { novos: 0, alertas: [] }, hoje: [], areas, ...x });

test("situação: falha vence rodando, e nunca diz tudo certo sem leitura", () => {
  assert.equal(situacao(null).humor, "dormindo");
  assert.equal(situacao(painel(p("A", "falhou"), p("B", "rodando"))).humor, "falhou");
  assert.equal(situacao(painel(p("B", "rodando"))).humor, "rodando");
  assert.equal(situacao(painel(p("A", "ok"), p("B", "desconhecido"))).titulo, "Leitura incompleta");
  assert.equal(situacao(painel(p("A", "ok"), p("B", "ok", { aviso: "GitHub fora" }))).humor, "dormindo");
  assert.equal(situacao(painel(p("A", "ok"), p("Velho", "arquivado"))).humor, "ok");
});

test("comandos sobre builds", () => {
  assert.match(responder("Teve falha?", ctx({ painel: painel(p("Vortex", "falhou")) })).texto, /Vortex/);
  assert.equal(responder("falhas", ctx()).texto, "Nenhum build com falha.");
  assert.match(responder("falhas", ctx({ painel: painel(p("A", "desconhecido")) })).texto, /incompleta/);
  assert.match(responder("o que está compilando", ctx({ painel: painel(p("A", "rodando", { compilando: { percentual: 40 } })) })).texto, /A \(40%\)/);
  assert.match(responder("Situação", ctx()).texto, /Tudo certo/);
});

test("abrir área, avisos e atualizar", () => {
  assert.equal(responder("abrir o cofre", ctx()).ir, "cofre");
  assert.equal(responder("abre links", ctx()).ir, "links");
  assert.equal(responder("abrir nada", ctx()).ir, undefined);
  assert.equal(responder("atualizar", ctx()).acao, "atualizar");
  assert.equal(responder("marcar avisos como vistos", ctx()).acao, undefined);
  assert.equal(responder("marcar avisos como vistos", ctx({ alertas: { novos: 2, alertas: [] } })).acao, "marcar-vistos");
  assert.match(responder("avisos", ctx({ alertas: null })).texto, /não consegui/);
});

test("pedido desconhecido não faz nada", () => {
  const r = responder("publique o app agora", ctx());
  assert.equal(r.acao, undefined);
  assert.equal(r.ir, undefined);
  assert.match(r.texto, /Ainda não sei/);
});
