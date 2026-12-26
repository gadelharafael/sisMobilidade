// Demonstrações da academia, da corrida e da bicicleta: o mesmo boneco, com pesos e aparelhos.
// Cada uma vai da posição inicial à final e volta; as legendas explicam e cabem em uma linha.
// O nome é "ac-" mais o id do exercício em academia.ts (demoDe faz essa ligação).
import {
  articulacao,
  cabeca,
  chave,
  elastico,
  longe,
  membro,
  misturar,
  misturarPonto,
  objeto,
  passos,
  peso,
  polar,
  somar,
  tronco,
  VOLTA,
  type Movimento,
  type Peca,
  type Ponto,
} from './boneco.ts'
import type { NomeMovimento } from './movimentos.ts'

/** Quatro legendas: posição inicial, ida, pausa no fim e volta. */
const mov = ([inicio, ida, pausa, volta]: string[], desenhar: (p: number) => Peca[]): Movimento => ({
  chao: 181,
  chaves: [chave(0, inicio, 900, 900), chave(1, ida, 1300, 300), chave(1, pausa, 0, 1100), chave(0, volta, 1400, 300)],
  desenhar,
})

/* ---------------- móveis, aparelhos e pesos ---------------- */

/** Pé de um banco ou aparelho, até o chão. */
const pe = (x: number, y: number) => objeto([x, y], [x, 181])
const banco = (de: Ponto, ate: Ponto): Peca[] => [objeto(de, ate), pe(de[0] + 6, de[1]), pe(ate[0] - 6, ate[1])]
const BANCO_RETO = banco([100, 152], [192, 152])
const cabo = (roldana: Ponto, mao: Ponto): Peca[] => [elastico(roldana, mao), peso(roldana, 4)]
const barra = (e: Ponto, d: Ponto): Peca[] => {
  const [a, b] = [somar(e, -22, 0), somar(d, 22, 0)]
  return [objeto(a, b), peso(a, 9), peso(b, 9)]
}
const halteres = (e: Ponto, d: Ponto): Peca[] => [peso(e), peso(d)]
const roda = (centro: Ponto, raio: number) => objeto(...Array.from({ length: 17 }, (_, i) => polar(centro, i * 22.5, raio)))

/* ---------------- figura de perfil ---------------- */

/** Onde está o quadril e para onde aponta cada osso, em graus. */
type Pose = {
  q: Ponto
  /** Tronco, do quadril ao ombro. */
  t?: number
  /** Braço e antebraço. */
  b: [number, number]
  /** Coxa e canela. */
  p?: [number, number]
  /** Cabeça, a partir do ombro. */
  c?: number
}
type Juntas = { quadril: Ponto; ombro: Ponto; rosto: Ponto; cotovelo: Ponto; mao: Ponto; joelho: Ponto; tornozelo: Ponto; ponta: Ponto }

/** Interpola os ângulos, para os ossos não esticarem no meio do caminho. */
function juntas(a: Pose, b: Pose, p: number): Juntas {
  const entre = (x: number, y: number) => misturar(x, y, p)
  const quadril = misturarPonto(a.q, b.q, p)
  const [ta, tb] = [a.t ?? -88, b.t ?? a.t ?? -88]
  const [pa, pb] = [a.p ?? [88, 90], b.p ?? a.p ?? [88, 90]]
  const ombro = polar(quadril, entre(ta, tb), 46)
  const cotovelo = polar(ombro, entre(a.b[0], b.b[0]), 27)
  const joelho = polar(quadril, entre(pa[0], pb[0]), 40)
  const tornozelo = polar(joelho, entre(pa[1], pb[1]), 39)
  return {
    quadril,
    ombro,
    rosto: polar(ombro, entre(a.c ?? ta + 5, b.c ?? tb + 5), 21),
    cotovelo,
    mao: polar(cotovelo, entre(a.b[1], b.b[1]), 25),
    joelho,
    tornozelo,
    ponta: somar(tornozelo, 11, 1),
  }
}

const deTras = (x: Ponto) => somar(x, -7, -1)
const boneco = (j: Juntas): Peca[] => [
  longe('apoio', deTras(j.quadril), deTras(j.joelho), deTras(j.tornozelo), deTras(j.ponta)),
  tronco(j.quadril, j.ombro),
  cabeca(j.rosto),
  membro('apoio', j.quadril, j.joelho, j.tornozelo, j.ponta),
  membro('dir', j.ombro, j.cotovelo, j.mao),
]

type Cena = (j: Juntas) => Peca[]
const nada: Cena = () => []
const perfil = (legendas: string[], a: Pose, b: Pose, frente: Cena = nada, fundo: Cena = nada) =>
  mov(legendas, (p) => {
    const j = juntas(a, b, p)
    return [...fundo(j), ...boneco(j), ...frente(j)]
  })

/* ---------------- figura de frente ---------------- */

/** Os dois braços, um espelho do outro: ângulos do lado esquerdo da tela. */
function bracos(e: Ponto, d: Ponto, braco: number, ante: number): [Ponto[], Ponto[]] {
  const um = (ombro: Ponto, a: number, b: number) => {
    const cotovelo = polar(ombro, a, 28)
    return [ombro, cotovelo, polar(cotovelo, b, 26)]
  }
  return [um(e, braco, ante), um(d, 180 - braco, 180 - ante)]
}

const PERNAS_EM_PE: Peca[] = [
  membro('esq', [150, 110], [148, 145], [147, 179], [137, 180]),
  membro('dir', [170, 110], [172, 145], [173, 179], [183, 180]),
  membro('corpo', [150, 110], [170, 110]),
]
const PERNAS_SENTADAS: Peca[] = [
  membro('esq', [150, 130], [140, 144], [142, 179], [132, 180]),
  membro('dir', [170, 130], [180, 144], [178, 179], [188, 180]),
  membro('corpo', [150, 130], [170, 130]),
]
const troncoDeFrente = (quadril: number, ombro: number): Peca[] => [
  tronco([160, quadril], [160, ombro]),
  membro('corpo', [142, ombro], [178, ombro]),
  cabeca([160, ombro - 23]),
]

