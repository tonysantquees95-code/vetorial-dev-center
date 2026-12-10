package com.vetorialtech.venus.dev;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PixoPlugin.class);
        registerPlugin(CompartilharPlugin.class);
        super.onCreate(savedInstanceState);
        PixoPlugin.guardarDestino(getIntent());
        CompartilharPlugin.guardar(getIntent());
        ficarEntreAsBarras();
        // O Capacitor não trata o "voltar" do aparelho: sem isto o app fecha. Aqui ele anda no histórico (abas) e só sai na última tela.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge() == null ? null : getBridge().getWebView();
                if (w != null && w.canGoBack()) { w.goBack(); return; }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
            }
        });
    }

    // No Android 15 e 16 o app é desenhado por baixo das barras do sistema. Aqui o conteúdo fica entre a barra de
    // notificações e a de navegação (e acima do teclado). Os recuos são consumidos para a página não recuar duas vezes.
    private void ficarEntreAsBarras() {
        View raiz = findViewById(android.R.id.content);
        raiz.setBackgroundColor(Color.parseColor("#070B14"));
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setAppearanceLightStatusBars(false);
        barras.setAppearanceLightNavigationBars(false);
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, insets) -> {
            Insets r = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(r.left, r.top, r.right, r.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        PixoPlugin.guardarDestino(intent);
        CompartilharPlugin.guardar(intent);
    }
}
