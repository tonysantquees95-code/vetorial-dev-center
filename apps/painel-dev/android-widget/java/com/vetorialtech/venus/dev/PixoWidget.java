package com.vetorialtech.venus.dev;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

public class PixoWidget extends AppWidgetProvider {
    static final String ATUALIZAR = "com.vetorialtech.venus.dev.PIXO_ATUALIZAR";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) desenhar(c, m, id);
        PixoAtualiza.agendar(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opcoes) {
        desenhar(c, m, id);
    }

    @Override
    public void onEnabled(Context c) {
        PixoAtualiza.agendar(c);
        PixoAtualiza.agora(c);
    }

    @Override
    public void onDisabled(Context c) {
        PixoAtualiza.cancelar(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (ATUALIZAR.equals(i.getAction())) {
            PixoDados.mudar(c, o -> o.put("demo", ""));
            redesenhar(c);
            PixoAtualiza.agora(c);
            return;
        }
        super.onReceive(c, i);
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, PixoWidget.class));
    }

    static void redesenhar(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : ids(c)) desenhar(c, m, id);
    }

    private static void desenhar(Context c, AppWidgetManager m, int id) {
        JSONObject o = PixoDados.ler(c);
        String demo = o.optString("demo");
        PixoEstado e = PixoEstado.humorValido(demo) ? PixoEstado.demonstracao(demo) : PixoEstado.de(PixoDados.leitura(o), System.currentTimeMillis());
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> tamanhos = new LinkedHashMap<>();
            tamanhos.put(new SizeF(110f, 40f), montar(c, o, e, false));
            tamanhos.put(new SizeF(250f, 170f), montar(c, o, e, true));
            m.updateAppWidget(id, new RemoteViews(tamanhos));
        } else {
            Bundle b = m.getAppWidgetOptions(id);
            m.updateAppWidget(id, montar(c, o, e, b.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) >= 170));
        }
    }

    private static RemoteViews montar(Context c, JSONObject o, PixoEstado e, boolean grande) {
        RemoteViews v = new RemoteViews(c.getPackageName(), grande ? R.layout.pixo_grande : R.layout.pixo_pequeno);
        boolean animado = o.optBoolean("animado", true);
        // só o Pixo da situação atual entra no widget: assim a tela inicial não carrega todos os quadros
        v.removeAllViews(R.id.pixo_lugar);
        v.addView(R.id.pixo_lugar, new RemoteViews(c.getPackageName(), animado ? animacaoDe(e.humor) : R.layout.pixo_parado));
        if (!animado) v.setImageViewResource(R.id.pixo_imagem, paradoDe(e.humor));
        v.setTextViewText(R.id.pixo_titulo, e.titulo);
        v.setTextViewText(R.id.pixo_detalhe, e.detalhe);
        v.setTextColor(R.id.pixo_ponto, corDe(e.humor));
        v.setContentDescription(R.id.pixo_raiz, "Pixo: " + e.titulo + ". " + e.detalhe);

        String link = PixoDados.linkDaFalha(o);
        PendingIntent falha = "falhou".equals(e.humor) && o.optString("demo").isEmpty() && PixoEstado.linkSeguro(link)
                ? PendingIntent.getActivity(c, 4, new Intent(Intent.ACTION_VIEW, Uri.parse(link)), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
                : abrir(c, 2, "projetos");
        v.setOnClickPendingIntent(R.id.pixo_cabeca, "falhou".equals(e.humor) ? falha : abrir(c, 1, "projetos"));
        if (grande) {
            v.setOnClickPendingIntent(R.id.pixo_builds, abrir(c, 1, "projetos"));
            v.setOnClickPendingIntent(R.id.pixo_falha, falha);
            v.setOnClickPendingIntent(R.id.pixo_apk, abrir(c, 3, "links"));
            v.setOnClickPendingIntent(R.id.pixo_atualizar, PendingIntent.getBroadcast(c, 5, new Intent(c, PixoWidget.class).setAction(ATUALIZAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            long lido = o.optLong("lidoEm");
            String quando = !o.optString("demo").isEmpty() ? "modo de teste" : lido > 0 ? "lido às " + new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(lido)) : "ainda sem leitura";
            v.setTextViewText(R.id.pixo_rodape, "PC: ainda sem ligação · " + quando);
            v.setViewVisibility(R.id.pixo_rodape, View.VISIBLE);
        }
        return v;
    }

    private static PendingIntent abrir(Context c, int codigo, String aba) {
        Intent i = new Intent(c, MainActivity.class)
                .setAction("com.vetorialtech.venus.dev.PIXO_" + aba)
                .putExtra("pixo_aba", aba)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static int animacaoDe(String h) {
        switch (h) {
            case "ok": return R.layout.pixo_anim_ok;
            case "rodando": return R.layout.pixo_anim_rodando;
            case "falhou": return R.layout.pixo_anim_falhou;
            case "pc": return R.layout.pixo_anim_pc;
            default: return R.layout.pixo_anim_dormindo;
        }
    }

    private static int paradoDe(String h) {
        switch (h) {
            case "ok": return R.drawable.pixo_ok_0;
            case "rodando": return R.drawable.pixo_rodando_1;
            case "falhou": return R.drawable.pixo_falhou_0;
            case "pc": return R.drawable.pixo_pc_0;
            default: return R.drawable.pixo_dormindo_3;
        }
    }

    private static int corDe(String h) {
        switch (h) {
            case "ok": return 0xFF7DFFC0;
            case "rodando": return 0xFF5EE7FF;
            case "falhou": return 0xFFFF7D8F;
            case "pc": return 0xFFC86BFF;
            default: return 0xFF8F9BD6;
        }
    }
}