type DeFrente = {
  a: [number, number]
  b: [number, number]
  sentado?: boolean
  maos?: (e: Ponto, d: Ponto) => Peca[]
  fundo?: (e: Ponto, d: Ponto) => Peca[]
}
const frente = (legendas: string[], { a, b, sentado = false, maos = halteres, fundo = () => [] }: DeFrente) =>
  mov(legendas, (p) => {
    const [quadril, ombro] = sentado ? [130, 84] : [110, 62]
    const [e, d] = bracos([142, ombro], [178, ombro], misturar(a[0], b[0], p), misturar(a[1], b[1], p))
    return [
      ...fundo(e[2], d[2]),
      ...(sentado ? [objeto([132, 140], [188, 140]), pe(160, 140), ...PERNAS_SENTADAS] : PERNAS_EM_PE),
      ...troncoDeFrente(quadril, ombro),
      membro('esq', ...e),
      membro('dir', ...d),
      ...maos(e[2], d[2]),
    ]
  })

/* ---------------- peito ---------------- */

const supino = (legendas: string[], raio = 10) =>
  perfil(
    legendas,
    { q: [176, 140], t: 180, c: 180, b: [-90, -90], p: [0, 90] },
    { q: [176, 140], t: 180, c: 180, b: [40, -110], p: [0, 90] },
    (j) => [peso(j.mao, raio)],
    () => [...BANCO_RETO, objeto([92, 80], [92, 181])],
  )

const supinoInclinado = perfil(
  ['Banco inclinado, pés firmes', 'Desça até o alto do peito', 'Cotovelos abaixo do ombro', 'Empurre para cima'],
  { q: [180, 150], t: 210, c: 210, b: [-90, -90], p: [-14, 90] },
  { q: [180, 150], t: 210, c: 210, b: [50, -100], p: [-14, 90] },
  (j) => [peso(j.mao, 10)],
  () => [objeto([126, 131], [182, 163]), pe(182, 163), pe(136, 137)],
)

const supinoDeclinado = perfil(
  ['Prenda os pés no apoio', 'Desça até o peito', 'Controle o peso', 'Empurre até esticar'],
  { q: [180, 130], t: 160, c: 160, b: [-90, -90], p: [-30, 80] },
  { q: [180, 130], t: 160, c: 160, b: [30, -115], p: [-30, 80] },
  (j) => [peso(j.mao, 10)],
  () => [objeto([128, 160], [192, 137]), pe(134, 159), pe(188, 139), objeto([212, 150], [234, 150])],
)

const supinoMaquina = perfil(
  ['Costas no encosto', 'Empurre para a frente', 'Não tire as costas', 'Volte devagar até o peito'],
  { q: [140, 140], t: -92, b: [130, -5], p: [0, 90] },
  { q: [140, 140], t: -92, b: [25, 0], p: [0, 90] },
  (j) => [peso(j.mao, 5)],
  (j) => [objeto([126, 86], [128, 150]), objeto([124, 151], [164, 151]), pe(145, 151), pe(208, 50), objeto([208, 62], j.mao)],
)

/** Deitado no banco, visto pela cabeça: os braços abrem em arco. */
const crucifixo = mov(['Halteres acima do peito', 'Abra os braços em arco', 'Pare na linha do peito', 'Feche como um abraço'], (p) => {
  const [e, d] = bracos([140, 138], [180, 138], misturar(-75, -185, p), misturar(-72, -155, p))
  return [
    pe(138, 152),
    pe(182, 152),
    objeto([122, 152], [198, 152]),
    tronco([160, 152], [160, 138]),
    membro('corpo', [140, 138], [180, 138]),
    cabeca([160, 122]),
    membro('esq', ...e),
    membro('dir', ...d),
    ...halteres(e[2], d[2]),
  ]
})

const flexaoNoChao = mov(['Mãos abaixo dos ombros', 'Desça o peito ao chão', 'Corpo reto, barriga firme', 'Empurre até esticar'], (p) => {
  const ombro = misturarPonto([196, 128], [200, 160], p)
  const pes: Ponto = [80, 174]
  const mao: Ponto = [200, 178]
  return [
    tronco(misturarPonto(pes, ombro, 0.56), ombro),
    cabeca(polar(ombro, -12, 22)),
    membro('apoio', misturarPonto(pes, ombro, 0.56), misturarPonto(pes, ombro, 0.3), pes, [74, 181]),
    membro('dir', ombro, articulacao(ombro, mao, 27, 25, 1), mao),
  ]
})

const pullover = perfil(
  ['Halter acima do peito', 'Leve atrás da cabeça', 'Cotovelos quase esticados', 'Volte até o peito'],
  { q: [176, 140], t: 180, c: 180, b: [-90, -90], p: [0, 90] },
  { q: [176, 140], t: 180, c: 180, b: [-170, -180], p: [0, 90] },
  (j) => [peso(j.mao, 9)],
  () => BANCO_RETO,
)

/* ---------------- costas ---------------- */

const POLIA_ALTA = (e: Ponto): Peca[] => [objeto([100, 8], [220, 8]), elastico([160, 8], [160, e[1]]), peso([160, 8], 4)]

const puxada = frente(['Coxas presas no apoio', 'Puxe a barra até o peito', 'Cotovelos para baixo', 'Suba devagar'], {
  a: [240, 250],
  b: [130, 290],
  sentado: true,
  fundo: (e) => [...POLIA_ALTA(e), objeto([128, 134], [192, 134])],
  maos: (e, d) => [objeto(somar(e, -14, 0), somar(d, 14, 0))],
})

const puxadaTriangulo = frente(['Segure o triângulo', 'Puxe até o peito', 'Junte as escápulas', 'Suba esticando os braços'], {
  a: [262, 278],
  b: [105, 305],
  sentado: true,
  fundo: (e) => [...POLIA_ALTA(e), objeto([128, 134], [192, 134])],
  maos: (e, d) => [objeto(e, [160, e[1] - 10], d)],
})

const barraFixa = mov(['Mãos pouco além dos ombros', 'Puxe o queixo à barra', 'Sem balançar o corpo', 'Desça até esticar'], (p) => {
  const y = misturar(72, 46, p)
  const [e, d]: Ponto[] = [[142, y], [178, y]]
  const [maoE, maoD]: Ponto[] = [[128, 20], [192, 20]]
  return [
    pe(100, 20),
    pe(220, 20),
    objeto([96, 20], [224, 20]),
    membro('esq', [150, y + 46], [146, y + 80], [150, y + 100]),
    membro('dir', [170, y + 46], [174, y + 80], [170, y + 100]),
    membro('corpo', [150, y + 46], [170, y + 46]),
    tronco([160, y + 46], [160, y]),
    membro('corpo', e, d),
    cabeca([160, y - 22]),
    membro('esq', e, articulacao(e, maoE, 28, 26, -1), maoE),
    membro('dir', d, articulacao(d, maoD, 28, 26, 1), maoD),
  ]
})

