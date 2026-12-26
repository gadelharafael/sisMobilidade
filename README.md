# sisMobilidade

Usa a câmera para medir o movimento, com orientação falada: raio-X da postura, comparação dos dois lados, treinos de academia, corrida, bicicleta, calistenia, yoga e respiração.

**Na web:** https://gadelharafael.github.io/sisMobilidade/ (abre a câmera direto no celular)

No iPhone, para usar em tela cheia: botão de compartilhar do Safari → **Adicionar à Tela de Início**. O app da tela de início guarda os próprios registros, separados dos do Safari.

## Como abrir

- **No computador:** dois cliques em `Iniciar sisMobilidade.bat` (ou `npm run dev` e abrir http://localhost:5180).
- **No celular:** dois cliques em `Iniciar no celular.bat` e abrir no celular o endereço `https://...:5181` mostrado na janela.

Requer Node 24. No primeiro uso da câmera o navegador baixa o modelo de movimento (~9 MB), então é preciso internet.

## Treino do dia

45 minutos, narrados por voz, com vídeo de cada exercício: aquecimento e mobilidade, força (peso do corpo e elásticos), queima de gordura em intervalos sem saltos, core e volta à calma. Segunda a sábado alterna os treinos A, B e C; domingo é recuperação ativa. Com dor 6 ou mais, o app oferece só mobilidade e caminhada. O plano fica em `src/dados/treinos.ts`.

Base: [ACSM 2026, treino de força](https://acsm.org/resistance-training-guidelines-update/) · [OMS, atividade física](https://www.who.int/News-Room/Fact-Sheets/Detail/Physical-Activity) · [intervalado x contínuo, 2024](https://link.springer.com/article/10.1007/s40279-024-02070-9) · [passos por dia, Lancet 2025](https://pubmed.ncbi.nlm.nih.gov/40713949/) · [exercício na dor lombar, 2026](https://www.germanjournalsportsmedicine.com/fileadmin/content/archiv_2026/Issue_7/DtschZSportmed_10.5960dzsm.2026.686_Review_Niederer_Optimising_Exercise_in_LBP_2026-7_final.pdf). O plano não foi revisado por profissional.

## Força e músculo

Na aba Treino, opção **Músculo** (~45 min): peito e tríceps, costas e bíceps, ombros e braços, pernas e glúteos. O app sugere a divisão seguinte à última feita. São 6 exercícios em 4 séries, com elástico e peso do corpo, alternando os músculos, entre aquecimento e volta à calma. Ao fim de cada série a voz diz quantas repetições saíram e, com 15 ou mais, sugere dificultar. Panturrilha, passo lateral e perdigueiro não contam repetições. Começando ou parado há tempo, faça 3 séries (toque em Pular na quarta).

Base: [ACSM 2026, treino de força](https://acsm.org/resistance-training-guidelines-update-2026/) (cerca de 10 séries por músculo por semana, cada grupo pelo menos 2 vezes, sem precisar ir até a falha; elástico e peso do corpo também funcionam) · [proteína, Morton 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/) (acima de cerca de 1,6 g/kg por dia não houve ganho extra de massa magra). Com as 4 divisões, peito, costas e pernas aparecem uma vez por rodada: a segunda vez na semana vem do treino do dia. O plano não foi revisado por profissional.

## Personal com a câmera

No treino do dia e no de músculo, a câmera acompanha os pontos do corpo, conta repetições, corrige e incentiva por voz e compara os dois lados. Nos exercícios de um lado por vez, a voz pede para começar pelo direito. As regras ficam em `src/analise/personal.ts`.

- Só diz que está correto quando conseguiu medir; deitado no chão, a leitura é menos confiável.
- Sem avaliação (respiração, alongamentos, abdominal, degrau, caminhada), acompanha pelo tempo.
- O modelo não vê a curvatura da coluna.

No celular a câmera usa 640×480 e a análise é limitada a 20 por segundo (8 no descanso). Se o aparelho não der conta, troca para o modelo leve; se o vídeo congelar, religa sozinho.

## Personal online

A aba Personal tem três modos: **Academia**, **Corrida** e **Bike**.

### Academia

A pessoa escolhe uma ficha pronta ou um exercício na lista (peito, costas, ombros, bíceps, tríceps, pernas, glúteos e abdômen), informa a carga e apoia o celular como a tela indica. A câmera espera a posição inicial, conta, corrige por voz e encerra a série sozinha (10 s parado, saiu da imagem ou se levantou). No fim: nota de 0 a 10, amplitude, simetria (quando filmado de frente), ritmo e a orientação de carga.

- **A câmera não vê o peso.** A orientação usa a carga informada, a técnica e quantas repetições ainda daria para fazer (sugerido pela perda de velocidade, com confirmação da pessoa). O máximo estimado usa a fórmula de Epley.
- Foi testado com poses simuladas. **Falta conferir com gente treinando:** deitado, com anilhas e aparelhos na frente, a leitura pode falhar.
- Os movimentos e as regras ficam em `src/analise/academia.ts`; a lista, em `src/dados/academia.ts`.

**Fichas:** corpo todo (iniciante), peito e tríceps, costas e bíceps, pernas e glúteos, ombros e abdômen. O app conduz série por série, marca o descanso com voz, começa a série seguinte sozinho e, pela meta de repetições, diz se mantém, sobe ou baixa a carga. Dá para registrar uma série sem câmera ou pular.

### Corrida e bicicleta

- Treinos prontos, do primeiro trote aos tiros e do giro leve à subida, com o cronômetro anunciando cada trecho por voz.
- Na rua, o GPS mede distância e ritmo e fala cada quilômetro. Só funciona com o app aberto e a tela acesa; a localização não sai do aparelho.
- **Avaliação da técnica**, de lado. Corrida: cadência, inclinação do tronco, sobe e desce do quadril, onde o pé pisa e cotovelos. Bicicleta: altura do selim (pelo joelho), cadência, balanço do quadril e tronco.
- As faixas de referência são do app, não são avaliação clínica, e foram testadas só com movimento simulado.

### Filmar e analisar depois

Onde há câmera no Personal, **Alguém filma** usa a câmera de trás e **Analisar vídeo** abre uma gravação da galeria. A análise acontece no aparelho: o vídeo não é enviado.

## Raio-X da postura

Na aba Simetria. A câmera conta 3, 2, 1 e fotografa de frente; depois de lado. O app mede cabeça, ombros, quadris, tronco e joelhos, dá uma nota de 0 a 10, mostra o que corrigir, indica três exercícios com vídeo, compara com o raio-X anterior e monta uma imagem para compartilhar. As fotos não são guardadas, só os números. Os limites são referência do app, não medida clínica, e ainda não foram conferidos com um profissional.

## Voz

Tudo é falado em português: os avisos de tempo (30, 20 e 10 segundos), a contagem final (5 a 1 no exercício, 3 a 1 no descanso), as repetições, as correções e os incentivos. O botão de volume no topo liga e desliga.

A voz anda junto com a tela. O app mede quanto ela demora para começar no aparelho e pede as falas com hora marcada esse tanto antes. A explicação vai em frases e para antes da contagem final (o que faltar vem depois do "Vai!"), e os vídeos narrados esperam a voz terminar cada legenda.

Não ouviu? Toque em **Testar voz**, na janela que abre antes do treino ou da yoga, e aumente o volume do aparelho.

No iPhone (Safari e Chrome usam o mesmo motor):

- A primeira fala precisa sair de um toque; os botões de começar já fazem isso.
- Para a voz sair também com o aparelho no silencioso, o app toca um áudio mudo junto. Isso pode pausar a música de outro app; o som é devolvido após 1 minuto sem fala, ao desligar a voz ou ao sair da tela. Nem todo iPhone obedece, por isso as telas com voz avisam para tirar do silencioso.

Base: [código de voz do WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/Modules/speech/SpeechSynthesis.cpp) · [Audio Session API, MDN](https://github.com/mdn/content/blob/main/files/en-us/web/api/audiosession/type/index.md). O comportamento no silencioso vem de relatos de desenvolvedores, não de documentação da Apple.

## Yoga e respiração

Na aba Treino, ao lado do treino do dia:

- **Yoga** (~30 min, narrada, com vídeo): chegada, posturas em pé, no chão e relaxamento. A câmera corrige montanha, guerreiro 1 e 2, triângulo, árvore, cachorro para baixo e ponte. Com dor 6 ou mais, a versão leve tira as posturas em pé. Não conta na meta de 150 minutos, que é de atividade moderada.
- **Respiração** (3, 5 ou 10 min): suspiro cíclico, lenta (6 por minuto), quadrada e na barriga, com um círculo que enche e esvazia e a voz marcando cada fase.

Base: [yoga na dor lombar, revisão Cochrane 2022](https://www.cochrane.org/CD010671/BACK_yoga-chronic-non-specific-low-back-pain) (efeito parecido com o de outros exercícios para as costas; ganho pequeno em relação a não fazer nada; o efeito adverso mais comum foi a própria dor) · [suspiro cíclico, Balban 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947) (humor, em adultos saudáveis) · [respiração lenta, Laborde 2022](https://pure.solent.ac.uk/en/publications/effects-of-voluntary-slow-breathing-on-heart-rate-and-heart-rate-/) (variabilidade da frequência cardíaca). Nenhum desses é tratamento comprovado aqui para a lombar.

## Cadastro de quem testa

Na primeira vez, o app pede nome e e-mail (com aceite). Cada e-mail é um cadastro só: entrar de novo, até em outro aparelho, soma um acesso em vez de duplicar. Voltar depois de 30 minutos também conta como outro acesso. Treinos, dor e imagem continuam só no aparelho.

O botão da conta, no topo, mostra quem está no aparelho e tem o **Sair**. Os totais e a lista de cadastros aparecem **só para o administrador**: botão da conta (ou a tela de entrada) → **Administrador** → e-mail e senha.

Para ligar ou refazer, no [Supabase](https://supabase.com/dashboard):

1. Crie um projeto, abra o **SQL Editor**, cole `supabase/cadastro.sql` e clique em **Run**.
2. Ponha o endereço do projeto e a chave **publicável** em `src/dados/cadastro.ts` e publique. A chave secreta nunca vai para o código.
3. Crie o usuário administrador em **Authentication → Users → Add user → Create new user**, com senha e **Auto Confirm User** marcado.
4. No **SQL Editor**, dê a ele o papel de administrador (troque o e-mail):

   ```sql
   insert into public.administradores (usuario_id)
   select id from auth.users where email = 'seu-email@exemplo.com'
   on conflict do nothing;
   ```

5. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**: ninguém mais cria usuário.

No Supabase, as pessoas também aparecem no **Table Editor**, em `pessoas`; os números por dia, em `estatisticas_por_dia`. Visitantes não leem nem apagam nada: só chamam a função `registrar_acesso`, que não devolve dados. A função `painel` só responde a quem está em `administradores`. Quem pedir para sair é apagado com o comando no fim do SQL. No plano grátis, o projeto pode ser pausado depois de 7 dias com pouco uso ([como reativar](https://supabase.com/docs/guides/platform/free-project-pausing)); enquanto isso o app abre normalmente, sem contar.

## Telas

| Tela | O que faz |
|---|---|
| Treino | O treino do dia, a força para os músculos, a yoga, a respiração, a semana e a meta de 150 minutos |
| Simetria | Os dois lados em movimento (inclinação do tronco, ombros e quadris) e o raio-X da postura |
| Personal | Fichas de academia, corrida e bicicleta, com a câmera avaliando a técnica |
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
- A imagem é analisada no próprio aparelho: o app não grava nem envia vídeo, nem o que é escolhido da galeria. Os registros ficam no `localStorage` do navegador: cada aparelho tem os seus. Do cadastro, saem só o nome e o e-mail.

## Onde mudar

| Assunto | Arquivo |
|---|---|
| Treino do dia, músculo e yoga | `src/dados/treinos.ts` |
| Técnicas de respiração | `src/dados/respiracao.ts` |
| Exercícios, séries e tempos | `src/dados/exercicios.ts` |
| Regras do teste de simetria | `src/analise/inclinacao.ts` |
| Regras do agachamento | `src/analise/agachamento.ts` |
| Regras do raio-X | `src/analise/postura.ts` |
| Exercícios de academia | `src/dados/academia.ts` e `src/analise/academia.ts` |
| Fichas de academia | `src/dados/fichas.ts` |
| Treinos de corrida e bicicleta | `src/dados/cardio.ts` |
| Técnica de corrida e pedalada | `src/analise/cardio.ts` |
| Distância pelo GPS | `src/analise/percurso.ts` |
| Medidas e posições | `src/estilo.css` |
| Vidro, neon e movimento | `src/neon.css` |

## Publicar na web

Dois cliques em `Publicar na web.bat` (ou `npm run publicar`). O código fica no branch `main`; o site compilado vai para o `gh-pages`. Os treinos e a dor de cada pessoa continuam só no navegador dela.

## Verificar

```
npm test
npm run build
```
