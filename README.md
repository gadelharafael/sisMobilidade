# sisMobilidade

Um personal online: ensina cada exercício em vídeo, conta, corrige por voz e analisa a execução pela câmera. O treino é montado pela idade, peso e altura, em 15, 30 ou 45 minutos, e a corrida e a bike mostram o percurso no mapa.

**Na web:** https://gadelharafael.github.io/sisMobilidade/ (abre a câmera direto no celular)

No iPhone, para usar em tela cheia: botão de compartilhar do Safari → **Adicionar à Tela de Início**. O app da tela de início guarda os próprios registros, separados dos do Safari.

## Como abrir

- **No computador:** dois cliques em `Iniciar sisMobilidade.bat` (ou `npm run dev` e abrir http://localhost:5180).
- **No celular:** dois cliques em `Iniciar no celular.bat` e abrir no celular o endereço `https://...:5181` mostrado na janela.

Requer Node 24. No primeiro uso da câmera o navegador baixa o modelo de movimento (~9 MB), então é preciso internet.

## Início

Oito temas, com a **Análise IA** (o diferencial do app) em primeiro lugar e em destaque, seguida de **Calistenia**, **Yoga**, **Academia**, **Respiração**, **Corrida**, **Bike** e **Lombar**. Embaixo ficam as abas Treinos, Semana, Análise IA e Evolução.

Na primeira vez o app pede idade, peso e altura (dá para mudar no botão com esses dados, no início). Eles não vão para o cadastro e ficam no aparelho (quem [guarda o histórico no e-mail](#histórico-no-celular-e-no-computador) também os envia).

## Semana (a série do mês)

Um treino diferente em cada dia, de segunda a domingo. Vale o mês inteiro e muda no mês seguinte (na primeira segunda-feira dele), com outros exercícios. Os dias de descanso levam uma sessão leve de uns 15 minutos (yoga, mobilidade ou alongamento). A aba mostra a semana toda, marca o que foi feito e guarda as semanas anteriores.

**Montar meu treino** aparece no fim do raio-X, da simetria, do teste com o sensor e do agachamento (e em **Ajustar**): confirma o peso e pergunta o objetivo (emagrecer, força ou postura), quantos dias (3 a 6), quanto tempo (15, 30 ou 45 min) e onde (em casa ou na academia). O que as avaliações mais novas acharam vira um bloco de correção em todos os treinos. Sem escolha, são cinco dias de 30 minutos em casa. As regras ficam em `src/dados/plano.ts`.

## Análise IA

Um exercício de cada vez: agachamento, simetria (direita e esquerda), raio-X da postura, academia, calistenia, yoga, coluna, aquecimento, respiração, passada e pedalada. No iPhone há ainda o **Teste D×E**, sem câmera.

## Teste D×E (só no iPhone)

Em Análise IA. Compara a direita com a esquerda usando o sensor de movimento do próprio celular, sem outro aparelho: o iPhone fica em pé no peito, com a tela para fora, e a voz guia. Na primeira vez, toque em **Permitir** quando o iPhone pedir.

- **Inclinação lateral:** inclinar o tronco para a direita e para a esquerda, duas vezes cada. Mostra quantos graus cada lado alcança.
- **Equilíbrio:** 10 segundos num pé só, um de cada vez. Mostra quanto o tronco balança: menos é mais firme.
- **Assimetria ao caminhar:** o iPhone mede sozinho (celular no bolso, chão plano) e mostra no app Saúde. Um site não consegue ler o app Saúde, então o número é digitado aqui.

Os resultados entram na Evolução e no CSV e vão junto com o histórico guardado no e-mail. No Android o cartão aparece apagado.

## Raio-X da postura

Em Análise IA. A câmera conta 3, 2, 1 e fotografa de frente; depois de lado. O app mede cabeça, ombros, quadris, tronco e joelhos, dá uma nota de 0 a 10, mostra o que corrigir, indica três exercícios com vídeo, compara com o raio-X anterior e monta uma imagem para compartilhar. As fotos não são guardadas, só os números. Os limites são referência do app, não medida clínica, e ainda não foram conferidos com um profissional.

## Treinos montados

Em cada tema, escolha só o tempo: **15, 30 ou 45 min**. O app monta o treino completo e conduz por voz. Antes de começar, tocar num bloco (aquecimento, força, queima…) lista os vídeos numerados, com o desenho de cada posição; o vídeo só toca quando escolhido. As regras ficam em `src/dados/gerador.ts` e `src/dados/perfil.ts`:

- **Sem escolha de intensidade:** o app usa a moderada e, a partir de 65 anos ou IMC 35, a leve. Os treinos intervalados seguem prontos em corrida e bike.
- **Poupar as articulações** (60 anos ou mais, ou IMC a partir de 30): versões mais suaves, mais descanso, máquinas no lugar de peso solto e caminhada com trotes na corrida.
- **Lombar protegida, sem perguntas:** nenhum salto, a ficha de academia deixa de fora o que carrega a coluna e há core no treino lombar e no de calistenia.
- O topo tem **Quando parar**, com os sinais para procurar um médico.

| Tema | O que monta | Também tem |
|---|---|---|
| Lombar | Aquecimento, coluna e core, caminhada (45 min) e volta à calma | Exercícios avulsos em vídeo |
| Calistenia | Aquecimento, força (foco à escolha), queima sem saltos, core e volta à calma | |
| Yoga | Chegada, posturas em pé, no chão e relaxamento | |
| Academia | Aquecimento guiado e séries (foco à escolha) | Fichas prontas e todos os exercícios |
| Respiração | Sequência de técnicas | Uma técnica só, por 3, 5 ou 10 min |
| Corrida | Trechos com cronômetro e zona de batimentos | Treinos prontos e técnica pela câmera |
| Bike | Idem | Treinos prontos e técnica pela câmera |

Base: [ACSM 2026, treino de força](https://acsm.org/resistance-training-guidelines-update/) · [OMS, atividade física](https://www.who.int/News-Room/Fact-Sheets/Detail/Physical-Activity) · McGill (core) · Tanaka, 2001 (batimentos pela idade) · Compêndio de Atividades Físicas (gasto em kcal). O plano não foi revisado por profissional.

## Personal com a câmera

Em todo treino e toda análise, o vídeo ensina, a voz conta, corrige e incentiva, e a câmera acompanha os pontos do corpo e compara os dois lados. Antes e entre os exercícios o vídeo fica grande; na hora de fazer, a câmera. Sem câmera (ou bloqueada), o vídeo e o cronômetro conduzem. As regras ficam em `src/analise/personal.ts`.

- Só diz que está correto quando conseguiu medir; deitado no chão, a leitura é menos confiável.
- Sem avaliação (respiração, alongamentos, abdominal, degrau, caminhada), acompanha pelo tempo.
- O modelo não vê a curvatura da coluna.

No celular a câmera usa 640×480 e a análise é limitada a 20 por segundo (8 no descanso). Se o aparelho não der conta, troca para o modelo leve. O vídeo que o aparelho pausa (o iPhone faz isso quando o app fala) volta na hora, e a câmera que fica muda ou sem imagem é religada sozinha.

**Travou?** Abra o ícone da conta → **Diagnóstico da câmera** (ou o endereço terminado em `#diagnostico`) e toque em **Copiar tudo**: é o que aconteceu com a câmera, a voz e a IA naquele aparelho. Nada é enviado.

## Academia

Escolha um treino montado, uma ficha pronta ou um exercício (peito, costas, ombros, bíceps, tríceps, pernas, glúteos e abdômen), informe a carga e apoie o celular como a tela indica. A câmera espera a posição inicial, conta, corrige por voz e encerra a série sozinha. No fim: nota de 0 a 10, amplitude, simetria (quando filmado de frente), ritmo e a orientação de carga.

- **A câmera não vê o peso.** A orientação usa a carga informada, a técnica e quantas repetições ainda daria para fazer (sugerido pela perda de velocidade, com confirmação da pessoa). O máximo estimado usa a fórmula de Epley.
- Foi testado com poses simuladas. **Falta conferir com gente treinando:** deitado, com anilhas e aparelhos na frente, a leitura pode falhar.
- Os movimentos e as regras ficam em `src/analise/academia.ts`; a lista, em `src/dados/academia.ts`; os vídeos, em `src/dados/movimentosAcademia.ts`.

**Fichas:** corpo todo (iniciante), peito e tríceps, costas e bíceps, pernas e glúteos, ombros e abdômen. O app conduz série por série, marca o descanso com voz, começa a série seguinte sozinho e, pela meta de repetições, diz se mantém, sobe ou baixa a carga. Dá para registrar uma série sem câmera ou pular.

## Corrida e bicicleta

- Treino montado ou pronto, na esteira, na ergométrica ou na rua, com o cronômetro anunciando cada trecho por voz e a faixa de batimentos pela idade.
- Na rua, o GPS mede tempo, distância e ritmo e fala cada quilômetro. Só funciona com o app aberto e a tela acesa.
- **Avaliação da técnica**, de lado. Corrida: cadência, inclinação do tronco, sobe e desce do quadril, onde o pé pisa e cotovelos. Bicicleta: altura do selim (pelo joelho), cadência, balanço do quadril e tronco.
- As faixas de referência são do app, não são avaliação clínica, e foram testadas só com movimento simulado.

### Percurso no mapa

Na rua, o caminho aparece no mapa enquanto você se move, com as marcas de quilômetro; depois fica no resumo e em **Evolução → Histórico → Mapa** (os 20 mais recentes).

- O percurso fica salvo só no aparelho. As imagens do mapa vêm do [OpenFreeMap](https://openfreemap.org/) (dados do OpenStreetMap), então o servidor de mapas recebe o pedido da região mostrada.
- O mapa usa [MapLibre](https://maplibre.org/) e só é baixado quando há percurso. Sem internet (ou sem WebGL2), aparece o traçado sozinho.
- O estilo fica em `src/dados/mapa.ts`; o cálculo do percurso, em `src/analise/percurso.ts`.

## Selfie, traseira e vídeo gravado

Em toda atividade com câmera dá para escolher **Selfie** ou **Traseira** antes de ligar, e o botão sobre a imagem troca na hora. A escolha fica guardada no aparelho. Com a traseira, alguém filma você (a imagem não é espelhada) e a voz continua guiando.

Na academia e na técnica de corrida e pedalada, **Analisar vídeo** abre uma gravação da galeria. A análise acontece no aparelho: o vídeo não é enviado.

## Voz

Tudo é falado em português: os avisos de tempo (30, 20 e 10 segundos), a contagem final (5 a 1 no exercício, 3 a 1 no descanso), as repetições, as correções e os incentivos. O botão de volume no topo liga e desliga.

A voz anda junto com a tela. O app mede quanto ela demora para começar no aparelho e pede as falas com hora marcada esse tanto antes. A explicação vai em frases e para antes da contagem final (o que faltar vem depois do "Vai!"), e os vídeos narrados esperam a voz terminar cada legenda.

Não ouviu? Toque em **Voz**, na tela do treino montado, e aumente o volume do aparelho.

No iPhone (Safari e Chrome usam o mesmo motor):

- A primeira fala precisa sair de um toque; os botões de começar já fazem isso.
- Para a voz sair também com o aparelho no silencioso, o app toca um áudio mudo junto. Isso pode pausar a música de outro app; o som é devolvido após 1 minuto sem fala, ao desligar a voz ou ao sair da tela. Nem todo iPhone obedece, por isso as telas com voz avisam para tirar do silencioso.
- Com a câmera ligada o áudio mudo não toca: no iOS 27 a fala interrompe o som da página e levava junto a imagem da câmera ([bug 218815 do WebKit](https://bugs.webkit.org/show_bug.cgi?id=218815)). Para ouvir a voz durante o treino, deixe o iPhone fora do silencioso.

Base: [código de voz do WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/Modules/speech/SpeechSynthesis.cpp) · [Audio Session API, MDN](https://github.com/mdn/content/blob/main/files/en-us/web/api/audiosession/type/index.md). O comportamento no silencioso vem de relatos de desenvolvedores, não de documentação da Apple.

## Yoga e respiração

A câmera corrige montanha, guerreiro 1 e 2, triângulo, árvore, cachorro para baixo e ponte. A yoga não conta na meta de 150 minutos, que é de atividade moderada. Na respiração há suspiro cíclico, lenta (6 por minuto), quadrada e na barriga, com um círculo que enche e esvazia e a voz marcando cada fase.

Base: [yoga na dor lombar, revisão Cochrane 2022](https://www.cochrane.org/CD010671/BACK_yoga-chronic-non-specific-low-back-pain) (efeito parecido com o de outros exercícios para as costas; ganho pequeno em relação a não fazer nada; o efeito adverso mais comum foi a própria dor) · [suspiro cíclico, Balban 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947) (humor, em adultos saudáveis) · [respiração lenta, Laborde 2022](https://pure.solent.ac.uk/en/publications/effects-of-voluntary-slow-breathing-on-heart-rate-and-heart-rate-/) (variabilidade da frequência cardíaca). Nenhum desses é tratamento comprovado aqui para a lombar.

## Cadastro de quem testa

Na primeira vez, o app pede nome e e-mail (com aceite). Cada e-mail é um cadastro só: entrar de novo, até em outro aparelho, soma um acesso em vez de duplicar. Voltar depois de 30 minutos também conta como outro acesso. Treinos, idade, peso e altura só saem do aparelho de quem [aceitar guardá-los](#histórico-no-celular-e-no-computador); percursos e imagem nunca saem.

O botão da conta, no topo, mostra quem está no aparelho e onde o histórico está guardado, e tem o **Sair**. Os totais e a lista de cadastros aparecem **só para o administrador**: botão da conta → **Administrador** (o mesmo link existe na primeira tela), com e-mail e senha.

## Histórico no celular e no computador

O e-mail é a chave, sem senha. Quem marca **Guardar histórico no e-mail** na primeira tela (ou toca em **Guardar** quando o app pergunta) passa a ter o histórico e os dados do corpo também no banco, e basta entrar com o mesmo e-mail em outro aparelho para eles aparecerem. O app soma o que está no aparelho com o que está no e-mail, ao entrar, ao voltar para o app, ao abrir a Evolução e depois de cada registro. **Apagar registros** apaga lá também. Os percursos no mapa não são enviados.

**Fase de teste:** quem souber o e-mail de alguém consegue ver, alterar e apagar o que essa pessoa guardou. O app avisa antes de guardar; quem responde **Agora não** fica só no aparelho.

Para ligar, rode uma vez no **SQL Editor** o arquivo `supabase/historico.sql`. Para apagar o que alguém guardou, veja a última linha do arquivo.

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

## Vídeos de demonstração

São animações desenhadas pelo próprio app (boneco em 2D, com legenda e narração), que rodam dentro dele. Os movimentos ficam em `src/dados/movimentos.ts` e `src/dados/movimentosAcademia.ts`.

## Limites

- Não é diagnóstico nem substitui avaliação profissional.
- O modelo de movimento **não tem pontos na coluna**: o app não mede a curvatura lombar.
- Com uma câmera só, profundidade é imprecisa. Exercícios no chão são guiados por tempo, sem análise de imagem.
- Os limites de "diferença entre os lados" (10% e 20%) são referência do app, não critério clínico.
- O Teste D×E foi testado só com sensor simulado: falta conferir num iPhone de verdade. A inclinação medida no peito soma tronco e quadril.
- A imagem é analisada no próprio aparelho: o app não grava nem envia vídeo, nem o que é escolhido da galeria. Os registros ficam no `localStorage` do navegador; só quem aceita guardar no e-mail os envia também ao banco, sem os percursos. O mapa pede as imagens da região ao OpenFreeMap. Do cadastro, saem só o nome e o e-mail.

## Onde mudar

| Assunto | Arquivo |
|---|---|
| Como o treino é montado | `src/dados/gerador.ts` |
| Série do mês (um treino por dia) | `src/dados/plano.ts` |
| Idade, peso, altura e zonas | `src/dados/perfil.ts` |
| Exercícios guiados e yoga | `src/dados/treinos.ts` e `src/dados/exercicios.ts` |
| Técnicas de respiração | `src/dados/respiracao.ts` |
| Regras do teste de simetria | `src/analise/inclinacao.ts` |
| Teste D×E (sensor do iPhone) | `src/analise/sensor.ts` |
| Regras do agachamento | `src/analise/agachamento.ts` |
| Regras do raio-X | `src/analise/postura.ts` |
| Exercícios de academia | `src/dados/academia.ts` e `src/analise/academia.ts` |
| Fichas de academia | `src/dados/fichas.ts` |
| Treinos de corrida e bicicleta | `src/dados/cardio.ts` |
| Técnica de corrida e pedalada | `src/analise/cardio.ts` |
| GPS e percurso | `src/analise/percurso.ts` e `src/dados/mapa.ts` |
| Medidas e posições | `src/estilo.css` |
| Vidro, neon e movimento | `src/neon.css` |

## Publicar na web

Dois cliques em `Publicar na web.bat` (ou `npm run publicar`). O código fica no branch `main`; o site compilado vai para o `gh-pages`. Os treinos e os dados de cada pessoa continuam só no navegador dela.

## Verificar

```
npm test
npm run build
```