const remadaCurvada = perfil(
  ['Tronco inclinado e reto', 'Puxe a barra ao umbigo', 'Cotovelos rente ao corpo', 'Desça devagar'],
  { q: [140, 104], t: -30, c: -20, b: [90, 90], p: [75, 100] },
  { q: [140, 104], t: -30, c: -20, b: [150, 60], p: [75, 100] },
  (j) => [peso(j.mao, 10)],
)

const remadaBaixa = perfil(
  ['Joelhos levemente dobrados', 'Puxe até a barriga', 'Junte as escápulas', 'Volte esticando os braços'],
  { q: [130, 150], t: -90, b: [30, 5], p: [-10, 20] },
  { q: [130, 150], t: -90, b: [130, -5], p: [-10, 20] },
  nada,
  (j) => [objeto([112, 162], [150, 162]), pe(131, 162), objeto([218, 134], [218, 172]), pe(238, 100), ...cabo([236, 122], j.mao)],
)

const remadaSerrote = mov(['Joelho e mão no banco', 'Puxe o halter ao quadril', 'Coluna reta, sem girar', 'Desça devagar'], (p) => {
  const quadril: Ponto = [130, 100]
  const ombro = polar(quadril, -8, 46)
  const cotovelo = polar(ombro, misturar(90, 165, p), 27)
  const mao = polar(cotovelo, misturar(92, 82, p), 25)
  return [
    ...banco([116, 141], [196, 141]),
    longe('apoio', quadril, [150, 136], [118, 137]),
    longe('apoio', ombro, [182, 139]),
    tronco(quadril, ombro),
    cabeca(polar(ombro, 0, 21)),
    membro('apoio', quadril, [132, 140], [128, 179], [139, 180]),
    membro('dir', ombro, cotovelo, mao),
    peso(mao, 8),
  ]
})

const pulldown = perfil(
  ['Braços quase esticados', 'Puxe até as coxas', 'Só os ombros se movem', 'Suba devagar'],
  { q: [150, 101], t: -75, b: [-30, -30], p: [85, 95] },
  { q: [150, 101], t: -75, b: [80, 80], p: [85, 95] },
  nada,
  (j) => [pe(232, 8), ...cabo([224, 18], j.mao)],
)

/** Do chão até ficar em pé, com o quadril e os ombros subindo juntos. */
const terra = mov(['Barra perto das canelas', 'Suba empurrando o chão', 'Quadril junto com os ombros', 'Desça com a coluna reta'], (p) => {
  const tornozelo: Ponto = [158, 179]
  const quadril = misturarPonto([126, 124], [158, 100], p)
  const angulo = misturar(-18, -90, p)
  const ombro = polar(quadril, angulo, 46)
  const joelho = articulacao(quadril, tornozelo, 40, 39, -1)
  const mao = somar(ombro, misturar(0, 2, p), 52)
  return [
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo), deTras([170, 180])),
    tronco(quadril, ombro),
    cabeca(polar(ombro, angulo + 10, 21)),
    membro('apoio', quadril, joelho, tornozelo, [170, 180]),
    membro('dir', ombro, misturarPonto(ombro, mao, 0.52), mao),
    peso(mao, 14),
  ]
})

const bancoRomano = mov(['Apoie o quadril no banco', 'Desça com a coluna reta', 'Sem curvar as costas', 'Suba só até alinhar'], (p) => {
  const quadril: Ponto = [160, 112]
  const joelho = polar(quadril, 130, 40)
  const tornozelo = polar(joelho, 130, 39)
  const angulo = misturar(-50, 45, p)
  const ombro = polar(quadril, angulo, 46)
  return [
    objeto([150, 128], [180, 110]),
    pe(167, 119),
    objeto([96, 166], [116, 182]),
    tronco(quadril, ombro),
    cabeca(polar(ombro, angulo + 6, 21)),
    membro('apoio', quadril, joelho, tornozelo, somar(tornozelo, 8, 8)),
    membro('dir', ombro, somar(ombro, 2, 16), somar(ombro, -10, 8)),
  ]
})

/* ---------------- ombros ---------------- */

const elevacaoFrontal = perfil(
  ['Halteres à frente das coxas', 'Suba até a altura do ombro', 'Sem balançar o tronco', 'Desça devagar'],
  { q: [158, 101], b: [88, 84] },
  { q: [158, 101], b: [0, -2] },
  (j) => [peso(j.mao)],
)

const crucifixoInverso = mov(['Incline o tronco à frente', 'Abra os braços para os lados', 'Junte as escápulas', 'Desça devagar'], (p) => {
  const [e, d] = bracos([142, 92], [178, 92], misturar(80, 185, p), misturar(75, 190, p))
  return [
    membro('esq', [150, 112], [146, 145], [146, 179], [136, 180]),
    membro('dir', [170, 112], [174, 145], [174, 179], [184, 180]),
    membro('corpo', [150, 112], [170, 112]),
    tronco([160, 112], [160, 92]),
    membro('corpo', [142, 92], [178, 92]),
    cabeca([160, 82]),
    membro('esq', ...e),
    membro('dir', ...d),
    ...halteres(e[2], d[2]),
  ]
})

const facePull = perfil(
  ['Cabo na altura do rosto', 'Puxe em direção ao rosto', 'Cotovelos altos e abertos', 'Volte devagar'],
  { q: [145, 101], b: [0, -5] },
  { q: [145, 101], b: [-170, -10] },
  nada,
  (j) => [pe(236, 8), ...cabo([232, 56], j.mao)],
)

const encolhimento = mov(['Braços soltos ao lado', 'Ombros rumo às orelhas', 'Segure um instante', 'Desça devagar'], (p) => {
  const y = misturar(62, 52, p)
  const [e, d]: Ponto[] = [[135, y + 53], [185, y + 53]]
  return [
    ...PERNAS_EM_PE,
    tronco([160, 110], [160, y]),
    membro('corpo', [142, y], [178, y]),
    cabeca([160, 39]),
    membro('esq', [142, y], [137, y + 27], e),
    membro('dir', [178, y], [183, y + 27], d),
    ...halteres(e, d),
  ]
})

/* ---------------- braços ---------------- */

