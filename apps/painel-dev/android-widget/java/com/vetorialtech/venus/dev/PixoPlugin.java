package com.vetorialtech.venus.dev;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/** Ponte entre o painel e o widget do Pixo. */
@CapacitorPlugin(name = "Pixo")
public class PixoPlugin extends Plugin {
    private static String destino = "";

    static void guardarDestino(Intent i) {
        String a = i == null ? null : i.getStringExtra("pixo_aba");
        if ("projetos".equals(a) || "links".equals(a)) {
            destino = a;
            i.removeExtra("pixo_aba");
        }
    }

    private boolean podeFixar() {
        return Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(getContext()).isRequestPinAppWidgetSupported();
    }

    @PluginMethod
    public void situacao(PluginCall call) {
        Context c = getContext();
        JSONObject o = PixoDados.ler(c);
        JSObject r = new JSObject();
        r.put("widgets", PixoWidget.ids(c).length);
        r.put("podeFixar", podeFixar());
        r.put("animado", o.optBoolean("animado", true));
        r.put("demo", o.optString("demo"));
        r.put("temChave", !o.optString("chave").isEmpty());
        r.put("expira", o.optLong("expira"));
        r.put("lidoEm", o.optLong("lidoEm"));
        call.resolve(r);
    }

    @PluginMethod
    public void configurar(PluginCall call) {
        String url = call.getString("url", ""), chave = call.getString("chave", "");
        long expira = call.getData().optLong("expira");
        if (!url.startsWith("https://") || chave.isEmpty()) {
            call.reject("Endereço ou chave inválidos.");
            return;
        }
        Context c = getContext();
        PixoDados.mudar(c, o -> { o.put("url", url); o.put("chave", chave); o.put("expira", expira); o.put("recusada", false); });
        PixoWidget.redesenhar(c);
        if (PixoWidget.ids(c).length > 0) {
            PixoAtualiza.agendar(c);
            PixoAtualiza.agora(c);
        }
        call.resolve();
    }

    /** Sair do painel: apaga a chave e a leitura daqui e devolve a chave para o app apagar no servidor. */
    @PluginMethod
    public void desligar(PluginCall call) {
        Context c = getContext();
        JSObject r = new JSObject();
        r.put("chave", PixoDados.ler(c).optString("chave"));
        PixoDados.mudar(c, o -> { o.remove("chave"); o.remove("expira"); o.remove("resumo"); o.remove("lidoEm"); o.put("recusada", false); o.put("demo", ""); });
        PixoWidget.redesenhar(c);
        call.resolve(r);
    }

    @PluginMethod
    public void definir(PluginCall call) {
        Boolean animado = call.getBoolean("animado");
        String demo = call.getString("demo");
        Context c = getContext();
        PixoDados.mudar(c, o -> {
            if (animado != null) o.put("animado", animado.booleanValue());
            if (demo != null) o.put("demo", PixoEstado.humorValido(demo) ? demo : "");
        });
        PixoWidget.redesenhar(c);
        call.resolve();
    }

    @PluginMethod
    public void atualizar(PluginCall call) {
        PixoAtualiza.agora(getContext());
        call.resolve();
    }

    @PluginMethod
    public void fixar(PluginCall call) {
        JSObject r = new JSObject();
        boolean pediu = false;
        if (Build.VERSION.SDK_INT >= 26 && podeFixar()) {
            pediu = AppWidgetManager.getInstance(getContext()).requestPinAppWidget(new ComponentName(getContext(), PixoWidget.class), null, null);
        }
        r.put("pediu", pediu);
        call.resolve(r);
    }

    @PluginMethod
    public void destino(PluginCall call) {
        JSObject r = new JSObject();
        r.put("aba", destino);
        destino = "";
        call.resolve(r);
    }
}
