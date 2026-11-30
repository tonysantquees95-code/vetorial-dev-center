package com.vetorialtech.venus.dev;

/** O que o widget mostra, a partir da última leitura. Sem nada do Android, para ser testado no computador. */
public final class PixoEstado {
    /** Leitura mais velha que isto não vale como notícia: o Pixo dorme. */
    public static final long VELHA_MS = 60L * 60_000;
    public static final String[] HUMORES = {"ok", "rodando", "falhou", "pc", "dormindo"};

    public final String humor, titulo, detalhe;

    PixoEstado(String humor, String titulo, String detalhe) {
        this.humor = humor;
        this.titulo = titulo;
        this.detalhe = detalhe;
    }

    public static final class Leitura {
        public boolean temChave, recusada;
        public long lidoEm; // 0 = nunca leu
        public int falhas, rodando, semLeitura, lidos;
        public String primeiraFalha = "", primeiroRodando = "";
    }

    public static boolean humorValido(String h) {
        for (String x : HUMORES) if (x.equals(h)) return true;
        return false;
    }

    /** Situações de exemplo, usadas só pelo botão de teste nos Ajustes. */
    public static PixoEstado demonstracao(String humor) {
        switch (humor) {
            case "ok": return new PixoEstado("ok", "Tudo certo", "Teste: nenhum build falhou.");
            case "rodando": return new PixoEstado("rodando", "Build rodando", "Teste: compilando um app.");
            case "falhou": return new PixoEstado("falhou", "Um build falhou", "Teste: parou nos testes.");
            case "pc": return new PixoEstado("pc", "PC conectado", "Teste: V-Space aberto.");
            default: return new PixoEstado("dormindo", "PC desconectado", "Teste: o Pixo está dormindo.");
        }
    }

    public static PixoEstado de(Leitura l, long agora) {
        if (l.recusada) return new PixoEstado("dormindo", "Reconectar", "Abra o Painel Dev.");
        if (l.lidoEm <= 0) {
            return l.temChave ? new PixoEstado("dormindo", "Buscando notícias", "Toque em Atualizar.")
                    : new PixoEstado("dormindo", "Ligar o widget", "Abra o Painel Dev e entre.");
        }
        if (agora - l.lidoEm > VELHA_MS) return new PixoEstado("dormindo", "Sem notícia recente", "Última leitura " + ha(agora - l.lidoEm) + ".");
        if (l.falhas > 0) {
            String t = l.falhas == 1 ? "Um build falhou" : l.falhas + " builds falharam";
            String d = l.primeiraFalha + (l.rodando > 0 ? " · " + l.rodando + " rodando" : "");
            return new PixoEstado("falhou", t, d);
        }
        if (l.rodando > 0) {
            String t = l.rodando == 1 ? "Build rodando" : l.rodando + " builds rodando";
            return new PixoEstado("rodando", t, l.primeiroRodando);
        }
        // nunca dizer "tudo certo" com projeto sem leitura
        if (l.semLeitura > 0 || l.lidos == 0) {
            return new PixoEstado("dormindo", "Leitura incompleta", l.semLeitura == 1 ? "1 projeto sem resposta." : l.semLeitura > 1 ? l.semLeitura + " projetos sem resposta." : "Nenhum projeto lido.");
        }
        return new PixoEstado("ok", "Tudo certo", "Nada falhou nem está rodando.");
    }

    static String ha(long ms) {
        long m = ms / 60_000;
        if (m < 60) return "há " + m + " min";
        long h = m / 60;
        return h < 48 ? "há " + h + " h" : "há " + (h / 24) + " dias";
    }

    /** Só abre no navegador páginas do GitHub. */
    public static boolean linkSeguro(String url) {
        return url != null && url.startsWith("https://github.com/");
    }
}