const rosca = (legendas: string[], raio: number, fundo: Cena = nada) =>
  perfil(legendas, { q: [158, 101], b: [92, 80] }, { q: [158, 101], b: [92, -58] }, (j) => [peso(j.mao, raio)], fundo)

/** Um braço por vez: p vai de 1 (direito no alto) a -1 (esquerdo no alto). */
const roscaAlternada: Movimento = {
  chao: 181,
  chaves: [
    chave(0, 'Um halter em cada mão', 900, 900),
    chave(1, 'Suba um braço', 1200, 500),
    chave(0, 'Desça devagar', 1200, 200),
    chave(-1, 'Agora o outro braço', 1200, 500),
    chave(0, 'Cotovelos junto ao corpo', 1200, 300),
  ],
  desenhar: (p) => {
    const [e] = bracos([142, 62], [178, 62], 95, misturar(90, -95, Math.max(0, p)))
    const [, d] = bracos([142, 62], [178, 62], 95, misturar(90, -95, Math.max(0, -p)))
    return [...PERNAS_EM_PE, ...troncoDeFrente(110, 62), membro('esq', ...e), membro('dir', ...d), ...halteres(e[2], d[2])]
  },
}

const roscaScott = perfil(
  ['Braço apoiado no banco', 'Dobre os cotovelos', 'Aperte o bíceps', 'Desça sem soltar de vez'],
  { q: [130, 140], t: -75, b: [40, 35], p: [0, 85] },
  { q: [130, 140], t: -75, b: [40, -80], p: [0, 85] },
  (j) => [peso(j.mao, 9)],
  () => [objeto([112, 151], [146, 151]), pe(128, 151), objeto([146, 106], [170, 126]), pe(160, 119)],
)

const roscaConcentrada = perfil(
  ['Cotovelo apoiado na coxa', 'Suba o halter ao ombro', 'Aperte o bíceps', 'Desça devagar'],
  { q: [128, 140], t: -55, c: -40, b: [80, 80], p: [-5, 92] },
  { q: [128, 140], t: -55, c: -40, b: [80, -62], p: [-5, 92] },
  (j) => [peso(j.mao)],
  () => banco([104, 152], [150, 152]),
)

const roscaInclinada = perfil(
  ['Costas no banco inclinado', 'Dobre os cotovelos', 'Braços parados para baixo', 'Desça até esticar'],
  { q: [150, 142], t: -125, c: -120, b: [90, 88], p: [0, 80] },
  { q: [150, 142], t: -125, c: -120, b: [90, -40], p: [0, 80] },
  (j) => [peso(j.mao)],
  () => [objeto([104, 96], [146, 156], [176, 156]), pe(160, 156)],
)

const tricepsNoCabo = (legendas: string[]) =>
  perfil(
    legendas,
    { q: [150, 101], t: -82, b: [95, -30] },
    { q: [150, 101], t: -82, b: [95, 85] },
    nada,
    (j) => [pe(214, 8), objeto([196, 8], [214, 8]), ...cabo([196, 14], j.mao)],
  )

const tricepsTesta = perfil(
  ['Braços esticados para cima', 'Desça perto da testa', 'Só os cotovelos dobram', 'Estique devagar'],
  { q: [176, 140], t: 180, c: 180, b: [-90, -90], p: [0, 90] },
  { q: [176, 140], t: 180, c: 180, b: [-90, -200], p: [0, 90] },
  (j) => [peso(j.mao, 8)],
  () => BANCO_RETO,
)

const tricepsFrances = perfil(
  ['Halter atrás da cabeça', 'Estique para o alto', 'Cotovelos apontando ao alto', 'Desça devagar'],
  { q: [160, 101], t: -90, c: -98, b: [-72, 148], p: [86, 90] },
  { q: [160, 101], t: -90, c: -98, b: [-72, 282], p: [86, 90] },
  (j) => [peso(j.mao)],
)

const tricepsCoice = perfil(
  ['Braço colado ao tronco', 'Estique o cotovelo para trás', 'Só o antebraço se move', 'Volte devagar'],
  { q: [135, 104], t: -15, c: -5, b: [165, 92], p: [70, 105] },
  { q: [135, 104], t: -15, c: -5, b: [165, 172], p: [70, 105] },
  (j) => [peso(j.mao)],
  (j) => [objeto([180, 141], [214, 141]), pe(197, 141), longe('apoio', j.ombro, [196, 140])],
)

const mergulho = mov(['Braços esticados nas barras', 'Desça até os 90 graus', 'Ombros longe das orelhas', 'Empurre e suba'], (p) => {
  const mao: Ponto = [160, 112]
  const ombro = misturarPonto([157, 61], [166, 90], p)
  const quadril = polar(ombro, misturar(92, 102, p), 46)
  const joelho = polar(quadril, 95, 38)
  return [
    pe(146, 112),
    pe(190, 112),
    objeto([138, 112], [196, 112]),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -80, 21)),
    membro('apoio', quadril, joelho, polar(joelho, 170, 34)),
    membro('dir', ombro, articulacao(ombro, mao, 27, 25, 1), mao),
  ]
})

/* ---------------- pernas e glúteos ---------------- */

/** Agachamento com a barra nas costas, à frente dos ombros ou presa na máquina. */
const agachamento = (onde: 'costas' | 'frente' | 'smith', legendas: string[]) =>
  mov(legendas, (p) => {
    const tornozelo: Ponto = [166, 177]
    const joelho = polar(tornozelo, -90 + misturar(2, 24, p), 40)
    const quadril = polar(joelho, -90 - misturar(3, 92, p), 42)
    const costas = misturar(3, onde === 'frente' ? 26 : 38, p)
    const ombro = polar(quadril, -90 + costas, 48)
    const apoio = onde === 'frente' ? somar(ombro, 10, 4) : somar(ombro, -9, -3)
    const cotovelo = onde === 'frente' ? somar(ombro, 22, 8) : somar(ombro, -8, 17)
    return [
      ...(onde === 'smith' ? [pe(146, 14), pe(206, 14)] : []),
      longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo), deTras([180, 178])),
      tronco(quadril, ombro),
      cabeca(polar(ombro, -90 + costas * 0.6, 21)),
      membro('apoio', quadril, joelho, tornozelo, [180, 178]),
      membro('dir', ombro, cotovelo, apoio),
      peso(apoio, 11),
    ]
  })

