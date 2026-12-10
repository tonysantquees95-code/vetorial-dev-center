import test from "node:test";
import assert from "node:assert/strict";
import { dadosDoTexto, ehLink, enviarItem, numeroDePartes, textoDoCompartilhado, MAX_ARQUIVO } from "../src/entrada.ts";

test("entrada: link sozinho vira link, o resto vira texto", () => {
  assert.equal(ehLink(" https://exemplo.com/a?b=1 "), true);
  assert.equal(ehLink("veja https://exemplo.com"), false);
  const l = dadosDoTexto("https://exemplo.com");
  assert.deepEqual([l.nome, l.tipo], ["link.txt", "link"]);
  const t = dadosDoTexto("  gh release create v1.1  ");
  assert.deepEqual([t.nome, t.tipo, new TextDecoder().decode(t.bytes)], ["texto.txt", "texto", "gh release create v1.1"]);
});

test("entrada: assunto e texto do compartilhar não se repetem", () => {
  assert.equal(textoDoCompartilhado("", "oi"), "oi");
  assert.equal(textoDoCompartilhado("Título", ""), "Título");
  assert.equal(textoDoCompartilhado("Título", "Título https://x.com"), "Título https://x.com");
  assert.equal(textoDoCompartilhado("Título", "https://x.com"), "Título\nhttps://x.com");
});

test("entrada: o envio cria o item, manda cada parte em ordem e conclui", async () => {
  const chamadas = [];
  globalThis.window = { dispatchEvent: () => true };
  globalThis.Event = class { constructor(n) { this.type = n; } };
  const api = {
    entradaCriar: async (nome, tipo, bytes) => { chamadas.push(["criar", nome, tipo, bytes]); return { id: "i1", parte: 4 }; },
    entradaParte: async (id, n, d) => { chamadas.push(["parte", id, n, d.length]); },
    entradaConcluir: async (id) => { chamadas.push(["concluir", id]); },
  };
  assert.equal(numeroDePartes(10, 4), 3);
  assert.equal(await enviarItem(api, "a.bin", "arquivo", new Uint8Array(10)), "a.bin");
  assert.deepEqual(chamadas, [["criar", "a.bin", "arquivo", 10], ["parte", "i1", 1, 4], ["parte", "i1", 2, 4], ["parte", "i1", 3, 2], ["concluir", "i1"]]);
  await assert.rejects(() => enviarItem(api, "vazio", "arquivo", new Uint8Array(0)), /vazio/);
  await assert.rejects(() => enviarItem(api, "grande", "arquivo", { length: MAX_ARQUIVO + 1 }), /25 MB/);
});
