package com.vetorialtech.venus.dev;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** Busca o resumo dos builds em segundo plano: a cada 15 minutos (o Android pode atrasar) e quando se toca em Atualizar. */
public class PixoAtualiza extends JobService {
    private static final int PERIODICO = 7101, UMA_VEZ = 7102;

    private static JobInfo.Builder base(Context c, int id) {
        return new JobInfo.Builder(id, new ComponentName(c, PixoAtualiza.class));
    }

    static void agendar(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s == null || s.getPendingJob(PERIODICO) != null) return;
        marcar(s, base(c, PERIODICO).setPeriodic(15 * 60_000L));
    }

    static void agora(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s != null) marcar(s, base(c, UMA_VEZ).setMinimumLatency(0).setOverrideDeadline(3_000));
    }

    /** O widget é um extra: se o Android recusar o agendamento, ele fica sem atualizar, mas o app não pode cair. */
    private static void marcar(JobScheduler s, JobInfo.Builder pedido) {
        try {
            s.schedule(pedido.setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
        } catch (RuntimeException e) {
            Log.w("Pixo", "O Android recusou o agendamento", e);
        }
    }

    static void cancelar(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s == null) return;
        s.cancel(PERIODICO);
        s.cancel(UMA_VEZ);
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        Context c = getApplicationContext();
        new Thread(() -> {
            buscar(c);
            PixoWidget.redesenhar(c);
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return false;
    }

    static void buscar(Context c) {
        JSONObject o = PixoDados.ler(c);
        String chave = o.optString("chave"), url = o.optString("url");
        if (chave.isEmpty() || !url.startsWith("https://")) return;
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(url + "/dev/widget").openConnection();
            h.setInstanceFollowRedirects(false); // a chave nunca segue para outro endereço
            h.setConnectTimeout(15_000);
            h.setReadTimeout(25_000);
            h.setRequestProperty("authorization", "Bearer " + chave);
            int s = h.getResponseCode();
            if (s == 401 || s == 403) {
                PixoDados.mudar(c, x -> { if (chave.equals(x.optString("chave"))) { x.remove("chave"); x.remove("resumo"); x.put("recusada", true); } });
                return;
            }
            if (s != 200) return;
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            try (InputStream in = h.getInputStream()) {
                byte[] t = new byte[4096];
                int n;
                while ((n = in.read(t)) > 0 && b.size() < 200_000) b.write(t, 0, n);
            }
            JSONObject resumo = new JSONObject(new String(b.toByteArray(), StandardCharsets.UTF_8));
            if (!resumo.has("falhas")) return;
            // se a pessoa saiu enquanto a resposta vinha, nada é gravado
            PixoDados.mudar(c, x -> { if (chave.equals(x.optString("chave"))) { x.put("resumo", resumo); x.put("lidoEm", System.currentTimeMillis()); x.put("recusada", false); } });
        } catch (IOException | JSONException e) {
            // sem internet ou resposta estranha: fica a leitura anterior, que envelhece sozinha
        } finally {
            if (h != null) h.disconnect();
        }
    }
}