const hack = mov(['Costas no encosto', 'Desça até 90 graus', 'Pés inteiros na plataforma', 'Empurre sem travar'], (p) => {
  const tornozelo: Ponto = [194, 168]
  const quadril = misturarPonto([150, 100], [168, 132], p)
  const ombro = polar(quadril, -118, 46)
  const joelho = articulacao(quadril, tornozelo, 42, 40, -1)
  return [
    objeto([106, 42], [178, 170]),
    objeto([186, 182], [214, 163]),
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -110, 21)),
    membro('apoio', quadril, joelho, tornozelo, [206, 161]),
    membro('dir', ombro, somar(ombro, 2, 21), somar(ombro, 17, 8)),
  ]
})

const agachamentoSumo = mov(['Pés bem afastados', 'Desça com o tronco reto', 'Joelhos para fora', 'Suba apertando o glúteo'], (p) => {
  const quadril = misturar(106, 134, p)
  const ombro = quadril - 48
  const maos = (x: number) => [x, ombro + 52] as Ponto
  return [
    membro('esq', [150, quadril], misturarPonto([134, 143], [116, 146], p), [118, 179], [106, 180]),
    membro('dir', [170, quadril], misturarPonto([186, 143], [204, 146], p), [202, 179], [214, 180]),
    membro('corpo', [150, quadril], [170, quadril]),
    ...troncoDeFrente(quadril, ombro),
    membro('esq', [142, ombro], [147, ombro + 27], maos(156)),
    membro('dir', [178, ombro], [173, ombro + 27], maos(164)),
    peso([160, ombro + 58], 10),
  ]
})

const bulgaro = mov(['Pé de trás no banco', 'Desça reto, sem cair', 'Joelho da frente firme', 'Suba pela perna da frente'], (p) => {
  const quadril = misturarPonto([158, 102], [152, 128], p)
  const ombro = somar(quadril, 3, -46)
  const frentePe: Ponto = [184, 177]
  const trasPe: Ponto = [106, 140]
  const mao = somar(ombro, 0, 52)
  return [
    ...banco([84, 147], [124, 147]),
    longe('apoio', quadril, articulacao(quadril, trasPe, 42, 40, -1), trasPe, [96, 139]),
    tronco(quadril, ombro),
    cabeca(somar(ombro, 2, -21)),
    membro('apoio', quadril, articulacao(quadril, frentePe, 40, 39, -1), frentePe, [197, 178]),
    membro('dir', ombro, somar(ombro, 0, 27), mao),
    peso(mao, 8),
  ]
})

const afundo = mov(['Um halter em cada mão', 'Passo atrás e desça', 'Joelho da frente estável', 'Empurre e volte'], (p) => {
  const quadril = misturarPonto([166, 98], [150, 130], p)
  const adiante: Ponto = [170, 177]
  const atras = misturarPonto([162, 177], [102, 173], p)
  const ombro = somar(quadril, 4, -47)
  const mao = somar(ombro, 2, 52)
  return [
    longe('apoio', quadril, articulacao(quadril, atras, 42, 40, -1), atras, somar(atras, 10, 4)),
    tronco(quadril, ombro),
    cabeca(somar(ombro, 3, -21)),
    membro('apoio', quadril, articulacao(quadril, adiante, 42, 40, -1), adiante, [183, 178]),
    membro('dir', ombro, somar(ombro, 1, 27), mao),
    peso(mao, 8),
  ]
})

const legPress = mov(['Costas e quadril no banco', 'Deixe a plataforma descer', 'Lombar apoiada no encosto', 'Empurre sem travar joelhos'], (p) => {
  const quadril: Ponto = [130, 150]
  const ombro = polar(quadril, -140, 46)
  const tornozelo = misturarPonto([188, 104], [166, 126], p)
  const joelho = articulacao(quadril, tornozelo, 40, 39, -1)
  return [
    objeto([80, 118], [124, 166], [152, 166]),
    pe(124, 166),
    objeto([150, 172], [238, 84]),
    objeto(somar(tornozelo, -10, -16), somar(tornozelo, 16, 10)),
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -140, 21)),
    membro('apoio', quadril, joelho, tornozelo, polar(tornozelo, -130, 11)),
    membro('dir', ombro, somar(ombro, 10, 24), somar(quadril, -2, 2)),
  ]
})

const extensora = perfil(
  ['Costas no encosto', 'Estique as pernas', 'Segure no alto', 'Desça devagar'],
  { q: [140, 130], t: -95, b: [105, 80], p: [0, 95] },
  { q: [140, 130], t: -95, b: [105, 80], p: [0, 8] },
  (j) => [peso(j.tornozelo, 6)],
  () => [objeto([124, 84], [126, 141], [182, 141]), pe(150, 141)],
)

const mesaFlexora = mov(['De barriga para baixo', 'Dobre os joelhos', 'Quadril colado no banco', 'Desça devagar'], (p) => {
  const quadril: Ponto = [160, 128]
  const ombro: Ponto = [114, 128]
  const joelho: Ponto = [200, 130]
  const tornozelo = polar(joelho, misturar(0, -100, p), 39)
  return [
    ...banco([92, 140], [196, 140]),
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro),
    cabeca([93, 123]),
    membro('apoio', quadril, joelho, tornozelo),
    membro('dir', ombro, [104, 150], [118, 156]),
    peso(tornozelo, 6),
  ]
})

const cadeiraFlexora = perfil(
  ['Pernas esticadas à frente', 'Puxe os pés para baixo', 'Segure um instante', 'Volte devagar'],
  { q: [140, 128], t: -95, b: [105, 80], p: [0, 0] },
  { q: [140, 128], t: -95, b: [105, 80], p: [0, 108] },
  (j) => [peso(j.tornozelo, 6), objeto([166, 117], [188, 117])],
  () => [objeto([124, 82], [126, 139], [178, 139]), pe(148, 139)],
)

const stiff = mov(['Joelhos quase esticados', 'Quadril para trás', 'Coluna reta sempre', 'Suba apertando o glúteo'], (p) => {
  const tornozelo: Ponto = [160, 179]
  const quadril = misturarPonto([157, 101], [122, 112], p)
  const angulo = misturar(-88, -12, p)
  const ombro = polar(quadril, angulo, 46)
  const joelho = articulacao(quadril, tornozelo, 40, 39, -1)
  const mao = somar(ombro, 2, 52)
  return [
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo), deTras([172, 180])),
    tronco(quadril, ombro),
    cabeca(polar(ombro, angulo + 8, 21)),
    membro('apoio', quadril, joelho, tornozelo, [172, 180]),
    membro('dir', ombro, misturarPonto(ombro, mao, 0.52), mao),
    peso(mao, 12),
  ]
})

