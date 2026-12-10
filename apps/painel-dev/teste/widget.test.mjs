import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { manifestoComCompartilhar, manifestoComPixo } from "../android-widget/aplicar.mjs";

const W = fileURLToPath(new URL("../android-widget/", import.meta.url));
const ler = (c) => readFileSync(join(W, c), "utf8");
const temJava = spawnSync("javac", ["-version"]).status === 0;

test("widget: o que o Pixo mostra (compila e roda a regra em Java)", { skip: !temJava && "sem Java nesta máquina" }, () => {
  const saida = mkdtempSync(join(tmpdir(), "pixo-"));
  try {
    execFileSync("javac", ["-encoding", "utf-8", "-d", saida, join(W, "java/com/vetorialtech/venus/dev/PixoEstado.java"), join(W, "teste/EstadoTeste.java")]);
    assert.match(execFileSync("java", ["-Dfile.encoding=UTF-8", "-cp", saida, "EstadoTeste"]).toString(), /tudo certo/);
  } finally { rmSync(saida, { recursive: true, force: true }); }
});

test("widget: os layouts só usam peças que o Android aceita em widget", () => {
  const aceitas = new Set(["LinearLayout", "FrameLayout", "TextView", "ImageView", "ProgressBar"]);
  for (const f of readdirSync(join(W, "res/layout"))) {
    for (const m of ler(`res/layout/${f}`).matchAll(/<([A-Za-z][\w.]*)/g)) assert.ok(aceitas.has(m[1]), `${f}: <${m[1]}>`);
  }
});

test("widget: toda animação tem os quadros e todo desenho citado existe", () => {
  const desenhos = new Set(["drawable", "drawable-nodpi"].flatMap((d) => readdirSync(join(W, "res", d))).map((f) => f.replace(/\.\w+$/, "")));
  const textos = ["res/layout", "res/drawable", "res/xml"].flatMap((d) => readdirSync(join(W, d)).map((f) => ler(`${d}/${f}`)));
  for (const t of textos) for (const m of t.matchAll(/@drawable\/(\w+)/g)) assert.ok(desenhos.has(m[1]), `falta o desenho ${m[1]}`);
  const java = readdirSync(join(W, "java/com/vetorialtech/venus/dev")).map((f) => ler(`java/com/vetorialtech/venus/dev/${f}`)).join("\n");
  for (const m of java.matchAll(/R\.drawable\.(\w+)/g)) assert.ok(desenhos.has(m[1]), `falta o desenho ${m[1]}`);
  for (const m of java.matchAll(/R\.layout\.(\w+)/g)) assert.ok(existsSync(join(W, `res/layout/${m[1]}.xml`)), `falta o layout ${m[1]}`);
  const ids = new Set(textos.flatMap((t) => [...t.matchAll(/@\+id\/(\w+)/g)].map((m) => m[1])));
  for (const m of java.matchAll(/(?<!android\.)R\.id\.(\w+)/g)) assert.ok(ids.has(m[1]), `falta o id ${m[1]}`);
});

test("widget: entra no manifesto sem componente exposto e uma vez só", () => {
  const x = manifestoComPixo("<manifest><application></application></manifest>");
  assert.ok(x.includes(".PixoWidget") && x.includes("BIND_JOB_SERVICE"));
  assert.ok(!x.includes('android:exported="true"'));
  assert.equal(manifestoComPixo(x), x);
});

test("widget: o manifesto leva a permissão que o agendamento com internet exige (Android 14+)", () => {
  const x = manifestoComPixo('<manifest><uses-permission android:name="android.permission.INTERNET" /><application></application></manifest>');
  assert.equal(x.split("android.permission.ACCESS_NETWORK_STATE").length, 2);
  assert.ok(x.indexOf("ACCESS_NETWORK_STATE") < x.indexOf("<application"));
  assert.equal(manifestoComPixo(x), x);
});

test("compartilhar: o app aparece como Enviar ao DeepNux, aceita texto e arquivos e entra uma vez só", () => {
  const base = '<manifest><application><activity android:name="com.vetorialtech.venus.dev.MainActivity" android:exported="true"></activity></application></manifest>';
  const x = manifestoComCompartilhar(base);
  assert.ok(x.includes('android:label="Enviar ao DeepNux"') && x.includes('android:targetActivity="com.vetorialtech.venus.dev.MainActivity"'));
  for (const a of ["android.intent.action.SEND\"", "android.intent.action.SEND_MULTIPLE"]) assert.ok(x.includes(a), a);
  assert.ok(x.includes('android:mimeType="text/plain"') && x.includes('android:mimeType="*/*"'));
  assert.equal(x.split("<activity-alias").length, 2);
  assert.equal(manifestoComCompartilhar(x), x);
  assert.throws(() => manifestoComCompartilhar("<manifest><application></application></manifest>"));
});

test("compartilhar: o plugin e a MainActivity estão ligados", () => {
  const j = (n) => ler(`java/com/vetorialtech/venus/dev/${n}.java`);
  assert.match(j("CompartilharPlugin"), /@CapacitorPlugin\(name = "Compartilhar"\)/);
  assert.match(j("MainActivity"), /registerPlugin\(CompartilharPlugin\.class\)/);
  assert.equal(j("MainActivity").split("CompartilharPlugin.guardar(").length, 3);
});
