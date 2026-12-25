# sisMobilidade

Usa a câmera para medir o movimento e comparar o lado direito com o esquerdo, com orientação falada.

**Na web:** https://gadelharafael.github.io/sisMobilidade/ (abre a câmera direto no celular)

No iPhone, para usar em tela cheia: botão de compartilhar do Safari → **Adicionar à Tela de Início**. O app da tela de início guarda os próprios registros, separados dos do Safari.

## Como abrir

- **No computador:** dois cliques em `Iniciar sisMobilidade.bat` (ou `npm run dev` e abrir http://localhost:5180).
- **No celular:** dois cliques em `Iniciar no celular.bat` e abrir no celular o endereço `https://...:5181` mostrado na janela.

Requer Node 24. No primeiro uso da câmera o navegador baixa o modelo de movimento (~9 MB), então é preciso internet.

## Telas

| Tela | O que faz |
|---|---|
| Simetria | De frente: mede a inclinação do tronco para cada lado e a altura de ombros e quadris |
| Agachamento | De lado: conta repetições e avisa sobre tronco inclinado e ritmo |
| Exercícios | Treino guiado por voz e cronômetro, com sugestões a partir do último teste |
| Evolução | Gráficos dos lados e da dor, histórico e planilha para o fisioterapeuta |

## Vídeos de demonstração

São animações desenhadas pelo próprio app (boneco em 2D, com legenda e narração), que rodam dentro dele. Os movimentos ficam em `src/dados/movimentos.ts`.

## Limites

- Não é diagnóstico nem substitui avaliação profissional.
- O modelo de movimento **não tem pontos na coluna**: o app não mede a curvatura lombar.
- Com uma câmera só, profundidade é imprecisa. Exercícios no chão são guiados por tempo, sem análise de imagem.
- Os limites de "diferença entre os lados" (10% e 20%) são referência do app, não critério clínico.
- O vídeo é analisado no próprio aparelho e não é gravado. Os registros ficam no `localStorage` do navegador: cada aparelho tem os seus.

## Onde mudar

| Assunto | Arquivo |
|---|---|
| Exercícios, séries e tempos | `src/dados/exercicios.ts` |
| Regras do teste de simetria | `src/analise/inclinacao.ts` |
| Regras do agachamento | `src/analise/agachamento.ts` |
| Cores e visual | `src/estilo.css` |

## Publicar na web

Dois cliques em `Publicar na web.bat` (ou `npm run publicar`). O código fica no branch `main`; o site compilado vai para o `gh-pages`. Os registros de cada pessoa continuam só no navegador dela.

## Verificar

```
npm test
npm run build
```
