# Vetorial Dev Center — notas para quem mexe no código


## Manual do app (aparece no botão "Manual" do Painel Dev)
- `MANUAL.md` na raiz explica o app: pastas, onde fica cada coisa, como voltar atrás. É público: só diz ONDE ficam as chaves, nunca os valores.
- Mudança importante (função nova, pasta nova, arquivo que passa a mandar em algo, regra nova, decisão): acrescente uma linha NO TOPO da tabela "Movimentações importantes" do `MANUAL.md` (data, o que mudou, onde) e ajuste o trecho que ficou velho. Os últimos commits o Painel Dev já mostra sozinho; o manual guarda o que vale lembrar.

## Nomes dos produtos (teste que barra nome antigo)
- `apps/painel-dev/teste/nomes.test.mjs` (o mesmo arquivo em todos os repositórios) reprova a publicação se um nome antigo aparecer em texto que a pessoa vê (Valeny, Vindexial, Vortexial, Vindex PDF, Vênus Vitrine, Hyperion, Valen Robô e o acento quebrado de PDFácil). Troca de nome nova = acrescente o par em `PROIBIDOS` em TODOS os repositórios. Exceção de verdade (pasta antiga a migrar, frase de teste) = uma linha com MOTIVO em `nomes.permitidos.json`. Novidades antigas já mostradas não contam.
