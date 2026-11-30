package com.vetorialtech.venus.dev;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PixoPlugin.class);
        super.onCreate(savedInstanceState);
        PixoPlugin.guardarDestino(getIntent());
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

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        PixoPlugin.guardarDestino(intent);
    }
}
