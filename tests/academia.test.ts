import assert from 'node:assert/strict'
import test from 'node:test'
import { PADROES, type IdPadrao, type Padrao } from '../src/analise/academia.ts'
import { avaliarCarga, avaliarPelaMeta, estimarReserva } from '../src/analise/carga.ts'
import type { Fala } from '../src/analise/personal.ts'
import { avancarSerie, novaSerie, resumir } from '../src/analise/serie.ts'
import { EXERCICIOS_ACADEMIA, GRUPOS } from '../src/dados/academia.ts'
import { lerCorpo, P, type Corpo, type Marco } from '../src/pose/geometria.ts'

type Ponto = [number, number, number?]
type Pontos = Partial<Record<keyof typeof P, Ponto>>
const W = 960
const H = 720

function corpo(pontos: Pontos): Corpo {
  const lista: Marco[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  for (const [nome, [x, y, v = 0.99]] of Object.entries(pontos) as [keyof typeof P, Ponto][]) {
    lista[P[nome]] = { x: x / W, y: y / H, visibility: v }
    // O lado que não foi informado fica atrás do outro, encoberto, como no modelo.
    const outro = nome.replace(/E$/, 'D') as keyof typeof P
    if (nome.endsWith('E') && !pontos[outro]) lista[P[outro]] = { x: x / W, y: y / H, visibility: 0.2 }
  }
  return lerCorpo(lista, W, H)
}

const graus = (g: number) => (g * Math.PI) / 180

/**
 * Deitado no banco, visto de lado: cabeça à esquerda. `cotovelo` é o ângulo do braço
 * (180 = esticado para cima). Com o braço dobrado o antebraço continua em pé.
 */
function noBanco({ cotovelo = 170, quadril = 0, punhoFora = 0 } = {}) {
  const ombro: Ponto = [300, 450]
  // O cotovelo abre para o lado do quadril conforme dobra, mantendo o punho acima dele.
  const dobra = graus(180 - cotovelo)
  const c: Ponto = [ombro[0] + 110 * Math.sin(dobra), ombro[1] - 110 * Math.cos(dobra)]
  const punho: Ponto = [c[0] + punhoFora, c[1] - 100]
  return corpo({
    nariz: [230, 430],
    ombroE: ombro,
    cotoveloE: c,
    punhoE: punho,
    quadrilE: [500, 455 - quadril],
    joelhoE: [620, 430],
    tornozeloE: [650, 580],
  })
}

/** Em pé, de lado, olhando para a direita. `cotovelo` 170 = braço estendido para baixo. */
function emPe({ cotovelo = 170, avanco = 0, tronco = 0 } = {}) {
  const quadril: Ponto = [450, 400]
  const ombro: Ponto = [450 + 180 * Math.sin(graus(tronco)), 400 - 180 * Math.cos(graus(tronco))]
  const c: Ponto = [ombro[0] + avanco, ombro[1] + 110]
  const dobra = graus(180 - cotovelo)
  return corpo({
    nariz: [ombro[0] + 30, ombro[1] - 70],
    ombroE: ombro,
    cotoveloE: c,
    punhoE: [c[0] + 100 * Math.sin(dobra), c[1] + 100 * Math.cos(dobra)],
    quadrilE: quadril,
    joelhoE: [455, 540],
    tornozeloE: [450, 680],
  })
}

/** Roda a 30 quadros por segundo, como a câmera. */
function rodar(padrao: Padrao, quadros: (Corpo | null)[]) {
  const s = novaSerie()
  const falas: Fala[] = []
  let parouEm = -1
  quadros.forEach((c, i) => {
    const fala = avancarSerie(s, c, 1000 + i * 33, padrao)
    if (fala) falas.push(fala)
    if (s.fim && parouEm < 0) parouEm = i
  })
  return { s, falas, textos: falas.map((f) => f.texto), r: resumir(s, padrao), parouEm }
}

const parado = (quadros: number, c: Corpo | null) => Array.from({ length: quadros }, () => c)
/** Do começo ao fim do movimento e de volta, com pausas curtas. */
const repeticao = (ida: number, volta: number, f: (p: number) => Corpo, pausa = 6) => [
  ...Array.from({ length: ida }, (_, i) => f(i / (ida - 1))),
  ...parado(pausa, f(1)),
  ...Array.from({ length: volta }, (_, i) => f(1 - i / (volta - 1))),
  ...parado(pausa, f(0)),
]

const supinoEm = (p: number, extra: Parameters<typeof noBanco>[0] = {}) => noBanco({ cotovelo: 170 - 95 * p, ...extra })

test('supino: espera parar na posição inicial, conta e avisa que pode começar', () => {
  const quadros = [...parado(45, supinoEm(0)), ...[0, 1, 2, 3, 4].flatMap(() => repeticao(30, 30, (p) => supinoEm(p)))]
  const { s, textos, r } = rodar(PADROES.supino, quadros)
  assert.equal(textos[0], 'Pode começar')
  assert.equal(s.treinador.reps, 5)
  assert.equal(r.certas, 5)
  assert.ok(textos.some((x) => x.startsWith('5')), textos.join(' | '))
  assert.ok(r.amplitude! >= 95, `amplitude ${r.amplitude}`)
  assert.equal(r.nota, 10)
  assert.ok(r.forca! > 0.5 && r.forca! < 1.5, `força ${r.forca}`)
})

test('supino: quadril que sai do banco e descida curta são corrigidos', () => {
  const comQuadril = [...parado(45, supinoEm(0)), ...repeticao(30, 30, (p) => supinoEm(p, { quadril: 50 * p }), 30)]
  const quadril = rodar(PADROES.supino, comQuadril)
  assert.ok(quadril.textos.includes('Quadril no banco'), quadril.textos.join(' | '))
  assert.equal(quadril.r.certas, 0)
  assert.deepEqual(quadril.r.correcoes[0], ['Quadril no banco', 1])

  const curta = rodar(PADROES.supino, [...parado(45, supinoEm(0)), ...repeticao(30, 30, (p) => supinoEm(p * 0.5))])
  assert.ok(curta.textos.includes('Desça até o peito'), curta.textos.join(' | '))
  assert.equal(curta.r.reps, 0)
})

test('supino: punho fora do cotovelo embaixo pede correção', () => {
  const quadros = [...parado(45, supinoEm(0)), ...repeticao(30, 30, (p) => supinoEm(p, { punhoFora: -90 * p }), 30)]
  const { textos } = rodar(PADROES.supino, quadros)
  assert.ok(textos.includes('Punho acima do cotovelo'), textos.join(' | '))
})

test('a série acaba quando a pessoa para, sai da imagem ou se levanta', () => {
  const series = [0, 1].flatMap(() => repeticao(30, 30, (p) => supinoEm(p)))
  const inicio = parado(45, supinoEm(0))

  const parou = rodar(PADROES.supino, [...inicio, ...series, ...parado(400, supinoEm(0))])
  assert.equal(parou.s.fim, 'parado')
  assert.equal(parou.r.reps, 2)

  const saiu = rodar(PADROES.supino, [...inicio, ...series, ...parado(200, null)])
  assert.equal(saiu.s.fim, 'saiu')

  // Sentado: o tronco fica em pé.
  const levantou = rodar(PADROES.supino, [...inicio, ...series, ...parado(30, emPe())])
  assert.equal(levantou.s.fim, 'levantou')
  assert.equal(levantou.r.reps, 2)
})

test('não conta antes de a pessoa parar na posição inicial', () => {
  // Braços sempre dobrados (arrumando a pegada): não começa.
  const { s, textos } = rodar(PADROES.supino, parado(90, supinoEm(1)))
  assert.equal(s.comecou, false)
  assert.ok(!textos.includes('Pode começar'))

  // Sem pausa nenhuma: depois de duas repetições, conta assim mesmo.
  const direto = rodar(PADROES.supino, [0, 1, 2, 3].flatMap(() => repeticao(30, 30, (p) => supinoEm(p), 0)))
  assert.equal(direto.r.reps, 4)
})

test('rosca: cotovelo que avança e tronco que balança são corrigidos', () => {
  const inicio = parado(45, emPe())
  const certa = rodar(PADROES.rosca, [...inicio, ...[0, 1, 2].flatMap(() => repeticao(30, 30, (p) => emPe({ cotovelo: 170 - 120 * p })))])
  assert.equal(certa.r.certas, 3)

  const cotovelo = rodar(PADROES.rosca, [...inicio, ...repeticao(30, 30, (p) => emPe({ cotovelo: 170 - 120 * p, avanco: 80 * p }), 30)])
  assert.ok(cotovelo.textos.includes('Cotovelos junto ao corpo'), cotovelo.textos.join(' | '))

  const balanco = rodar(PADROES.rosca, [...inicio, ...repeticao(30, 30, (p) => emPe({ cotovelo: 170 - 120 * p, tronco: -20 * p }), 30)])
  assert.ok(balanco.textos.includes('Não balance o tronco'), balanco.textos.join(' | '))
  assert.equal(balanco.r.certas, 0)
})

test('volta rápida demais pede controle', () => {
  const quadros = [...parado(45, emPe()), ...[0, 1, 2].flatMap(() => repeticao(30, 7, (p) => emPe({ cotovelo: 170 - 120 * p })))]
  const { textos, r } = rodar(PADROES.rosca, quadros)
  assert.ok(textos.includes('Controle a volta'), textos.join(' | '))
  assert.ok(r.retorno! < 0.7, `retorno ${r.retorno}`)
})

test('terra começa parado embaixo ou em pé e conta ao levantar', () => {
  const noTerra = (p: number) => emPe({ tronco: 70 * p })
  const emPeAntes = rodar(PADROES.terra, [...parado(45, noTerra(0)), ...[0, 1, 2].flatMap(() => repeticao(30, 30, noTerra))])
  assert.equal(emPeAntes.r.reps, 3)
  const embaixo = rodar(PADROES.terra, [...parado(45, noTerra(1)), ...[0, 1].flatMap(() => repeticao(30, 30, (p) => noTerra(1 - p)))])
  assert.ok(embaixo.textos.includes('Pode começar'))
  assert.equal(embaixo.r.reps, 2)
})

test('prancha conta o tempo alinhado, sem repetições', () => {
  const naPrancha = (queda: number) =>
    corpo({ ombroE: [250, 450], quadrilE: [450, 465 + queda], joelhoE: [600, 476], tornozeloE: [730, 490], cotoveloE: [250, 560], punhoE: [320, 570] })
  const certa = rodar(PADROES.prancha, parado(330, naPrancha(0)))
  assert.equal(certa.r.reps, 0)
  assert.ok(certa.r.segundos >= 9, `segundos ${certa.r.segundos}`)
  assert.equal(certa.r.nota, 10)

  const caida = rodar(PADROES.prancha, [...parado(150, naPrancha(0)), ...parado(150, naPrancha(80))])
  assert.ok(caida.textos.includes('Suba o quadril'), caida.textos.join(' | '))
  assert.ok(caida.r.nota < 8)
})

test('corpo fora da imagem: explica o que falta mostrar', () => {
  const { textos } = rodar(PADROES.supino, parado(150, null))
  assert.deepEqual(textos, ['Mostre braço e quadril'])
})

test('a carga segue o esforço, a técnica e o equipamento', () => {
  const com = (reserva: 0 | 1.5 | 3 | null, nota = 9, reps = 10, peso = 40) =>
    avaliarCarga({ peso, reps, reserva, nota, equipamento: 'barra' })
  assert.equal(com(3).proximo, 42.5)
  assert.equal(com(1.5).proximo, 40)
  assert.equal(com(0).proximo, 40)
  assert.equal(com(0, 9, 4).proximo, 37.5)
  assert.ok(com(3, 4).proximo! < 40, 'técnica ruim não sobe a carga')
  assert.equal(com(null).frase, 'Responda para avaliar a carga')
  assert.equal(com(1.5).maximo, 55)
  assert.equal(com(3, 9, 10, 100).proximo, 105)
  assert.equal(avaliarCarga({ peso: 0, reps: 15, reserva: 3, nota: 9, equipamento: 'corpo' }).frase, 'Sobrou força: faça mais repetições')
  assert.deepEqual([estimarReserva(0.1), estimarReserva(0.3), estimarReserva(0.6), estimarReserva(null)], [3, 1.5, 0, null])
})

test('catálogo: ids e nomes únicos, textos em uma linha e todo grupo com exercício', () => {
  assert.ok(EXERCICIOS_ACADEMIA.length >= 70, `${EXERCICIOS_ACADEMIA.length} exercícios`)
  assert.equal(new Set(EXERCICIOS_ACADEMIA.map((e) => e.id)).size, EXERCICIOS_ACADEMIA.length)
  assert.equal(new Set(EXERCICIOS_ACADEMIA.map((e) => e.nome)).size, EXERCICIOS_ACADEMIA.length)
  for (const e of EXERCICIOS_ACADEMIA) {
    assert.ok(e.nome.length <= 21, e.nome)
    assert.ok(PADROES[e.padrao], e.id)
  }
  for (const g of GRUPOS) assert.ok(EXERCICIOS_ACADEMIA.some((e) => e.grupo === g.id), g.id)
  for (const [id, p] of Object.entries(PADROES) as [IdPadrao, Padrao][]) {
    for (const texto of [p.camera, p.semCorpo, p.incompleta]) assert.ok(!texto || texto.length <= 28, `${id}: ${texto}`)
    assert.ok(p.confere.length <= 34, `${id}: ${p.confere}`)
    assert.ok(EXERCICIOS_ACADEMIA.some((e) => e.padrao === id), `padrão sem exercício: ${id}`)
  }
})

test('todo padrão aguenta um quadro qualquer sem quebrar', () => {
  const quadros = [emPe(), noBanco(), corpo({})]
  for (const p of Object.values(PADROES) as Padrao[]) {
    for (const c of quadros) {
      const m = p.medir(c, { referencia: 0 })
      if (m?.fase !== undefined) assert.ok(m.fase >= 0 && m.fase <= 1)
    }
  }
})

/* ---------------- um movimento certo de cada padrão ---------------- */

/** Pose intermediária entre o começo e o fim do movimento. */
function meioCaminho(de: Pontos, ate: Pontos, p: number): Corpo {
  const pose: Pontos = {}
  for (const nome of Object.keys(de) as (keyof typeof P)[]) {
    const [x0, y0, v] = de[nome]!
    const [x1, y1] = ate[nome]!
    pose[nome] = [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, v]
  }
  return corpo(pose)
}

/** Braço com o cotovelo no ângulo pedido. `direcao` é a do braço: 0 = direita, 90 = baixo. */
function braco([x, y]: Ponto, direcao: number, angulo: number, lado: 'E' | 'D' = 'E'): Pontos {
  const c: Ponto = [x + 100 * Math.cos(graus(direcao)), y + 100 * Math.sin(graus(direcao))]
  const antebraco = graus(direcao + 180 + angulo)
  return { [`ombro${lado}`]: [x, y], [`cotovelo${lado}`]: c, [`punho${lado}`]: [c[0] + 100 * Math.cos(antebraco), c[1] + 100 * Math.sin(antebraco)] }
}

/** De frente, só o que muda entre os exercícios. A esquerda da pessoa fica à direita da imagem. */
const deFrente = (punhoE: Ponto, punhoD: Ponto, extra: Pontos = {}): Pontos => ({
  nariz: [480, 200],
  ombroE: [560, 300],
  ombroD: [400, 300],
  cotoveloE: [(560 + punhoE[0]) / 2, (300 + punhoE[1]) / 2],
  cotoveloD: [(400 + punhoD[0]) / 2, (300 + punhoD[1]) / 2],
  punhoE,
  punhoD,
  quadrilE: [520, 500],
  quadrilD: [440, 500],
  ...extra,
})

/** Pernas dos dois lados, para os avaliadores que olham as duas. */
const pernas = (quadril: Ponto, joelho: Ponto, tornozelo: Ponto): Pontos => ({
  quadrilE: quadril,
  joelhoE: joelho,
  tornozeloE: tornozelo,
  quadrilD: quadril,
  joelhoD: joelho,
  tornozeloD: tornozelo,
})

const sentado: Pontos = { ombroE: [450, 270], quadrilE: [450, 450] }
const inclinado: Pontos = { quadrilE: [450, 400] }
const ombroInclinado: Ponto = [577, 273]
const deitado: Pontos = { quadrilE: [500, 455] }
const emQuatro: Pontos = { ombroE: [300, 350], quadrilE: [470, 350] }
const joelhosDeFrente = (abertura: number): Pontos =>
  deFrente([580, 420], [380, 420], {
    quadrilE: [520, 420],
    quadrilD: [440, 420],
    joelhoE: [480 + abertura, 540],
    joelhoD: [480 - abertura, 540],
  })

type Movimento = [de: Pontos, ate: Pontos]
const MOVIMENTOS: Partial<Record<IdPadrao, Movimento>> = {
  supinoMaquina: [
    { ...braco([300, 300], 60, 70), quadrilE: [300, 480] },
    { ...braco([300, 300], 40, 165), quadrilE: [300, 480] },
  ],
  crucifixoDeitado: [
    { ...deitado, ombroE: [300, 450], cotoveloE: [300, 350], punhoE: [300, 250] },
    { ...deitado, ombroE: [300, 450], cotoveloE: [305, 440], punhoE: [310, 430] },
  ],
  voador: [deFrente([800, 310], [160, 310]), deFrente([500, 310], [460, 310])],
  flexao: [
    { ombroE: [250, 400], cotoveloE: [250, 490], punhoE: [250, 580], quadrilE: [430, 430], tornozeloE: [700, 475] },
    { ombroE: [250, 500], cotoveloE: [320, 520], punhoE: [250, 580], quadrilE: [430, 510], tornozeloE: [700, 525] },
  ],
  pullover: [
    { ...deitado, ombroE: [300, 450], cotoveloE: [300, 350], punhoE: [300, 250] },
    { ...deitado, ombroE: [300, 450], cotoveloE: [200, 440], punhoE: [100, 430] },
  ],
  puxada: [deFrente([620, 120], [340, 120]), deFrente([620, 290], [340, 290])],
  remadaCurvada: [
    { ...inclinado, ...braco(ombroInclinado, 90, 170) },
    { ...inclinado, ...braco(ombroInclinado, 130, 70) },
  ],
  remadaSentada: [
    { ...sentado, ...braco([450, 270], 10, 170) },
    { ...sentado, ...braco([450, 270], 120, 70) },
  ],
  bracosRetos: [
    { ombroE: [450, 220], cotoveloE: [525, 175], punhoE: [600, 130], quadrilE: [450, 400] },
    { ombroE: [450, 220], cotoveloE: [460, 320], punhoE: [470, 420], quadrilE: [450, 400] },
  ],
  stiff: [
    { ombroE: [450, 220], punhoE: [460, 420], quadrilE: [450, 400], joelhoE: [455, 540], tornozeloE: [450, 680] },
    { ombroE: [500, 350], punhoE: [500, 550], quadrilE: [330, 410], joelhoE: [420, 545], tornozeloE: [450, 680] },
  ],
  lombar: [
    { ombroE: [300, 300], quadrilE: [450, 400], joelhoE: [560, 480] },
    { ombroE: [420, 560], quadrilE: [450, 400], joelhoE: [560, 480] },
  ],
  desenvolvimento: [deFrente([640, 300], [320, 300]), deFrente([600, 110], [360, 110])],
  elevacaoLateral: [deFrente([600, 500], [360, 500]), deFrente([760, 300], [200, 300])],
  elevacaoFrontal: [
    { ombroE: [450, 220], punhoE: [450, 430], quadrilE: [450, 400] },
    { ombroE: [450, 220], punhoE: [620, 225], quadrilE: [450, 400] },
  ],
  crucifixoInverso: [deFrente([500, 320], [460, 320]), deFrente([760, 300], [200, 300])],
  remadaAlta: [
    deFrente([520, 480], [440, 480], { cotoveloE: [580, 390], cotoveloD: [380, 390] }),
    deFrente([500, 320], [460, 320], { cotoveloE: [640, 300], cotoveloD: [320, 300] }),
  ],
  encolhimento: [deFrente([600, 500], [360, 500]), deFrente([600, 470], [360, 470], { ombroE: [560, 270], ombroD: [400, 270] })],
  roscaApoiada: [
    { ...braco([450, 220], 80, 170), quadrilE: [450, 400] },
    { ...braco([450, 220], 80, 50), quadrilE: [450, 400] },
  ],
  tricepsPulley: [
    { ...braco([450, 220], 90, 70), quadrilE: [450, 400] },
    { ...braco([450, 220], 90, 172), quadrilE: [450, 400] },
  ],
  tricepsTesta: [
    { ...deitado, ...braco([300, 450], 270, 170) },
    { ...deitado, ...braco([300, 450], 270, 70) },
  ],
  tricepsFrances: [
    { ...braco([450, 300], 275, 170), nariz: [480, 260], quadrilE: [450, 480] },
    { ...braco([450, 300], 275, 60), nariz: [480, 260], quadrilE: [450, 480] },
  ],
  tricepsCoice: [
    { ...inclinado, ...braco(ombroInclinado, 135, 90) },
    { ...inclinado, ...braco(ombroInclinado, 135, 172) },
  ],
  mergulho: [
    { ombroE: [450, 250], cotoveloE: [450, 350], punhoE: [450, 450] },
    { ombroE: [450, 330], cotoveloE: [380, 370], punhoE: [450, 450] },
  ],
  agachamento: [
    { ombroE: [450, 220], quadrilE: [450, 400], joelhoE: [455, 540], tornozeloE: [450, 680] },
    { ombroE: [430, 360], quadrilE: [380, 520], joelhoE: [480, 540], tornozeloE: [450, 680] },
  ],
  afundo: [
    { ombroE: [450, 220], ombroD: [450, 220], ...pernas([450, 400], [455, 540], [450, 680]) },
    { ombroE: [450, 340], ombroD: [450, 340], ...pernas([450, 520], [540, 560], [500, 680]) },
  ],
  legPress: [
    { ombroE: [200, 420], quadrilE: [300, 500], joelhoE: [415, 420], tornozeloE: [540, 360] },
    { ombroE: [200, 420], quadrilE: [300, 500], joelhoE: [400, 360], tornozeloE: [500, 420] },
  ],
  extensora: [
    { ombroE: [330, 220], quadrilE: [350, 400], joelhoE: [470, 400], tornozeloE: [470, 520] },
    { ombroE: [330, 220], quadrilE: [350, 400], joelhoE: [470, 400], tornozeloE: [590, 420] },
  ],
  flexora: [
    { ombroE: [200, 450], quadrilE: [380, 450], joelhoE: [500, 450], tornozeloE: [620, 450] },
    { ombroE: [200, 450], quadrilE: [380, 450], joelhoE: [500, 450], tornozeloE: [520, 340] },
  ],
  panturrilha: [
    { ombroE: [450, 220], quadrilE: [450, 400], joelhoE: [455, 540], tornozeloE: [450, 680] },
    { ombroE: [450, 198], quadrilE: [450, 378], joelhoE: [455, 518], tornozeloE: [450, 658] },
  ],
  elevacaoPelvica: [
    { ombroE: [250, 500], quadrilE: [400, 540], joelhoE: [520, 420] },
    { ombroE: [250, 500], quadrilE: [400, 430], joelhoE: [520, 420] },
  ],
  coice: [
    { ...emQuatro, joelhoE: [470, 480] },
    { ...emQuatro, joelhoE: [590, 340] },
  ],
  abdutora: [joelhosDeFrente(50), joelhosDeFrente(160)],
  adutora: [joelhosDeFrente(160), joelhosDeFrente(50)],
  abdominal: [
    { ombroE: [250, 500], quadrilE: [430, 500] },
    { ombroE: [290, 430], quadrilE: [430, 500] },
  ],
  abdominalInfra: [
    { ombroE: [250, 500], quadrilE: [430, 500], tornozeloE: [700, 500] },
    { ombroE: [250, 500], quadrilE: [430, 500], tornozeloE: [470, 250] },
  ],
  abdominalMaquina: [
    { ombroE: [450, 270], quadrilE: [450, 450] },
    { ombroE: [550, 300], quadrilE: [450, 450] },
  ],
}

for (const [id, [de, ate]] of Object.entries(MOVIMENTOS) as [IdPadrao, Movimento][]) {
  test(`movimento certo conta 3 e não corrige: ${id}`, () => {
    const em = (p: number) => meioCaminho(de, ate, p)
    const { r, textos } = rodar(PADROES[id], [...parado(45, em(0)), ...[0, 1, 2].flatMap(() => repeticao(30, 30, em))])
    assert.deepEqual([r.reps, r.certas, r.correcoes], [3, 3, []], textos.join(' | '))
  })
}

test('rosca alternada conta cada braço e compara os lados', () => {
  const com = (e: number, d: number) => corpo(deFrente([590 - 15 * e, 500 - 180 * e], [370 + 15 * d, 500 - 120 * d], {
    cotoveloE: [575, 400],
    cotoveloD: [385, 400],
  }))
  const ciclo = [...repeticao(30, 30, (p) => com(p, 0)), ...repeticao(30, 30, (p) => com(0, p))]
  const { r, textos } = rodar(PADROES.roscaAlternada, [...parado(45, com(0, 0)), ...ciclo, ...ciclo, ...ciclo])
  assert.equal(r.reps, 6, textos.join(' | '))
  assert.ok(r.simetria! < 85, `simetria ${r.simetria}`)
})

test('todos os padrões têm um movimento testado', () => {
  // Os que têm teste próprio acima.
  const aparte = ['supino', 'rosca', 'roscaAlternada', 'terra', 'prancha']
  assert.deepEqual(Object.keys(PADROES).filter((id) => !(id in MOVIMENTOS) && !aparte.includes(id)), [])
})

test('carga na ficha: segue a meta de repetições, depois da técnica', () => {
  const com = (reps: number, nota = 9, peso = 40, meta = '8 a 12') => avaliarPelaMeta({ peso, reps, meta, nota, equipamento: 'barra' })
  assert.equal(com(12), 'Meta batida: suba para 42,5 kg')
  assert.equal(com(9), 'Na meta: mantenha 40 kg')
  assert.equal(com(5), 'Abaixo da meta: baixe para 35 kg')
  assert.equal(com(12, 4), 'Técnica primeiro: baixe para 35 kg')
  assert.equal(avaliarPelaMeta({ peso: 0, reps: 20, meta: '15 a 20', nota: 9, equipamento: 'corpo' }), 'Meta batida: muito bem')
})
