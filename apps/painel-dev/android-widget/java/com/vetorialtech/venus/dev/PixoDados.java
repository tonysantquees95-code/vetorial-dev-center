package com.vetorialtech.venus.dev;

import android.content.Context;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Guarda a chave e a última leitura numa pasta que não vai para o backup do aparelho. */
final class PixoDados {
    private PixoDados() {}

    private static File arquivo(Context c) {
        return new File(c.getNoBackupFilesDir(), "pixo.json");
    }

    static synchronized JSONObject ler(Context c) {
        try (FileInputStream in = new FileInputStream(arquivo(c))) {
            byte[] b = new byte[(int) arquivo(c).length()];
            int n = 0, r;
            while (n < b.length && (r = in.read(b, n, b.length - n)) > 0) n += r;
            return new JSONObject(new String(b, 0, n, StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            return new JSONObject();
        }
    }

    interface Mudanca { void em(JSONObject o) throws JSONException; }

    static synchronized void mudar(Context c, Mudanca m) {
        JSONObject o = ler(c);
        try {
            m.em(o);
        } catch (JSONException e) {
            return;
        }
        try (FileOutputStream out = new FileOutputStream(arquivo(c))) {
            out.write(o.toString().getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            // sem espaço: a próxima leitura recomeça
        }
    }

    static PixoEstado.Leitura leitura(JSONObject o) {
        PixoEstado.Leitura l = new PixoEstado.Leitura();
        l.temChave = !o.optString("chave").isEmpty();
        l.recusada = o.optBoolean("recusada");
        JSONObject r = o.optJSONObject("resumo");
        if (r == null) return l;
        l.lidoEm = o.optLong("lidoEm");
        l.semLeitura = r.optInt("semLeitura");
        l.lidos = r.optInt("lidos");
        JSONArray f = r.optJSONArray("falhas"), a = r.optJSONArray("rodando");
        l.falhas = f == null ? 0 : f.length();
        l.rodando = a == null ? 0 : a.length();
        l.primeiraFalha = primeiro(f);
        l.primeiroRodando = primeiro(a);
        return l;
    }

    private static String primeiro(JSONArray a) {
        JSONObject x = a == null ? null : a.optJSONObject(0);
        return x == null ? "" : x.optString("projeto") + " · " + x.optString("fluxo");
    }

    static String linkDaFalha(JSONObject o) {
        JSONObject r = o.optJSONObject("resumo");
        JSONArray f = r == null ? null : r.optJSONArray("falhas");
        JSONObject x = f == null ? null : f.optJSONObject(0);
        return x == null ? "" : x.optString("url");
    }
}
