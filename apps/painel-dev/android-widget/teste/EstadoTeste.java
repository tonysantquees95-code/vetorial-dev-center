import com.vetorialtech.venus.dev.PixoEstado;

public class EstadoTeste {
    static void igual(Object a, Object b, String o) {
        if (!a.equals(b)) throw new AssertionError(o + ": esperava " + b + ", veio " + a);
    }
    static PixoEstado.Leitura leitura() {
        PixoEstado.Leitura l = new PixoEstado.Leitura();
        l.temChave = true;
        l.lidoEm = 1_000_000;
        l.lidos = 10;
        return l;
    }
    public static void main(String[] args) {
        long agora = 1_000_000 + 60_000;
        PixoEstado.Leitura l = leitura();
        igual(PixoEstado.de(l, agora).humor, "ok", "tudo certo");
        l.semLeitura = 2;
        igual(PixoEstado.de(l, agora).humor, "dormindo", "sem leitura nunca é tudo certo");
        l.rodando = 1; l.primeiroRodando = "Vindex · app.yml";
        igual(PixoEstado.de(l, agora).humor, "rodando", "rodando");
        l.falhas = 2; l.primeiraFalha = "Vyntem · app.yml";
        igual(PixoEstado.de(l, agora).titulo, "2 builds falharam", "falha vem antes");
        igual(PixoEstado.de(l, agora).detalhe, "Vyntem · app.yml · 1 rodando", "detalhe");
        igual(PixoEstado.de(l, 1_000_000 + PixoEstado.VELHA_MS + 1).titulo, "Sem notícia recente", "leitura velha");
        l.recusada = true;
        igual(PixoEstado.de(l, agora).titulo, "Reconectar", "chave recusada");
        PixoEstado.Leitura nova = new PixoEstado.Leitura();
        igual(PixoEstado.de(nova, agora).titulo, "Ligar o widget", "sem chave");
        PixoEstado.Leitura nada = leitura(); nada.lidos = 0;
        igual(PixoEstado.de(nada, agora).humor, "dormindo", "nada lido");
        for (String h : PixoEstado.HUMORES) igual(PixoEstado.demonstracao(h).humor, h, "demonstração");
        igual(PixoEstado.linkSeguro("https://github.com/a/b/actions"), true, "github");
        igual(PixoEstado.linkSeguro("https://github.com.mal.io/"), false, "domínio falso");
        igual(PixoEstado.linkSeguro("intent://x"), false, "outro esquema");
        System.out.println("PixoEstado: tudo certo");
    }
}
