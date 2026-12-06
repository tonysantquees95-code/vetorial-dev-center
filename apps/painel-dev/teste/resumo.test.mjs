// Pendências do painel: o mesmo cálculo alimenta o menu, os cartões e a lista "Hoje".
import test from "node:test";
import assert from "node:assert/strict";
import { itensDeHoje, mensagensDeHoje, pendencias } from "../src/resumo.ts";

const agora = Date.parse("2026-11-28T15:00:00-03:00");
const painel = { projetos: [{ nome: "Vortex", estadoBuild: "falhou" }, { nome: "Mayvis AI", estadoBuild: "ok" }] };
const feedback = { apps: { venus: "Mayvis AI" }, resumo: { novos: 2 }, relatos: [{ status: "novo", tipo: "problema", app: "venus", texto: "Travou" }, { status: "novo", tipo: "ideia", app: "venus", texto: "x" }] };
const usuarios = { usuarios: [{ nome: "Ana", situacao: "cortesia", liberacao: { mensagens: [{ quando: agora, rotulo: "Dia 7" }, { quando: agora + 86_400_000 * 3, rotulo: "Dia 10" }] } }, { nome: "Bia", situacao: "teste", liberacao: { mensagens: [{ quando: agora, rotulo: "Dia 7" }] } }] };
const tudo = { painel, feedback, usuarios, assinaturas: { vencendoEm7: 1 } };

test("conta só o que está pendente de verdade", () => {
  assert.deepEqual(pendencias(tudo, agora).map((p) => p.n), [1, 2, 1, 1]);
  assert.equal(mensagensDeHoje(usuarios, agora).length, 1);
  assert.equal(itensDeHoje(tudo, agora).length, 4);
});

test("sem leitura vira traço, nunca zero", () => {
  const nada = { painel: null, feedback: null, assinaturas: null, usuarios: null };
  assert.deepEqual(pendencias(nada, agora).map((p) => p.n), [null, null, null, null]);
  assert.deepEqual(itensDeHoje(nada, agora), []);
});

test("projeto que não deu para ler no GitHub não vira 'nenhuma falha'", () => {
  const p = { projetos: [{ nome: "A", estadoBuild: "desconhecido", aviso: "Não consegui ler" }] };
  assert.equal(pendencias({ ...tudo, painel: p }, agora)[0].n, null);
});
