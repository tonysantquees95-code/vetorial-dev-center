package com.vetorialtech.venus.dev;

import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/** "Compartilhar" do Android: guarda o que chegou e entrega à página, que manda para a Caixa de entrada do DeepNux. */
@CapacitorPlugin(name = "Compartilhar")
public class CompartilharPlugin extends Plugin {
    private static final int MAX_PEDACO = 1024 * 1024;
    private static String texto = "";
    private static String assunto = "";
    private static final List<Uri> arquivos = new ArrayList<>();
    private static InputStream aberto = null;
    private static int abertoIndice = -1;
    private static long abertoPos = 0;

    /** Chamado quando o app abre (ou volta) por um compartilhamento. Outras aberturas não mexem no que já está guardado. */
    @SuppressWarnings({"deprecation", "unchecked"})
    static synchronized void guardar(Intent i) {
        if (i == null) return;
        String acao = i.getAction();
        boolean um = Intent.ACTION_SEND.equals(acao), varios = Intent.ACTION_SEND_MULTIPLE.equals(acao);
        if (!um && !varios) return;
        fechar();
        texto = "";
        assunto = "";
        arquivos.clear();
        CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
        CharSequence a = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT);
        if (t != null) texto = t.toString();
        if (a != null) assunto = a.toString();
        if (um) {
            Uri u = Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class) : (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) arquivos.add(u);
        } else {
            ArrayList<Uri> l = Build.VERSION.SDK_INT >= 33 ? i.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class) : i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) for (Uri u : l) if (u != null) arquivos.add(u);
        }
        // a ação some do intent: girar a tela ou voltar ao app não reenvia o mesmo compartilhamento
        i.setAction(Intent.ACTION_MAIN);
    }

    private static void fechar() {
        try { if (aberto != null) aberto.close(); } catch (Exception e) { /* já fechado */ }
        aberto = null;
        abertoIndice = -1;
        abertoPos = 0;
    }

    private String nomeDe(Uri u) {
        String nome = null;
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) nome = c.getString(0);
        } catch (Exception e) { /* sem nome */ }
        if (nome == null || nome.isEmpty()) { String p = u.getLastPathSegment(); nome = p == null ? "arquivo" : p; }
        return nome;
    }

    private long tamanhoDe(Uri u) {
        long n = -1;
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.SIZE }, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) n = c.getLong(0);
        } catch (Exception e) { /* sem tamanho */ }
        return n;
    }

    @PluginMethod
    public synchronized void pegar(PluginCall call) {
        JSObject r = new JSObject();
        r.put("texto", texto);
        r.put("assunto", assunto);
        JSArray lista = new JSArray();
        ContentResolver cr = getContext().getContentResolver();
        for (int n = 0; n < arquivos.size(); n++) {
            Uri u = arquivos.get(n);
            JSObject f = new JSObject();
            String mime = cr.getType(u);
            f.put("indice", n);
            f.put("nome", nomeDe(u));
            f.put("mime", mime == null ? "" : mime);
            f.put("tamanho", tamanhoDe(u));
            lista.put(f);
        }
        r.put("arquivos", lista);
        call.resolve(r);
    }

    /** Lê o pedaço seguinte do arquivo (em ordem, sem voltar): a página junta tudo e manda por partes ao servidor. */
    @PluginMethod
    public synchronized void ler(PluginCall call) {
        Integer indice = call.getInt("indice");
        Long inicio = call.getLong("inicio", 0L);
        Integer pedido = call.getInt("tamanho", MAX_PEDACO);
        if (indice == null || indice < 0 || indice >= arquivos.size()) { call.reject("Arquivo não encontrado."); return; }
        int quanto = Math.max(1, Math.min(pedido == null ? MAX_PEDACO : pedido, MAX_PEDACO));
        try {
            if (aberto == null || abertoIndice != indice || abertoPos != inicio) {
                fechar();
                aberto = getContext().getContentResolver().openInputStream(arquivos.get(indice));
                if (aberto == null) { call.reject("Não consegui abrir o arquivo."); return; }
                abertoIndice = indice;
                long falta = inicio;
                while (falta > 0) { long p = aberto.skip(falta); if (p <= 0) break; falta -= p; }
                abertoPos = inicio - falta;
            }
            byte[] buf = new byte[quanto];
            int lidos = 0;
            while (lidos < quanto) { int n = aberto.read(buf, lidos, quanto - lidos); if (n < 0) break; lidos += n; }
            abertoPos += lidos;
            byte[] saida = lidos == quanto ? buf : java.util.Arrays.copyOf(buf, lidos);
            JSObject r = new JSObject();
            r.put("dados", Base64.encodeToString(saida, Base64.NO_WRAP));
            r.put("lidos", lidos);
            call.resolve(r);
        } catch (Exception e) {
            fechar();
            call.reject("Não consegui ler o arquivo compartilhado.");
        }
    }

    @PluginMethod
    public synchronized void limpar(PluginCall call) {
        fechar();
        texto = "";
        assunto = "";
        arquivos.clear();
        call.resolve();
    }
}