const panturrilhaEmPe = mov(['Ombros sob as almofadas', 'Suba na ponta dos pés', 'Segure no alto', 'Desça até alongar'], (p) => {
  const sobe = 10 * p
  const quadril: Ponto = [160, 100 - sobe]
  const ombro: Ponto = [161, 54 - sobe]
  const tornozelo: Ponto = [160, 176 - sobe]
  return [
    pe(122, 20),
    objeto([122, ombro[1] - 8], somar(ombro, 6, -8)),
    objeto([164, 184], [190, 184]),
    longe('apoio', deTras(quadril), deTras([162, 138 - sobe]), deTras(tornozelo), deTras([175, 181])),
    tronco(quadril, ombro),
    cabeca([163, 32 - sobe]),
    membro('apoio', quadril, [162, 138 - sobe], tornozelo, [175, 181]),
    membro('dir', ombro, somar(ombro, 12, 14), somar(ombro, 7, -6)),
  ]
})

const panturrilhaSentado = mov(['Almofada sobre os joelhos', 'Suba os calcanhares', 'Segure no alto', 'Desça devagar'], (p) => {
  const sobe = 8 * p
  const quadril: Ponto = [118, 130]
  const ombro: Ponto = [118, 84]
  const joelho: Ponto = [158, 130 - sobe]
  const tornozelo: Ponto = [160, 169 - sobe]
  return [
    ...banco([100, 141], [138, 141]),
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro),
    cabeca([120, 62]),
    membro('apoio', quadril, joelho, tornozelo, [172, 180]),
    objeto([142, 119 - sobe], [174, 119 - sobe]),
    peso([180, 119 - sobe], 9),
    membro('dir', ombro, [134, 106], [150, 117 - sobe]),
  ]
})

const elevacaoPelvica = mov(['Costas apoiadas no banco', 'Suba o quadril', 'Aperte o glúteo no alto', 'Desça devagar'], (p) => {
  const ombro: Ponto = [108, 132]
  const quadril = misturarPonto([140, 166], [154, 132], p)
  const tornozelo: Ponto = [196, 178]
  const joelho = articulacao(quadril, tornozelo, 40, 39, -1)
  const apoio = somar(quadril, 3, -11)
  return [
    ...banco([70, 141], [112, 141]),
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro),
    cabeca([89, 122]),
    membro('apoio', quadril, joelho, tornozelo, [208, 180]),
    membro('dir', ombro, somar(ombro, 20, 14), apoio),
    peso(apoio, 14),
  ]
})

const terraSumo = mov(['Pés bem afastados', 'Suba com o peito aberto', 'Aperte o glúteo no alto', 'Desça com a coluna reta'], (p) => {
  const quadril = misturar(134, 106, p)
  const ombro = misturar(104, 58, p)
  const y = misturar(157, 110, p)
  return [
    objeto([106, y], [214, y]),
    membro('esq', [150, quadril], misturarPonto([122, 144], [135, 143], p), [118, 179], [106, 180]),
    membro('dir', [170, quadril], misturarPonto([198, 144], [185, 143], p), [202, 179], [214, 180]),
    membro('corpo', [150, quadril], [170, quadril]),
    ...troncoDeFrente(quadril, ombro),
    membro('esq', [142, ombro], [144, (ombro + y) / 2], [146, y]),
    membro('dir', [178, ombro], [176, (ombro + y) / 2], [174, y]),
    peso([106, y], 13),
    peso([214, y], 13),
  ]
})

const bomDiaComBarra = mov(['Barra apoiada nos ombros', 'Quadril para trás', 'Coluna sempre reta', 'Suba apertando o glúteo'], (p) => {
  const tornozelo: Ponto = [166, 177]
  const joelho = polar(tornozelo, -84, 40)
  const quadril = polar(joelho, -90 - misturar(4, 34, p), 42)
  const angulo = -90 + misturar(2, 68, p)
  const ombro = polar(quadril, angulo, 48)
  const apoio = polar(ombro, angulo - 90, 11)
  return [
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo), deTras([180, 178])),
    tronco(quadril, ombro),
    cabeca(polar(ombro, angulo + 6, 21)),
    membro('apoio', quadril, joelho, tornozelo, [180, 178]),
    membro('dir', ombro, somar(ombro, 7, 15), apoio),
    peso(apoio, 11),
  ]
})

const coiceNoCabo = mov(['Segure no apoio', 'Chute para trás devagar', 'Sem arquear a lombar', 'Volte sem apoiar o pé'], (p) => {
  const quadril: Ponto = [150, 101]
  const ombro = polar(quadril, -72, 46)
  const joelho = polar(quadril, misturar(85, 140, p), 40)
  const tornozelo = polar(joelho, misturar(95, 145, p), 39)
  return [
    pe(208, 40),
    ...cabo([232, 174], tornozelo),
    longe('apoio', quadril, [151, 141], [149, 179], [160, 180]),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -66, 21)),
    membro('apoio', quadril, joelho, tornozelo),
    membro('dir', ombro, [188, 76], [207, 72]),
  ]
})

const quatroApoios = mov(['Quatro apoios, mãos no chão', 'Suba o pé para o teto', 'Quadril parado, sem girar', 'Desça sem encostar'], (p) => {
  const quadril: Ponto = [140, 140]
  const ombro: Ponto = [186, 134]
  const mao: Ponto = [196, 178]
  const joelho = polar(quadril, misturar(100, 188, p), 40)
  const tornozelo = polar(joelho, misturar(178, 265, p), 39)
  return [
    longe('apoio', quadril, [140, 178], [102, 178]),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -8, 21)),
    membro('apoio', quadril, joelho, tornozelo),
    membro('dir', ombro, misturarPonto(ombro, mao, 0.5), mao),
  ]
})

