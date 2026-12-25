// Demonstrações animadas desenhadas pelo próprio app: um boneco em 2D para cada movimento.
// Quadro de 320 × 200, y cresce para baixo. Ângulos em graus: 0 = direita, 90 = baixo.
// Legendas precisam caber em uma linha no celular: até ~28 letras.

export type Ponto = [number, number]
export type Cor = 'corpo' | 'apoio' | 'esq' | 'dir'
export type Peca =
  | { tipo: 'membro'; pontos: Ponto[]; cor: Cor; longe?: boolean }
  | { tipo: 'tronco'; de: Ponto; controle: Ponto; ate: Ponto }
  | { tipo: 'cabeca'; centro: Ponto }

/** Vai até a posição p em "mover" ms e fica nela por "segurar" ms. */
export type Chave = { p: number; mover: number; segurar: number; legenda: string }

export type Movimento = {
  chao: number
  chaves: Chave[]
  /** Movimento contínuo (caminhada): duração de um ciclo em ms. */
  ciclo?: number
  desenhar: (p: number) => Peca[]
}

const rad = (graus: number) => (graus * Math.PI) / 180
const polar = (o: Ponto, graus: number, comprimento: number): Ponto => [
  o[0] + comprimento * Math.cos(rad(graus)),
  o[1] + comprimento * Math.sin(rad(graus)),
]
const misturar = (a: number, b: number, p: number) => a + (b - a) * p
const misturarPonto = (a: Ponto, b: Ponto, p: number): Ponto => [misturar(a[0], b[0], p), misturar(a[1], b[1], p)]

/** Joelho ou cotovelo entre dois pontos, sem esticar os ossos. */
export function articulacao(a: Ponto, c: Ponto, primeiro: number, segundo: number, lado: 1 | -1): Ponto {
  const dx = c[0] - a[0]
  const dy = c[1] - a[1]
  const d = Math.min(primeiro + segundo - 0.001, Math.max(Math.abs(primeiro - segundo) + 0.001, Math.hypot(dx, dy)))
  const abertura = Math.acos((primeiro ** 2 + d ** 2 - segundo ** 2) / (2 * primeiro * d))
  const angulo = Math.atan2(dy, dx) + lado * abertura
  return [a[0] + primeiro * Math.cos(angulo), a[1] + primeiro * Math.sin(angulo)]
}

const membro = (cor: Cor, ...pontos: Ponto[]): Peca => ({ tipo: 'membro', cor, pontos })
const longe = (cor: Cor, ...pontos: Ponto[]): Peca => ({ tipo: 'membro', cor, pontos, longe: true })
const tronco = (de: Ponto, ate: Ponto, controle = misturarPonto(de, ate, 0.5)): Peca => ({ tipo: 'tronco', de, controle, ate })
const cabeca = (centro: Ponto): Peca => ({ tipo: 'cabeca', centro })

const chave = (p: number, legenda: string, mover = 1300, segurar = 1100): Chave => ({ p, mover, segurar, legenda })

