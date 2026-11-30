// Coloca o widget do Pixo no projeto Android, que é gerado do zero a cada compilação (cap add android).
// Uso: node android-widget/aplicar.mjs [pasta app/src/main]
import { cpSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const aqui = fileURLToPath(new URL(".", import.meta.url));
const principal = process.argv[2] || join(aqui, "..", "android", "app", "src", "main");

export const COMPONENTES = `
        <receiver android:name=".PixoWidget" android:label="@string/pixo_nome" android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/pixo_widget_info" />
        </receiver>
        <service android:name=".PixoAtualiza" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false" />
`;

// Sem ela, no Android 14 ou mais novo, agendar uma busca que exige internet lança SecurityException e derruba o app (aconteceu na 1.64).
export const PERMISSAO_DE_REDE = '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />';

export function manifestoComPixo(x) {
  if (x.includes(".PixoWidget")) return x;
  if (!x.includes("</application>")) throw new Error("AndroidManifest.xml sem </application>");
  const comRede = x.includes("android.permission.ACCESS_NETWORK_STATE") ? x : x.replace("<application", `${PERMISSAO_DE_REDE}\n    <application`);
  return comRede.replace("</application>", `${COMPONENTES}    </application>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifesto = join(principal, "AndroidManifest.xml");
  const novo = manifestoComPixo(readFileSync(manifesto, "utf8"));
  rmSync(join(principal, "java/com/vetorialtech/venus/dev/MainActivity.java"), { force: true });
  cpSync(join(aqui, "java"), join(principal, "java"), { recursive: true });
  cpSync(join(aqui, "res"), join(principal, "res"), { recursive: true });
  writeFileSync(manifesto, novo);
  console.log("Widget do Pixo aplicado em", principal);
}