/** Cadeira abdutora (abre) e adutora (fecha), de frente. */
const cadeiraDeQuadril = (abre: boolean, legendas: string[]) =>
  mov(legendas, (p) => {
    const quanto = abre ? p : 1 - p
    const joelho = misturar(144, 118, quanto)
    const pes = misturar(146, 130, quanto)
    const almofada = abre ? joelho - 8 : joelho + 8
    return [
      objeto([132, 141], [188, 141]),
      pe(160, 141),
      membro('esq', [150, 130], [joelho, 146], [pes, 179], [pes - 10, 180]),
      membro('dir', [170, 130], [320 - joelho, 146], [320 - pes, 179], [330 - pes, 180]),
      membro('corpo', [150, 130], [170, 130]),
      ...troncoDeFrente(130, 84),
      membro('esq', [142, 84], [134, 108], [138, 134]),
      membro('dir', [178, 84], [186, 108], [182, 134]),
      objeto([almofada, 136], [almofada, 158]),
      objeto([320 - almofada, 136], [320 - almofada, 158]),
    ]
  })

/* ---------------- abdômen ---------------- */

const abdominalInfra = mov(['Lombar colada no chão', 'Joelhos em direção ao peito', 'Tire só um pouco o quadril', 'Desça devagar'], (p) => {
  const ombro: Ponto = [100, 170]
  const quadril = misturarPonto([150, 170], [147, 162], p)
  const joelho = polar(quadril, misturar(-70, -128, p), 40)
  const tornozelo = polar(joelho, misturar(10, -15, p), 39)
  return [
    longe('apoio', deTras(quadril), deTras(joelho), deTras(tornozelo)),
    tronco(quadril, ombro, [124, 170]),
    cabeca([79, 167]),
    membro('apoio', quadril, joelho, tornozelo),
    membro('dir', ombro, [126, 177], [151, 178]),
  ]
})

const abdominalMaquina = perfil(
  ['Segure as alças no peito', 'Enrole o tronco à frente', 'Use a barriga, não os braços', 'Volte devagar'],
  { q: [140, 140], t: -92, b: [10, -70], p: [0, 90] },
  { q: [140, 140], t: -52, c: -35, b: [40, -40], p: [0, 90] },
  (j) => [peso(j.mao, 5)],
  () => [objeto([122, 92], [124, 151], [166, 151]), pe(144, 151)],
)

const prancha = mov(['Cotovelos sob os ombros', 'Tire os joelhos do chão', 'Corpo reto, barriga firme', 'Respire e segure'], (p) => {
  const ombro: Ponto = [196, 150]
  const quadril = misturarPonto([140, 174], [138, 161], p)
  return [
    tronco(quadril, ombro),
    cabeca(polar(ombro, -10, 21)),
    membro('apoio', quadril, misturarPonto([112, 178], [106, 166], p), [76, 170], [70, 181]),
    membro('dir', ombro, [196, 178], [222, 179]),
  ]
})

/* ---------------- corrida e bicicleta ---------------- */

const corrida: Movimento = {
  chao: 181,
  ciclo: 900,
  chaves: passos('Tronco levemente à frente', 'Pise embaixo do quadril', 'Braços soltos a 90 graus'),
  desenhar: (p) => {
    const quadril: Ponto = [158, 95 - 4 * Math.abs(Math.cos(VOLTA * p))]
    const ombro = polar(quadril, -82, 46)
    const perna = (fase: number) => {
      const coxa = 90 - 38 * Math.sin(VOLTA * fase)
      const joelho = polar(quadril, coxa, 40)
      const tornozelo = polar(joelho, coxa + 12 + 80 * Math.max(0, Math.cos(VOLTA * fase)), 39)
      return [quadril, joelho, tornozelo, somar(tornozelo, 10, 3)]
    }
    const braco = (fase: number) => {
      const alto = 92 + 40 * Math.sin(VOLTA * fase)
      const cotovelo = polar(ombro, alto, 27)
      return [ombro, cotovelo, polar(cotovelo, alto - 88, 25)]
    }
    return [
      longe('esq', ...perna(p + 0.5)),
      longe('esq', ...braco(p + 0.5)),
      tronco(quadril, ombro),
      cabeca(polar(ombro, -76, 21)),
      membro('dir', ...perna(p)),
      membro('dir', ...braco(p)),
    ]
  },
}

const bike: Movimento = {
  chao: 181,
  ciclo: 1400,
  chaves: passos('Banco na altura do quadril', 'Joelho quase estica embaixo', 'Ombros soltos, sem travar'),
  desenhar: (p) => {
    const quadril: Ponto = [138, 98]
    const ombro = polar(quadril, -36, 46)
    const centro: Ponto = [158, 150]
    const perna = (fase: number) => {
      const pedal = polar(centro, 360 * fase, 18)
      const tornozelo = somar(pedal, -2, -6)
      return [quadril, articulacao(quadril, tornozelo, 42, 40, -1), tornozelo, somar(pedal, 9, 0)]
    }
    return [
      roda([102, 162], 24),
      roda([218, 162], 24),
      objeto([102, 162], [140, 104], [196, 102], [218, 162]),
      objeto([102, 162], [158, 150], [140, 104]),
      objeto([158, 150], [196, 102]),
      objeto([196, 102], [196, 88], [206, 88]),
      objeto([128, 104], [148, 104]),
      longe('esq', ...perna(p + 0.5)),
      tronco(quadril, ombro),
      cabeca(polar(ombro, -30, 21)),
      membro('dir', ...perna(p)),
      membro('dir', ombro, somar(ombro, 12, 20), [200, 88]),
    ]
  },
}