export const MOVIMENTOS = {
  // De perfil, em quatro apoios: p = 1 arredonda as costas, p = -1 deixa a barriga descer.
  'gato-camelo': {
    chao: 177,
    chaves: [
      chave(0, 'Mãos embaixo dos ombros', 900, 900),
      chave(1, 'Arredonde as costas'),
      chave(-1, 'Deixe a barriga descer', 1800),
      chave(0, 'Volte devagar', 1100, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [122, 112]
      const ombro: Ponto = [198, 112]
      const olhar = p > 0 ? misturar(-10, 58, p) : misturar(-10, -48, -p)
      return [
        longe('apoio', [207, 110], [208, 141], [209, 171]),
        longe('apoio', [131, 110], [132, 171], [90, 170]),
        tronco(quadril, ombro, [160, 112 - (p > 0 ? 44 : 30) * p]),
        cabeca(polar(ombro, olhar, 23)),
        membro('apoio', ombro, [199, 143], [200, 174]),
        membro('apoio', quadril, [124, 174], [80, 173]),
      ]
    },
  },

  // De perfil, deitado: o quadril sobe até alinhar ombro, quadril e joelho.
  ponte: {
    chao: 173,
    chaves: [
      chave(0, 'Deite, joelhos dobrados', 900, 900),
      chave(1, 'Aperte o glúteo e suba'),
      chave(1, 'Segure em linha reta', 0, 1600),
      chave(0, 'Desça devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombro: Ponto = [92, 161]
      const quadril = polar(ombro, misturar(2, -29, p), 58)
      const tornozelo: Ponto = [206, 165]
      return [
        cabeca([68, 157]),
        tronco(ombro, quadril),
        membro('apoio', quadril, articulacao(quadril, tornozelo, 55, 52, -1), tornozelo, [220, 168]),
        membro('corpo', ombro, [118, 168], [150, 169]),
      ]
    },
  },

  // De perfil: estende a perna direita e o braço esquerdo, sem girar o quadril.
  perdigueiro: {
    chao: 177,
    chaves: [
      chave(0, 'Quatro apoios, costas retas', 900, 900),
      chave(1, 'Estique braço e perna'),
      chave(1, 'Não gire o quadril', 0, 1600),
      chave(0, 'Volte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [128, 112]
      const ombro: Ponto = [204, 112]
      const braco = misturar(90, -4, p)
      const ombroLonge: Ponto = [213, 110]
      const cotovelo = polar(ombroLonge, braco, 32)
      const joelho = polar(quadril, misturar(90, 181, p), 62)
      return [
        longe('apoio', [137, 110], [137, 171], [94, 170]),
        membro('esq', ombroLonge, cotovelo, polar(cotovelo, braco, 32)),
        tronco(quadril, ombro),
        cabeca(polar(ombro, -14, 23)),
        membro('apoio', ombro, [204, 144], [204, 175]),
        membro('dir', quadril, joelho, polar(joelho, misturar(180, 181, p), 46)),
      ]
    },
  },

  // Visto de frente, deitado de lado sobre o lado direito.
  'prancha-lateral': {
    chao: 173,
    chaves: [
      chave(0, 'Cotovelo embaixo do ombro', 900, 900),
      chave(1, 'Suba o quadril'),
      chave(1, 'Segure o corpo reto', 0, 1800),
      chave(0, 'Desça devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const ombro: Ponto = [90, 123]
      const joelho: Ponto = [212, 170]
      // p = 0 com o quadril no chão; p = 1 alinhado entre ombro e joelho.
      const quadril = misturarPonto([150, 168], polar(ombro, 21.1, 66), p)
      const paraCima = (Math.atan2(ombro[1] - quadril[1], ombro[0] - quadril[0]) * 180) / Math.PI
      const mao: Ponto = [quadril[0] - 4, quadril[1] - 10]
      return [
        membro('esq', [quadril[0], quadril[1] - 7], [joelho[0], joelho[1] - 9], [234, 146]),
        membro('dir', quadril, joelho, [238, 156]),
        tronco(ombro, quadril),
        cabeca(polar(ombro, paraCima, 24)),
        membro('dir', ombro, [90, 170], [120, 171]),
        membro('esq', ombro, articulacao(ombro, mao, 36, 34, -1), mao),
      ]
    },
  },

  // De frente, como num espelho: p = 1 inclina para a esquerda, p = -1 para a direita.
  inclinacao: {
    chao: 182,
    chaves: [
      chave(0, 'Em pé, braços soltos', 900, 800),
      chave(1, 'Deslize a mão na coxa', 1500, 700),
      chave(1, 'Respire, sem forçar', 0, 900),
      chave(0, 'Volte devagar', 1200, 300),
      chave(-1, 'Agora o outro lado', 1500, 1400),
      chave(0, 'Volte devagar', 1200, 300),
    ],
    desenhar: (p) => {
      const centro: Ponto = [160, 116]
      const angulo = rad(-22 * p)
      const girar = (dx: number, dy: number): Ponto => [
        centro[0] + dx * Math.cos(angulo) - dy * Math.sin(angulo),
        centro[1] + dx * Math.sin(angulo) + dy * Math.cos(angulo),
      ]
      const ombroE = girar(-18, -50)
      const ombroD = girar(18, -50)
      const solta = (ombro: Ponto, lado: number): Ponto => [ombro[0] + lado * 8, ombro[1] + 64]
      // A mão do lado da inclinação escorrega pela lateral da coxa.
      const maoE = p > 0 ? misturarPonto(solta(ombroE, -1), [138, 154], p) : solta(ombroE, -1)
      const maoD = p < 0 ? misturarPonto(solta(ombroD, 1), [182, 154], -p) : solta(ombroD, 1)
      const cotovelo = (ombro: Ponto, mao: Ponto, lado: number): Ponto => {
        const [x, y] = misturarPonto(ombro, mao, 0.5)
        return [x + lado * 3, y]
      }
      return [
        membro('esq', [150, 118], [148, 149], [147, 180], [137, 181]),
        membro('dir', [170, 118], [172, 149], [173, 180], [183, 181]),
        membro('corpo', [150, 118], [170, 118]),
        tronco(centro, girar(0, -50)),
        membro('corpo', ombroE, ombroD),
        cabeca(girar(0, -73)),
        membro('esq', ombroE, cotovelo(ombroE, maoE, -1), maoE),
        membro('dir', ombroD, cotovelo(ombroD, maoD, 1), maoD),
      ]
    },
  },

  // De perfil: quadril para trás, braços à frente para equilibrar.
  agachamento: {
    chao: 180,
    chaves: [
      chave(0, 'Pés na largura do quadril', 900, 1000),
      chave(1, 'Quadril para trás e desça', 1700, 500),
      chave(1, 'Só até onde não doer', 0, 1200),
      chave(0, 'Suba empurrando o chão', 1400, 400),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [166, 177]
      const joelho = polar(tornozelo, -90 + misturar(2, 24, p), 40)
      const quadril = polar(joelho, -90 - misturar(3, 92, p), 42)
      const costas = misturar(3, 38, p)
      const ombro = polar(quadril, -90 + costas, 48)
      const braco = 90 - misturar(0, 88, p)
      const cotovelo = polar(ombro, braco, 26)
      const atras = ([x, y]: Ponto): Ponto => [x - 7, y - 1]
      return [
        longe('apoio', atras(quadril), atras(joelho), atras(tornozelo), atras([186, 178])),
        tronco(quadril, ombro),
        cabeca(polar(ombro, -90 + costas * 0.6, 20)),
        membro('apoio', quadril, joelho, tornozelo, [186, 178]),
        membro('apoio', ombro, cotovelo, polar(cotovelo, braco, 26)),
      ]
    },
  },

  caminhada: {
    chao: 181,
    ciclo: 1300,
    chaves: [chave(0, 'Passos naturais'), chave(0, 'Braços soltos'), chave(0, 'Ritmo que dê para conversar')],
    desenhar: (p) => {
      const volta = 2 * Math.PI
      const quadril: Ponto = [160, 100 - 3 * Math.abs(Math.cos(volta * p))]
      const ombro: Ponto = [quadril[0] + 4, quadril[1] - 46]
      const perna = (fase: number): Ponto[] => {
        const coxa = 26 * Math.sin(volta * fase)
        const dobra = 44 * Math.max(0, Math.cos(volta * fase))
        const joelho = polar(quadril, 90 - coxa, 40)
        const tornozelo = polar(joelho, 90 - coxa + dobra, 39)
        return [quadril, joelho, tornozelo, [tornozelo[0] + 11, tornozelo[1] + 1]]
      }
      const braco = (fase: number): Ponto[] => {
        const balanco = -22 * Math.sin(volta * fase)
        const cotovelo = polar(ombro, 90 - balanco, 27)
        return [ombro, cotovelo, polar(cotovelo, 72 - balanco, 25)]
      }
      return [
        longe('esq', ...perna(p + 0.5)),
        longe('esq', ...braco(p + 0.5)),
        tronco(quadril, ombro),
        cabeca([ombro[0] + 3, ombro[1] - 21]),
        membro('dir', ...perna(p)),
        membro('dir', ...braco(p)),
      ]
    },
  },
} satisfies Record<string, Movimento>

export type NomeMovimento = keyof typeof MOVIMENTOS

const suave = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

export const duracaoDe = (m: Movimento) =>
  m.ciclo ? m.chaves.length * 2800 : m.chaves.reduce((total, c) => total + c.mover + c.segurar, 0)

/** Posição e legenda da demonstração num instante (em ms); repete sem parar. */
export function quadroEm(m: Movimento, tempo: number) {
  if (m.ciclo) {
    const indice = Math.floor(tempo / 2800) % m.chaves.length
    return { p: (tempo % m.ciclo) / m.ciclo, indice, legenda: m.chaves[indice].legenda }
  }
  let resto = tempo % duracaoDe(m)
  let indice = 0
  while (resto >= m.chaves[indice].mover + m.chaves[indice].segurar) {
    resto -= m.chaves[indice].mover + m.chaves[indice].segurar
    indice++
  }
  const atual = m.chaves[indice]
  const anterior = m.chaves.at(indice - 1)!
  const p = resto < atual.mover ? misturar(anterior.p, atual.p, suave(resto / atual.mover)) : atual.p
  return { p, indice, legenda: atual.legenda }
}