export const MOVIMENTOS_ACADEMIA = {
  'ac-supino-reto': supino(['Pés firmes no chão', 'Desça a barra até o peito', 'Cotovelos abaixo do ombro', 'Empurre até esticar']),
  'ac-supino-inclinado': supinoInclinado,
  'ac-supino-declinado': supinoDeclinado,
  'ac-supino-halteres': supino(['Um halter em cada mão', 'Desça até o peito', 'Punhos retos e firmes', 'Empurre para cima'], 7),
  'ac-supino-fechado': supino(['Mãos na largura dos ombros', 'Cotovelos rente ao corpo', 'Toque a barra no peito', 'Empurre até esticar']),
  'ac-supino-maquina': supinoMaquina,
  'ac-crucifixo-reto': crucifixo,
  'ac-voador': frente(['Cotovelos à altura do peito', 'Feche os braços à frente', 'Aperte o peito', 'Abra devagar'], {
    a: [180, -90],
    b: [67, -85],
    sentado: true,
    maos: () => [],
    fundo: () => [pe(92, 30), pe(228, 30)],
  }),
  'ac-crossover': frente(['Cabos no alto, pé à frente', 'Junte as mãos embaixo', 'Aperte o peito', 'Abra devagar'], {
    a: [200, 200],
    b: [105, 40],
    maos: () => [],
    fundo: (e, d) => [pe(62, 16), pe(258, 16), ...cabo([70, 20], e), ...cabo([250, 20], d)],
  }),
  'ac-flexao': flexaoNoChao,
  'ac-pullover': pullover,
  'ac-puxada-frente': puxada,
  'ac-puxada-triangulo': puxadaTriangulo,
  'ac-barra-fixa': barraFixa,
  'ac-remada-curvada': remadaCurvada,
  'ac-remada-baixa': remadaBaixa,
  'ac-remada-serrote': remadaSerrote,
  'ac-pulldown': pulldown,
  'ac-terra': terra,
  'ac-banco-romano': bancoRomano,
  'ac-desenvolvimento': frente(['Barra na altura dos ombros', 'Empurre para o alto', 'Abdômen firme, sem arquear', 'Desça devagar'], {
    a: [120, 280],
    b: [255, 275],
    maos: barra,
  }),
  'ac-desenvolvimento-halteres': frente(['Halteres na linha do ombro', 'Empurre para o alto', 'Abdômen firme, sem arquear', 'Desça devagar'], {
    a: [120, 280],
    b: [255, 275],
  }),
  'ac-desenvolvimento-maquina': frente(['Costas no encosto', 'Empurre até quase esticar', 'Sem travar os cotovelos', 'Desça até o ombro'], {
    a: [120, 280],
    b: [255, 275],
    sentado: true,
  }),
  'ac-arnold': frente(['Halteres à frente do rosto', 'Gire e empurre ao alto', 'Palmas para a frente', 'Desça girando de volta'], {
    a: [100, 275],
    b: [255, 275],
  }),
  'ac-elevacao-lateral': frente(['Halteres ao lado do corpo', 'Suba até a linha do ombro', 'Cotovelos um pouco dobrados', 'Desça em três segundos'], {
    a: [98, 95],
    b: [183, 186],
  }),
  'ac-elevacao-frontal': elevacaoFrontal,
  'ac-crucifixo-inverso': crucifixoInverso,
  'ac-face-pull': facePull,
  'ac-remada-alta': frente(['Barra à frente das coxas', 'Puxe até o peito', 'Cotovelos acima das mãos', 'Desça devagar'], {
    a: [100, 85],
    b: [200, 20],
    maos: barra,
  }),
  'ac-encolhimento': encolhimento,
  'ac-rosca-direta': rosca(['Barra à frente das coxas', 'Dobre os cotovelos', 'Cotovelos junto ao corpo', 'Desça devagar'], 9),
  'ac-rosca-alternada': roscaAlternada,
  'ac-rosca-martelo': rosca(['Palmas uma para a outra', 'Dobre os cotovelos', 'Cotovelos junto ao corpo', 'Desça em três segundos'], 6),
  'ac-rosca-cabo': rosca(['De frente para o cabo baixo', 'Dobre os cotovelos', 'Cotovelos parados', 'Volte devagar'], 4, (j) => [
    pe(222, 150),
    ...cabo([218, 174], j.mao),
  ]),
  'ac-rosca-scott': roscaScott,
  'ac-rosca-concentrada': roscaConcentrada,
  'ac-rosca-inclinada': roscaInclinada,
  'ac-triceps-pulley': tricepsNoCabo(['Cabo preso no alto', 'Estique os cotovelos', 'Cotovelos junto ao corpo', 'Volte até 90 graus']),
  'ac-triceps-corda': tricepsNoCabo(['Segure a corda no alto', 'Estique e abra a corda', 'Cotovelos junto ao corpo', 'Volte devagar']),
  'ac-triceps-testa': tricepsTesta,
  'ac-triceps-frances': tricepsFrances,
  'ac-triceps-coice': tricepsCoice,
  'ac-mergulho': mergulho,
  'ac-agachamento-livre': agachamento('costas', ['Barra apoiada nas costas', 'Sente para trás e desça', 'Joelhos na direção dos pés', 'Suba apertando o glúteo']),
  'ac-agachamento-frontal': agachamento('frente', ['Barra à frente dos ombros', 'Desça com o peito alto', 'Cotovelos apontam à frente', 'Suba empurrando o chão']),
  'ac-agachamento-smith': agachamento('smith', ['Pés um pouco à frente', 'Desça até as coxas', 'Joelhos na direção dos pés', 'Suba sem travar o joelho']),
  'ac-hack': hack,
  'ac-agachamento-sumo': agachamentoSumo,
  'ac-bulgaro': bulgaro,
  'ac-afundo': afundo,
  'ac-leg-press': legPress,
  'ac-extensora': extensora,
  'ac-mesa-flexora': mesaFlexora,
  'ac-cadeira-flexora': cadeiraFlexora,
  'ac-stiff': stiff,
  'ac-panturrilha-pe': panturrilhaEmPe,
  'ac-panturrilha-sentado': panturrilhaSentado,
  'ac-elevacao-pelvica': elevacaoPelvica,
  'ac-terra-sumo': terraSumo,
  'ac-bom-dia': bomDiaComBarra,
  'ac-coice-cabo': coiceNoCabo,
  'ac-quatro-apoios': quatroApoios,
  'ac-abdutora': cadeiraDeQuadril(true, ['Costas no encosto', 'Abra os joelhos', 'Aperte o glúteo', 'Feche devagar']),
  'ac-adutora': cadeiraDeQuadril(false, ['Almofadas por dentro', 'Feche as pernas', 'Aperte a parte interna', 'Abra devagar']),
  'ac-abdominal-infra': abdominalInfra,
  'ac-abdominal-maquina': abdominalMaquina,
  'ac-prancha': prancha,
  'ac-corrida': corrida,
  'ac-bike': bike,
} satisfies Record<string, Movimento>

/** Exercícios que usam o vídeo de outro, muito parecido. */
const MESMO_VIDEO: Record<string, string> = {
  'crucifixo-inclinado': 'ac-crucifixo-reto',
  'remada-maquina': 'ac-remada-baixa',
  'remada-cavalinho': 'ac-remada-curvada',
  'flexao-fechada': 'ac-flexao',
  // O abdominal curto, com as mãos sob a lombar, protege a coluna.
  abdominal: 'curl-up',
  'prancha-lateral': 'prancha-lateral',
}

/** O vídeo de um exercício da academia. */
export const demoDe = (id: string) => (MESMO_VIDEO[id] ?? `ac-${id}`) as NomeMovimento
