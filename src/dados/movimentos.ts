// Demonstrações animadas desenhadas pelo próprio app: um boneco em 2D para cada movimento.
// Quadro de 320 × 200, y cresce para baixo. Ângulos em graus: 0 = direita, 90 = baixo.
// Legendas precisam caber em uma linha no celular: até ~28 letras.

import {
  VOLTA,
  articulacao,
  braco,
  cabeca,
  chave,
  comPe,
  elastico,
  longe,
  membro,
  misturar,
  misturarPonto,
  objeto,
  passos,
  polar,
  rad,
  somar,
  tronco,
  type Chave,
  type Cor,
  type Movimento,
  type Peca,
  type Ponto,
} from './boneco.ts'
import { MOVIMENTOS_ACADEMIA } from './movimentosAcademia.ts'

export type { Chave, Cor, Movimento, Peca, Ponto } from './boneco.ts'

/** Pernas e quadril de uma figura de frente, parada. */
const pernasDeFrente = (): Peca[] => [
  membro('esq', [150, 110], [148, 145], [147, 179], [137, 180]),
  membro('dir', [170, 110], [172, 145], [173, 179], [183, 180]),
  membro('corpo', [150, 110], [170, 110]),
]

/** Marcha de perfil; "altura" é quanto o joelho sobe, em graus. */
const marchar = (altura: number) => (p: number): Peca[] => {
  const quadril: Ponto = [160, 97]
  const ombro: Ponto = [163, 50]
  const subida = Math.sin(VOLTA * p)
  const perna = (s: number) => {
    const e = Math.max(0, s)
    const joelho = polar(quadril, 90 - altura * e, 42)
    return comPe(quadril, joelho, polar(joelho, 90 - altura * e + 82 * e, 40))
  }
  const bracoSolto = (s: number): Ponto[] => {
    const a = 90 - altura * 0.6 * s
    const cotovelo = polar(ombro, a, 27)
    return [ombro, cotovelo, polar(cotovelo, a - 45, 24)]
  }
  return [
    longe('esq', ...perna(-subida)),
    longe('esq', ...bracoSolto(subida)),
    tronco(quadril, ombro),
    cabeca([165, 29]),
    membro('dir', ...perna(subida)),
    membro('dir', ...bracoSolto(-subida)),
  ]
}

/** Deitado de perfil; com elástico, ele fica em volta das coxas, perto dos joelhos. */
const ponte = (p: number, comElastico = false): Peca[] => {
  const ombro: Ponto = [92, 161]
  const quadril = polar(ombro, misturar(2, -29, p), 58)
  const tornozelo: Ponto = [206, 165]
  const joelho = articulacao(quadril, tornozelo, 55, 52, -1)
  const pecas = [
    cabeca([68, 157]),
    tronco(ombro, quadril),
    membro('apoio', quadril, joelho, tornozelo, [220, 168]),
    membro('corpo', ombro, [118, 168], [150, 169]),
  ]
  if (!comElastico) return pecas
  const coxa = misturarPonto(quadril, joelho, 0.82)
  return [...pecas, elastico(somar(coxa, -9, 5), somar(coxa, 9, -7))]
}

/** De perfil; com elástico, pisado no meio e seguro na altura dos ombros. */
const agachar = (p: number, comElastico = false): Peca[] => {
  const tornozelo: Ponto = [166, 177]
  const joelho = polar(tornozelo, -90 + misturar(2, 24, p), 40)
  const quadril = polar(joelho, -90 - misturar(3, 92, p), 42)
  const costas = misturar(3, 38, p)
  const ombro = polar(quadril, -90 + costas, 48)
  const angulo = 90 - misturar(0, 88, p)
  const cotovelo = comElastico ? somar(ombro, 12, 20) : polar(ombro, angulo, 26)
  const mao = comElastico ? somar(ombro, 16, 0) : polar(cotovelo, angulo, 26)
  const atras = ([x, y]: Ponto): Ponto => [x - 7, y - 1]
  return [
    longe('apoio', atras(quadril), atras(joelho), atras(tornozelo), atras([186, 178])),
    tronco(quadril, ombro),
    cabeca(polar(ombro, -90 + costas * 0.6, 20)),
    membro('apoio', quadril, joelho, tornozelo, [186, 178]),
    ...(comElastico ? [elastico([178, 181], mao)] : []),
    membro('apoio', ombro, cotovelo, mao),
  ]
}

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
    desenhar: (p) => ponte(p),
  },

  'ponte-elastico': {
    chao: 173,
    chaves: [
      chave(0, 'Elástico acima dos joelhos', 900, 900),
      chave(1, 'Abra os joelhos e suba'),
      chave(1, 'Segure em linha reta', 0, 1600),
      chave(0, 'Desça devagar', 1400, 300),
    ],
    desenhar: (p) => ponte(p, true),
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
      const angulo = misturar(90, -4, p)
      const ombroLonge: Ponto = [213, 110]
      const cotovelo = polar(ombroLonge, angulo, 32)
      const joelho = polar(quadril, misturar(90, 181, p), 62)
      return [
        longe('apoio', [137, 110], [137, 171], [94, 170]),
        membro('esq', ombroLonge, cotovelo, polar(cotovelo, angulo, 32)),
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
      const cotovelo = (ombro: Ponto, mao: Ponto, lado: number): Ponto => somar(misturarPonto(ombro, mao, 0.5), lado * 3, 0)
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
      chave(1, 'Só até onde for confortável', 0, 1200),
      chave(0, 'Suba empurrando o chão', 1400, 400),
    ],
    desenhar: (p) => agachar(p),
  },

  'agachamento-elastico': {
    chao: 180,
    chaves: [
      chave(0, 'Pise no meio do elástico', 900, 1000),
      chave(1, 'Quadril para trás e desça', 1700, 500),
      chave(1, 'Só até onde for confortável', 0, 1200),
      chave(0, 'Suba empurrando o chão', 1400, 400),
    ],
    desenhar: (p) => agachar(p, true),
  },

  caminhada: {
    chao: 181,
    ciclo: 1300,
    chaves: passos('Passos naturais', 'Braços soltos', 'Ritmo que dê para conversar'),
    desenhar: (p) => {
      const quadril: Ponto = [160, 100 - 3 * Math.abs(Math.cos(VOLTA * p))]
      const ombro: Ponto = [quadril[0] + 4, quadril[1] - 46]
      const perna = (fase: number): Ponto[] => {
        const coxa = 26 * Math.sin(VOLTA * fase)
        const dobra = 44 * Math.max(0, Math.cos(VOLTA * fase))
        const joelho = polar(quadril, 90 - coxa, 40)
        const tornozelo = polar(joelho, 90 - coxa + dobra, 39)
        return [quadril, joelho, tornozelo, [tornozelo[0] + 11, tornozelo[1] + 1]]
      }
      const bracoSolto = (fase: number): Ponto[] => {
        const balanco = -22 * Math.sin(VOLTA * fase)
        const cotovelo = polar(ombro, 90 - balanco, 27)
        return [ombro, cotovelo, polar(cotovelo, 72 - balanco, 25)]
      }
      return [
        longe('esq', ...perna(p + 0.5)),
        longe('esq', ...bracoSolto(p + 0.5)),
        tronco(quadril, ombro),
        cabeca([ombro[0] + 3, ombro[1] - 21]),
        membro('dir', ...perna(p)),
        membro('dir', ...bracoSolto(p)),
      ]
    },
  },

  marcha: {
    chao: 181,
    ciclo: 1300,
    chaves: passos('Marche no lugar', 'Braços soltos', 'Respire pelo nariz'),
    desenhar: marchar(48),
  },

  'joelho-alto': {
    chao: 181,
    ciclo: 1000,
    chaves: passos('Suba bem o joelho', 'Braço contrário sobe', 'Sem pular'),
    desenhar: marchar(84),
  },

  // De frente: braços abertos desenhando círculos.
  circulos: {
    chao: 181,
    ciclo: 1400,
    chaves: passos('Braços abertos', 'Círculos lentos', 'Ombros relaxados'),
    desenhar: (p) => {
      const c = 13 * Math.cos(VOLTA * p)
      const s = 13 * Math.sin(VOLTA * p)
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', [142, 62], [178, 62]),
        cabeca([160, 39]),
        membro('esq', [142, 62], [116 + c / 2, 62 + s / 2], [92 + c, 62 + s]),
        membro('dir', [178, 62], [204 - c / 2, 62 + s / 2], [228 - c, 62 + s]),
      ]
    },
  },

  // De perfil, um joelho no chão: o quadril vai à frente e alonga a frente da coxa de trás.
  flexor: {
    chao: 179,
    chaves: [
      chave(0, 'Um joelho no chão', 900, 1000),
      chave(1, 'Quadril para a frente'),
      chave(1, 'Sem arquear a lombar', 0, 1800),
      chave(0, 'Volte devagar', 1200, 300),
    ],
    desenhar: (p) => {
      const quadril = misturarPonto([146, 138], [161, 142], p)
      const joelhoTras = misturarPonto([130, 178], [133, 178], p)
      const frente: Ponto = [194, 178]
      const ombro = somar(quadril, 2, -48)
      return [
        membro('apoio', quadril, articulacao(quadril, frente, 42, 40, -1), frente, [206, 179]),
        membro('dir', quadril, joelhoTras, [92, 177]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 3, -21)),
        braco('corpo', ombro, somar(quadril, 10, 2), 1),
      ]
    },
  },

  // De perfil, de frente para a parede: o joelho avança sem o calcanhar sair do chão.
  tornozelo: {
    chao: 178,
    chaves: [
      chave(0, 'Pé perto da parede', 900, 900),
      chave(1, 'Joelho até a parede'),
      chave(1, 'Calcanhar no chão', 0, 1200),
      chave(0, 'Volte devagar', 1200, 300),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [168, 177]
      const quadril = misturarPonto([150, 98], [165, 106], p)
      const atras: Ponto = [124, 177]
      const ombro = somar(quadril, 4, -47)
      return [
        objeto([210, 34], [210, 183]),
        longe('apoio', quadril, articulacao(quadril, atras, 42, 40, -1), atras, [136, 178]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 2, -21)),
        membro('dir', quadril, articulacao(quadril, tornozelo, 42, 40, -1), tornozelo, [186, 178]),
        braco('corpo', ombro, [206, ombro[1] + 9], 1),
      ]
    },
  },

  // De perfil, mãos na mesa: corpo reto do calcanhar ao ombro.
  flexao: {
    chao: 180,
    chaves: [
      chave(0, 'Mãos firmes na mesa', 900, 900),
      chave(1, 'Desça o peito devagar', 1500, 500),
      chave(0, 'Empurre e suba', 1200, 500),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [90, 176]
      const mao: Ponto = [204, 130]
      const ombro = misturarPonto([183, 85], [200, 107], p)
      const quadril = misturarPonto(tornozelo, ombro, 0.62)
      const d = Math.hypot(ombro[0] - quadril[0], ombro[1] - quadril[1])
      return [
        objeto([196, 134], [268, 134]),
        objeto([256, 134], [256, 181]),
        membro('apoio', tornozelo, misturarPonto(tornozelo, ombro, 0.32), quadril),
        membro('apoio', tornozelo, [86, 180]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, (22 * (ombro[0] - quadril[0])) / d, (22 * (ombro[1] - quadril[1])) / d)),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // Sentado, pernas esticadas, elástico passando pelos pés.
  'remada-elastico': {
    chao: 172,
    chaves: [
      chave(0, 'Sentado, elástico nos pés', 900, 900),
      chave(1, 'Puxe os cotovelos atrás', 1200, 300),
      chave(1, 'Junte as escápulas', 0, 1100),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [136, 168]
      const ombro: Ponto = [134, 120]
      const mao = misturarPonto([182, 138], [148, 142], p)
      return [
        longe('apoio', somar(quadril, -4, 0), [178, 167], [220, 170], [222, 156]),
        tronco(quadril, ombro),
        cabeca([137, 98]),
        membro('apoio', quadril, [180, 170], [224, 172], [228, 156]),
        elastico([229, 158], mao),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // De frente: braços à frente, abrindo o elástico até os lados.
  abertura: {
    chao: 181,
    chaves: [
      chave(0, 'Braços à frente do peito', 900, 900),
      chave(1, 'Abra até os lados', 1200, 300),
      chave(1, 'Aperte as costas', 0, 1100),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = misturarPonto([150, 76], [98, 64], p)
      const maoD = misturarPonto([170, 76], [222, 64], p)
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        elastico(maoE, maoD),
        membro('esq', ombroE, somar(misturarPonto(ombroE, maoE, 0.5), -6, 6), maoE),
        membro('dir', ombroD, somar(misturarPonto(ombroD, maoD, 0.5), 6, 6), maoD),
      ]
    },
  },

  // De frente: elástico preso no alto da porta, puxando até o peito.
  puxada: {
    chao: 181,
    chaves: [
      chave(0, 'Elástico preso no alto', 900, 900),
      chave(1, 'Puxe até o peito', 1200, 300),
      chave(1, 'Cotovelos para baixo', 0, 1100),
      chave(0, 'Suba devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = misturarPonto([118, 22], [128, 68], p)
      const maoD = misturarPonto([202, 22], [192, 68], p)
      const cotoveloE = misturarPonto([128, 42], [118, 90], p)
      const cotoveloD = misturarPonto([192, 42], [202, 90], p)
      return [
        objeto([136, 6], [184, 6]),
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        elastico(maoE, [160, 8], maoD),
        membro('esq', ombroE, cotoveloE, maoE),
        membro('dir', ombroD, cotoveloD, maoD),
      ]
    },
  },

  // De perfil, em pé: o elástico passa pelas costas e as mãos empurram à frente.
  empurrar: {
    chao: 181,
    chaves: [
      chave(0, 'Elástico atrás das costas', 900, 900),
      chave(1, 'Empurre para a frente', 1100, 300),
      chave(1, 'Sem arquear a lombar', 0, 1100),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [160, 100]
      const ombro: Ponto = [162, 55]
      const mao = misturarPonto([178, 72], [212, 62], p)
      return [
        longe('apoio', quadril, [152, 140], [142, 179], [153, 180]),
        tronco(quadril, ombro),
        cabeca([165, 33]),
        membro('apoio', quadril, [172, 140], [178, 179], [189, 180]),
        elastico(mao, [148, 62]),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // De perfil, pisando no elástico: só os cotovelos dobram.
  rosca: {
    chao: 181,
    chaves: [
      chave(0, 'Pés sobre o elástico', 900, 900),
      chave(1, 'Dobre os cotovelos', 1100, 300),
      chave(1, 'Cotovelos junto ao corpo', 0, 1000),
      chave(0, 'Desça devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [160, 100]
      const ombro: Ponto = [162, 54]
      const cotovelo: Ponto = [164, 82]
      const mao = polar(cotovelo, misturar(80, -55, p), 25)
      return [
        longe('apoio', quadril, [156, 140], [154, 179], [165, 180]),
        tronco(quadril, ombro),
        cabeca([165, 32]),
        membro('apoio', quadril, [164, 140], [164, 179], [175, 180]),
        elastico([174, 183], mao),
        membro('dir', ombro, cotovelo, mao),
      ]
    },
  },

  // De frente: o elástico passa por trás e as mãos se juntam à frente do peito.
  crucifixo: {
    chao: 181,
    chaves: [
      chave(0, 'Elástico atrás das costas', 900, 900),
      chave(1, 'Feche os braços à frente', 1200, 300),
      chave(1, 'Aperte o peito', 0, 1100),
      chave(0, 'Abra devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = misturarPonto([98, 66], [154, 76], p)
      const maoD = misturarPonto([222, 66], [166, 76], p)
      return [
        ...pernasDeFrente(),
        elastico(maoE, [146, 70], [174, 70], maoD),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        membro('esq', ombroE, misturarPonto([118, 68], [128, 86], p), maoE),
        membro('dir', ombroD, misturarPonto([202, 68], [192, 86], p), maoD),
      ]
    },
  },

  // De frente, pisando no elástico: empurra dos ombros até o alto.
  desenvolvimento: {
    chao: 181,
    chaves: [
      chave(0, 'Mãos na altura dos ombros', 900, 900),
      chave(1, 'Empurre para o alto', 1200, 300),
      chave(1, 'Sem arquear a lombar', 0, 1000),
      chave(0, 'Desça devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = misturarPonto([126, 58], [140, 9], p)
      const maoD = misturarPonto([194, 58], [180, 9], p)
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        elastico([147, 182], maoE),
        elastico([173, 182], maoD),
        membro('esq', ombroE, misturarPonto([122, 84], [132, 35], p), maoE),
        membro('dir', ombroD, misturarPonto([198, 84], [188, 35], p), maoD),
      ]
    },
  },

  // De frente, pisando no elástico: braços sobem abertos até os ombros.
  'elevacao-lateral': {
    chao: 181,
    chaves: [
      chave(0, 'Pés sobre o elástico', 900, 900),
      chave(1, 'Suba até a linha do ombro', 1300, 300),
      chave(1, 'Cotovelos quase esticados', 0, 1000),
      chave(0, 'Desça devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = polar(ombroE, misturar(98, 183, p), 51)
      const maoD = polar(ombroD, misturar(82, -3, p), 51)
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        elastico([147, 182], maoE),
        elastico([173, 182], maoD),
        membro('esq', ombroE, misturarPonto(ombroE, maoE, 0.52), maoE),
        membro('dir', ombroD, misturarPonto(ombroD, maoD, 0.52), maoD),
      ]
    },
  },

  // De perfil: elástico preso no alto da porta, só os cotovelos esticam.
  'triceps-porta': {
    chao: 181,
    chaves: [
      chave(0, 'Elástico no alto da porta', 900, 900),
      chave(1, 'Estique os cotovelos', 1100, 300),
      chave(1, 'Cotovelos junto ao corpo', 0, 1000),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [150, 100]
      const ombro: Ponto = [154, 55]
      const cotovelo: Ponto = [157, 82]
      const mao = polar(cotovelo, misturar(-42, 78, p), 25)
      return [
        objeto([212, 6], [212, 181]),
        longe('apoio', quadril, [146, 140], [144, 179], [155, 180]),
        tronco(quadril, ombro),
        cabeca([157, 33]),
        membro('apoio', quadril, [154, 140], [154, 179], [165, 180]),
        elastico([210, 12], mao),
        membro('dir', ombro, cotovelo, mao),
      ]
    },
  },

  // De perfil: mãos atrás da cabeça, esticam para o alto.
  'triceps-frances': {
    chao: 181,
    chaves: [
      chave(0, 'Mãos atrás da cabeça', 900, 900),
      chave(1, 'Estique para o alto', 1100, 300),
      chave(1, 'Barriga firme, sem arquear', 0, 1000),
      chave(0, 'Desça devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [160, 104]
      const ombro: Ponto = [160, 60]
      const cotovelo: Ponto = [169, 34]
      const mao = polar(cotovelo, misturar(148, 282, p), 25)
      return [
        longe('apoio', quadril, [154, 143], [146, 179], [157, 180]),
        tronco(quadril, ombro),
        cabeca([157, 39]),
        membro('apoio', quadril, [168, 142], [172, 179], [183, 180]),
        elastico([146, 182], mao),
        membro('dir', ombro, cotovelo, mao),
      ]
    },
  },

  // De perfil, apoiado numa cadeira: sobe na ponta dos pés.
  panturrilha: {
    chao: 181,
    chaves: [
      chave(0, 'Apoie-se numa cadeira', 900, 900),
      chave(1, 'Suba na ponta dos pés', 1000, 300),
      chave(1, 'Segure no alto', 0, 900),
      chave(0, 'Desça devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const sobe = 11 * p
      const quadril: Ponto = [160, 100 - sobe]
      const ombro: Ponto = [161, 54 - sobe]
      const tornozelo: Ponto = [160, 176 - sobe]
      return [
        objeto([196, 82], [196, 181]),
        objeto([196, 136], [222, 136], [222, 181]),
        longe('apoio', quadril, [154, 138 - sobe], [152, 176 - sobe], [164, 181]),
        tronco(quadril, ombro),
        cabeca([163, 32 - sobe]),
        membro('apoio', quadril, [162, 138 - sobe], tornozelo, [175, 181]),
        braco('dir', ombro, [195, 84], 1),
      ]
    },
  },

  // De perfil, segurando numa cadeira: passo para trás e desce.
  afundo: {
    chao: 179,
    chaves: [
      chave(0, 'Segure na cadeira', 900, 900),
      chave(1, 'Passo atrás e desça', 1600, 600),
      chave(0, 'Empurre e volte', 1400, 400),
    ],
    desenhar: (p) => {
      const quadril = misturarPonto([166, 96], [150, 130], p)
      const frente: Ponto = [170, 177]
      const tras = misturarPonto([162, 177], [102, 173], p)
      const ombro = somar(quadril, 4, -47)
      return [
        objeto([204, 80], [204, 181]),
        objeto([204, 132], [238, 132]),
        objeto([234, 132], [234, 181]),
        longe('apoio', quadril, articulacao(quadril, tras, 42, 40, -1), tras, somar(tras, 10, 4)),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 3, -21)),
        membro('dir', quadril, articulacao(quadril, frente, 42, 40, -1), frente, [183, 178]),
        braco('corpo', ombro, [200, 84], 1),
      ]
    },
  },

  // De perfil: o quadril vai para trás com a coluna reta, pisando no elástico.
  'bom-dia': {
    chao: 179,
    chaves: [
      chave(0, 'Pise no meio do elástico', 900, 900),
      chave(1, 'Quadril para trás', 1600, 400),
      chave(1, 'Coluna sempre reta', 0, 1100),
      chave(0, 'Suba apertando o glúteo', 1400, 400),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [166, 177]
      const joelho = polar(tornozelo, -84, 40)
      const quadril = polar(joelho, -90 - misturar(4, 34, p), 42)
      const angulo = -90 + misturar(2, 68, p)
      const ombro = polar(quadril, angulo, 48)
      return [
        longe('apoio', somar(quadril, -7, 0), somar(joelho, -7, 0), somar(tornozelo, -7, 0), [172, 178]),
        tronco(quadril, ombro),
        cabeca(polar(ombro, angulo + 6, 21)),
        membro('apoio', quadril, joelho, tornozelo, [180, 178]),
        elastico([174, 181], somar(ombro, 8, 12)),
        membro('dir', ombro, somar(ombro, 4, 24), somar(ombro, 8, 12)),
      ]
    },
  },

  // De perfil, apoiado nos antebraços e joelhos.
  'prancha-joelhos': {
    chao: 179,
    chaves: [
      chave(0, 'Cotovelos sob os ombros', 900, 900),
      chave(1, 'Alinhe o quadril'),
      chave(1, 'Respire e segure', 0, 1900),
      chave(0, 'Descanse', 1200, 300),
    ],
    desenhar: (p) => {
      const ombro: Ponto = [206, 137]
      const joelho: Ponto = [122, 176]
      // p = 0 com o quadril no chão; p = 1 alinhado dos joelhos aos ombros.
      const quadril = misturarPonto([166, 176], misturarPonto(joelho, ombro, 0.45), p)
      return [
        membro('apoio', quadril, joelho, [94, 156]),
        tronco(quadril, ombro),
        cabeca(polar(ombro, -14, 23)),
        membro('dir', ombro, [208, 176], [234, 177]),
      ]
    },
  },

  // De perfil, deitado: estende um braço e a perna oposta sem descolar a lombar.
  'dead-bug': {
    chao: 174,
    chaves: [
      chave(0, 'Braços e pernas no alto', 900, 900),
      chave(1, 'Estique braço e perna', 1700, 400),
      chave(1, 'Lombar no chão', 0, 1100),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [174, 166]
      const ombro: Ponto = [126, 166]
      const joelhoFixo = polar(quadril, -90, 40)
      const angulo = misturar(-90, -172, p)
      const cotovelo = polar(ombro, angulo, 26)
      const joelho = polar(quadril, misturar(-90, -14, p), 40)
      return [
        longe('apoio', quadril, joelhoFixo, polar(joelhoFixo, 0, 38)),
        longe('apoio', ombro, [ombro[0] + 4, ombro[1] - 50]),
        tronco(quadril, ombro),
        cabeca([103, 163]),
        membro('esq', ombro, cotovelo, polar(cotovelo, angulo, 25)),
        membro('dir', quadril, joelho, polar(joelho, misturar(0, -10, p), 38)),
      ]
    },
  },

  // De perfil, deitado: mãos sob a lombar, um joelho dobrado, só a cabeça e os ombros sobem.
  'curl-up': {
    chao: 175,
    chaves: [
      chave(0, 'Mãos embaixo da lombar', 900, 1100),
      chave(1, 'Suba pouco os ombros', 1100, 200),
      chave(1, 'Segure 3 segundos', 0, 2000),
      chave(0, 'Desça devagar', 1100, 500),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [174, 168]
      const ombro = misturarPonto([126, 168], [128, 157], p)
      return [
        longe('apoio', quadril, [214, 171], [254, 172]),
        tronco(quadril, ombro, misturarPonto([150, 168], [152, 165], p)),
        cabeca(misturarPonto([103, 165], [107, 147], p)),
        membro('apoio', quadril, [204, 130], [220, 174], [232, 175]),
        membro('dir', ombro, [144, 174], [166, 173]),
      ]
    },
  },

  // De frente: abre um pé de cada vez (sem saltar) enquanto os braços sobem.
  polichinelo: {
    chao: 181,
    ciclo: 1800,
    chaves: passos('Abra um pé por vez', 'Braços sobem juntos', 'Sem saltar'),
    desenhar: (p) => {
      const s = Math.sin(VOLTA * p)
      const alto = Math.abs(s)
      const peE: Ponto = [147 - 34 * Math.max(0, s), 179]
      const peD: Ponto = [173 + 34 * Math.max(0, -s), 179]
      const subir = (lado: -1 | 1): Peca => {
        const ombro: Ponto = [160 + lado * 18, 62]
        const angulo = lado < 0 ? 94 + 156 * alto : 86 - 156 * alto
        const cotovelo = polar(ombro, angulo, 28)
        return membro(lado < 0 ? 'esq' : 'dir', ombro, cotovelo, polar(cotovelo, angulo, 26))
      }
      return [
        membro('esq', [150, 110], misturarPonto([150, 110], peE, 0.5), peE, [peE[0] - 10, 180]),
        membro('dir', [170, 110], misturarPonto([170, 110], peD, 0.5), peD, [peD[0] + 10, 180]),
        membro('corpo', [150, 110], [170, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [142, 62], [178, 62]),
        cabeca([160, 39]),
        subir(-1),
        subir(1),
      ]
    },
  },

  // De perfil, em guarda: socos alternados.
  soco: {
    chao: 181,
    ciclo: 1100,
    chaves: passos('Mãos na frente do queixo', 'Um braço de cada vez', 'Barriga firme'),
    desenhar: (p) => {
      const s = Math.sin(VOLTA * p)
      const quadril: Ponto = [158, 102]
      const ombro: Ponto = [165, 56]
      const mao = (forca: number): Ponto => misturarPonto([186, 66], [215, 55], forca)
      const perna = (tornozelo: Ponto) => comPe(quadril, articulacao(quadril, tornozelo, 42, 40, -1), tornozelo)
      return [
        longe('apoio', ...perna([136, 178])),
        braco('esq', somar(ombro, -3, 0), mao(Math.max(0, -s)), 1),
        tronco(quadril, ombro),
        cabeca([169, 34]),
        membro('apoio', ...perna([184, 178])),
        braco('dir', ombro, mao(Math.max(0, s)), 1),
      ]
    },
  },

  // De frente, meio agachado, andando para os lados com o elástico nas coxas.
  'passo-elastico': {
    chao: 181,
    ciclo: 2200,
    chaves: passos('Elástico acima do joelho', 'Passo para o lado', 'Joelhos sempre abertos'),
    desenhar: (p) => {
      const x = 160 + 26 * Math.sin(VOLTA * p)
      const abre = 7 * Math.cos(VOLTA * p)
      const peE: Ponto = [x - 32 - abre, 179]
      const peD: Ponto = [x + 32 + abre, 179]
      const ombroE: Ponto = [x - 18, 78]
      const ombroD: Ponto = [x + 18, 78]
      return [
        membro('esq', [x - 11, 126], [x - 36, 150], peE, [peE[0] - 9, 180]),
        membro('dir', [x + 11, 126], [x + 36, 150], peD, [peD[0] + 9, 180]),
        membro('corpo', [x - 11, 126], [x + 11, 126]),
        tronco([x, 126], [x, 78]),
        membro('corpo', ombroE, ombroD),
        cabeca([x, 55]),
        membro('esq', ombroE, [x - 24, 100], [x - 5, 102]),
        membro('dir', ombroD, [x + 24, 100], [x + 5, 102]),
        elastico([x - 33, 147], [x + 33, 147]),
      ]
    },
  },

  // De perfil: sobe e desce um degrau baixo. p = 1 um pé em cima, p = 2 os dois.
  degrau: {
    chao: 182,
    chaves: [
      chave(0, 'Degrau baixo à frente', 800, 600),
      chave(1, 'Pé inteiro no degrau', 900, 200),
      chave(2, 'Suba com o outro', 900, 400),
      chave(1, 'Desça um pé', 900, 100),
      chave(0, 'Desça o outro', 900, 200),
    ],
    desenhar: (p) => {
      const um = Math.min(p, 1)
      const dois = Math.max(0, p - 1)
      const frente = misturarPonto([166, 180], [200, 163], um)
      const tras = misturarPonto([156, 180], [192, 163], dois)
      const quadril: Ponto = [misturar(160, 177, um) + 17 * dois, 100 - 3 * um - 14 * dois]
      const ombro = somar(quadril, 4, -47)
      const perna = (tornozelo: Ponto) => comPe(quadril, articulacao(quadril, tornozelo, 42, 40, -1), tornozelo)
      return [
        objeto([184, 167], [262, 167]),
        objeto([184, 167], [184, 184]),
        objeto([262, 167], [262, 184]),
        longe('esq', ...perna(tras)),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 3, -21)),
        membro('dir', ...perna(frente)),
        membro('corpo', ombro, somar(ombro, 8, 26), somar(ombro, 20, 44)),
      ]
    },
  },

  // De perfil: de quatro apoios para sentado nos calcanhares, braços à frente.
  crianca: {
    chao: 179,
    chaves: [
      chave(0, 'Comece em quatro apoios', 900, 700),
      chave(1, 'Sente nos calcanhares', 1800, 400),
      chave(1, 'Respire e relaxe', 0, 2200),
      chave(0, 'Volte devagar', 1500, 300),
    ],
    desenhar: (p) => {
      const joelho: Ponto = [150, 176]
      const quadril = misturarPonto([150, 135], [118, 152], p)
      const ombro = misturarPonto([198, 135], [164, 163], p)
      const mao = misturarPonto([200, 176], [236, 177], p)
      return [
        membro('apoio', quadril, joelho, [106, 177]),
        // As costas arredondam ao sentar nos calcanhares.
        tronco(quadril, ombro, misturarPonto([174, 135], [146, 138], p)),
        cabeca(polar(ombro, misturar(-10, 16, p), 24)),
        membro('dir', ombro, somar(misturarPonto(ombro, mao, 0.5), 0, 2 * p), mao),
      ]
    },
  },

  // De perfil, deitado: uma perna sobe, mãos atrás da coxa.
  posterior: {
    chao: 177,
    chaves: [
      chave(0, 'Segure atrás da coxa', 900, 1000),
      chave(1, 'Estique sem forçar', 1800, 300),
      chave(1, 'Respire fundo', 0, 2000),
      chave(0, 'Volte devagar', 1500, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [166, 170]
      const ombro: Ponto = [118, 170]
      const angulo = -misturar(42, 82, p)
      const joelho = polar(quadril, angulo, 42)
      return [
        longe('apoio', quadril, [208, 172], [248, 173]),
        tronco(quadril, ombro),
        cabeca([95, 167]),
        membro('dir', quadril, joelho, polar(joelho, angulo, 40)),
        braco('corpo', ombro, polar(quadril, angulo, 22), -1),
      ]
    },
  },

  // De perfil, deitado: tornozelo no joelho oposto (formato de 4), coxa em direção ao peito.
  figura4: {
    chao: 177,
    chaves: [
      chave(0, 'Tornozelo no outro joelho', 900, 1100),
      chave(1, 'Traga a coxa ao peito', 1700, 300),
      chave(1, 'Respire e segure', 0, 2000),
      chave(0, 'Volte devagar', 1500, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [164, 170]
      const ombro: Ponto = [116, 170]
      const joelhoBase = polar(quadril, misturar(-48, -90, p), 48)
      const joelhoCima = polar(quadril, misturar(-100, -132, p), 46)
      return [
        tronco(quadril, ombro),
        cabeca([93, 167]),
        membro('apoio', quadril, joelhoBase, somar(joelhoBase, 36, 12)),
        membro('dir', quadril, joelhoCima, somar(joelhoBase, -2, -7)),
      ]
    },
  },

  /* ---------------- yoga ---------------- */

  // De frente, em pé: os braços sobem ao puxar o ar.
  montanha: {
    chao: 181,
    chaves: [
      chave(0, 'Pés juntos, coluna longa', 900, 1200),
      chave(1, 'Puxe o ar e suba', 2400, 300),
      chave(1, 'Ombros longe das orelhas', 0, 1500),
      chave(0, 'Solte o ar e desça', 2800, 300),
    ],
    desenhar: (p) => {
      const braco = (lado: -1 | 1): Peca => {
        const ombro: Ponto = [160 + lado * 17, 62]
        const angulo = lado < 0 ? misturar(96, 262, p) : misturar(84, -82, p)
        const cotovelo = polar(ombro, angulo, 27)
        return membro(lado < 0 ? 'esq' : 'dir', ombro, cotovelo, polar(cotovelo, angulo, 25))
      }
      return [
        membro('esq', [153, 110], [153, 145], [153, 179], [145, 180]),
        membro('dir', [167, 110], [167, 145], [167, 179], [175, 180]),
        membro('corpo', [153, 110], [167, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [143, 62], [177, 62]),
        cabeca([160, 39]),
        braco(-1),
        braco(1),
      ]
    },
  },

  // De perfil: de quatro apoios, o quadril sobe formando um V.
  cachorro: {
    chao: 179,
    chaves: [
      chave(0, 'Comece em quatro apoios', 900, 900),
      chave(1, 'Suba o quadril', 2000, 400),
      chave(1, 'Joelhos podem dobrar', 0, 2000),
      chave(0, 'Desça devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const quadril = misturarPonto([140, 130], [150, 100], p)
      const ombro = misturarPonto([188, 132], [186, 132], p)
      const mao = misturarPonto([196, 178], [212, 178], p)
      const tornozelo = misturarPonto([96, 176], [114, 174], p)
      const joelho = p < 0.5 ? misturarPonto([140, 174], articulacao(quadril, tornozelo, 42, 40, -1), p * 2) : articulacao(quadril, tornozelo, 42, 40, -1)
      return [
        membro('apoio', quadril, joelho, tornozelo, somar(tornozelo, -8, 3)),
        tronco(quadril, ombro),
        cabeca(misturarPonto([210, 128], [192, 154], p)),
        membro('corpo', ombro, misturarPonto(ombro, mao, 0.5), mao),
      ]
    },
  },

  // De perfil: passo largo, joelho da frente dobrado e braços ao alto.
  guerreiro1: {
    chao: 179,
    chaves: [
      chave(0, 'Um passo largo à frente', 900, 900),
      chave(1, 'Dobre o joelho da frente', 2000, 400),
      chave(1, 'Braços ao alto, respire', 0, 2200),
      chave(0, 'Volte devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const quadril = misturarPonto([154, 100], [166, 124], p)
      const frente: Ponto = [206, 178]
      const tras: Ponto = [104, 178]
      const ombro = somar(quadril, 2, -47)
      const angulo = misturar(80, -80, p)
      const cotovelo = polar(ombro, angulo, 27)
      return [
        longe('apoio', quadril, articulacao(quadril, tras, 42, 40, -1), tras, somar(tras, -8, 3)),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 2, -21)),
        membro('dir', ...comPe(quadril, articulacao(quadril, frente, 42, 40, -1), frente)),
        membro('corpo', ombro, cotovelo, polar(cotovelo, angulo, 25)),
      ]
    },
  },

  // De frente: pernas afastadas, um joelho dobrado e braços abertos.
  guerreiro2: {
    chao: 181,
    chaves: [
      chave(0, 'Pés bem afastados', 900, 900),
      chave(1, 'Dobre um dos joelhos', 2000, 400),
      chave(1, 'Braços na linha dos ombros', 0, 2200),
      chave(0, 'Estique e desça os braços', 1600, 300),
    ],
    desenhar: (p) => {
      const centro: Ponto = [misturar(160, 148, p), misturar(110, 124, p)]
      const ombroE = somar(centro, -18, -49)
      const ombroD = somar(centro, 18, -49)
      const peE: Ponto = [96, 179]
      const peD: Ponto = [226, 179]
      const joelhoE = misturarPonto([126, 145], [98, 143], p)
      const braco = (ombro: Ponto, angulo: number, cor: Cor): Peca => {
        const cotovelo = polar(ombro, angulo, 27)
        return membro(cor, ombro, cotovelo, polar(cotovelo, angulo, 25))
      }
      return [
        membro('esq', somar(centro, -11, 0), joelhoE, peE, [peE[0] - 11, 180]),
        membro('dir', somar(centro, 11, 0), misturarPonto(somar(centro, 11, 0), peD, 0.5), peD, [peD[0] + 9, 180]),
        membro('corpo', somar(centro, -11, 0), somar(centro, 11, 0)),
        tronco(centro, somar(centro, 0, -49)),
        membro('corpo', ombroE, ombroD),
        cabeca(somar(centro, -3 * p, -72)),
        braco(ombroE, misturar(100, 180, p), 'esq'),
        braco(ombroD, misturar(80, 0, p), 'dir'),
      ]
    },
  },

  // De frente: pernas esticadas, tronco inclina e a mão vai à canela.
  triangulo: {
    chao: 181,
    chaves: [
      chave(0, 'Braços abertos', 900, 900),
      chave(1, 'Incline para o lado', 2200, 400),
      chave(1, 'Mão na canela, respire', 0, 2200),
      chave(0, 'Suba devagar', 1800, 300),
    ],
    desenhar: (p) => {
      const centro: Ponto = [160, 116]
      const angulo = rad(-55 * p)
      const girar = (dx: number, dy: number): Ponto => [
        centro[0] + dx * Math.cos(angulo) - dy * Math.sin(angulo),
        centro[1] + dx * Math.sin(angulo) + dy * Math.cos(angulo),
      ]
      const ombroE = girar(-17, -46)
      const ombroD = girar(17, -46)
      // Braços abertos que giram até ficar na vertical: um desce, o outro sobe.
      const braco = (ombro: Ponto, graus: number, cor: Cor): Peca => membro(cor, ombro, polar(ombro, graus, 27), polar(ombro, graus, 52))
      return [
        membro('esq', [150, 116], [128, 148], [106, 179], [96, 180]),
        membro('dir', [170, 116], [192, 148], [214, 179], [224, 180]),
        membro('corpo', [150, 116], [170, 116]),
        tronco(centro, girar(0, -46)),
        membro('corpo', ombroE, ombroD),
        cabeca(girar(0, -68)),
        braco(ombroE, misturar(180, 95, p), 'esq'),
        braco(ombroD, misturar(0, -85, p), 'dir'),
      ]
    },
  },

  // De frente: apoio em uma perna, o outro pé encosta na panturrilha.
  arvore: {
    chao: 181,
    chaves: [
      chave(0, 'Perto de uma cadeira', 900, 900),
      chave(1, 'Pé na panturrilha', 1800, 400),
      chave(1, 'Olhe um ponto parado', 0, 2400),
      chave(0, 'Desça o pé devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const joelho = misturarPonto([151, 145], [124, 138], p)
      const pe = misturarPonto([151, 179], [165, 152], p)
      const braco = (lado: -1 | 1): Peca => {
        const ombro: Ponto = [160 + lado * 17, 62]
        const mao = misturarPonto([160 + lado * 24, 114], [160 + lado * 3, 90], p)
        return membro(lado < 0 ? 'esq' : 'dir', ombro, somar(misturarPonto(ombro, mao, 0.5), lado * (4 + 10 * p), 2), mao)
      }
      return [
        membro('dir', [167, 110], [167, 145], [167, 179], [176, 180]),
        membro('esq', [153, 110], joelho, pe),
        membro('corpo', [153, 110], [167, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [143, 62], [177, 62]),
        cabeca([160, 39]),
        braco(-1),
        braco(1),
      ]
    },
  },

  // De perfil, de barriga para baixo, apoiado nos antebraços: só o peito sobe.
  esfinge: {
    chao: 177,
    chaves: [
      chave(0, 'Deite de barriga para baixo', 900, 900),
      chave(1, 'Apoie os antebraços', 2000, 400),
      chave(1, 'Peito sobe sem forçar', 0, 2200),
      chave(0, 'Desça devagar', 1600, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [142, 172]
      const ombro = misturarPonto([190, 171], [186, 143], p)
      const cotovelo: Ponto = [190, 176]
      return [
        membro('apoio', quadril, [100, 175], [60, 176]),
        tronco(quadril, ombro, misturarPonto([166, 172], [162, 164], p)),
        cabeca(misturarPonto([212, 168], [199, 122], p)),
        membro('dir', ombro, cotovelo, [222, 177]),
      ]
    },
  },

  // Visto de cima, deitado de costas: joelhos vão para um lado e depois para o outro.
  torcao: {
    chao: 190,
    chaves: [
      chave(0, 'Deitado, braços abertos', 900, 900),
      chave(1, 'Joelhos para um lado', 2200, 400),
      chave(1, 'Ombros no chão, respire', 0, 1800),
      chave(0, 'Volte ao centro', 1600, 200),
      chave(-1, 'Agora o outro lado', 2200, 1800),
      chave(0, 'Volte ao centro', 1600, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [160, 100]
      const joelho: Ponto = [186 - 14 * Math.abs(p), 100 + 52 * p]
      const pe: Ponto = [160 - 8 * Math.abs(p), 100 + 66 * p]
      return [
        membro('corpo', [98, 100], [98, 36]),
        membro('corpo', [98, 100], [98, 164]),
        tronco([160, 100], [100, 100]),
        cabeca([74, 100]),
        membro('apoio', quadril, joelho, pe),
        longe('apoio', somar(quadril, 0, 6), somar(joelho, -4, 6), somar(pe, -4, 6)),
      ]
    },
  },

  // De perfil, deitado com o quadril perto da parede e as pernas apoiadas nela.
  'pernas-parede': {
    chao: 178,
    chaves: [
      chave(0, 'Quadril perto da parede', 900, 900),
      chave(1, 'Suba as pernas na parede', 2200, 400),
      chave(1, 'Solte o corpo e respire', 0, 3000),
      chave(0, 'Dobre os joelhos e desça', 1800, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [200, 174]
      const ombro: Ponto = [150, 174]
      const joelho = misturarPonto([172, 138], [206, 134], p)
      const pe = misturarPonto([196, 160], [208, 94], p)
      return [
        objeto([216, 40], [216, 184]),
        tronco(quadril, ombro, [175, 174 - 4 * p]),
        cabeca([127, 171]),
        membro('apoio', quadril, joelho, pe, somar(pe, 4, -10)),
        membro('corpo', ombro, [172, 180], [194, 180]),
      ]
    },
  },

  // De perfil, deitado: relaxamento com a respiração.
  savasana: {
    chao: 177,
    chaves: [
      chave(0, 'Deite e relaxe', 900, 1200),
      chave(1, 'Puxe o ar devagar', 3200, 300),
      chave(0, 'Solte o ar sem pressa', 4200, 600),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [170, 172]
      const ombro: Ponto = [120, 172]
      return [
        longe('apoio', quadril, [212, 174], [252, 175]),
        tronco(quadril, ombro, [145, 172 - 9 * p]),
        cabeca([97, 168]),
        membro('apoio', quadril, [214, 175], [255, 176], [258, 166]),
        membro('dir', ombro, [146, 178], [172, 179]),
      ]
    },
  },

  // De perfil, deitado: a barriga sobe ao puxar o ar.
  respiracao: {
    chao: 175,
    chaves: [
      chave(0, 'Mãos na barriga', 900, 900),
      chave(1, 'Puxe o ar pelo nariz', 2600, 500),
      chave(0, 'Solte devagar pela boca', 3200, 500),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [178, 168]
      const ombro: Ponto = [130, 168]
      return [
        longe('apoio', quadril, [212, 132], [228, 174]),
        tronco(quadril, ombro, [154, 168 - 17 * p]),
        cabeca([107, 165]),
        membro('apoio', quadril, [206, 129], [218, 174], [229, 175]),
        membro('dir', ombro, [144, 146 - 6 * p], [155, 157 - 12 * p]),
      ]
    },
  },

  /* ---------------- mais opções, para o treino não se repetir ---------------- */

  // De perfil: o calcanhar vai para trás, sem saltar.
  'calcanhar-gluteo': {
    chao: 181,
    ciclo: 1300,
    chaves: passos('Calcanhar para trás', 'Um de cada vez', 'Sem pular'),
    desenhar: (p) => {
      const quadril: Ponto = [160, 97]
      const ombro: Ponto = [163, 50]
      const s = Math.sin(VOLTA * p)
      const perna = (forca: number): Ponto[] => {
        const e = Math.max(0, forca)
        const joelho = polar(quadril, 90 + 6 * e, 42)
        const canela = 90 + 128 * e
        const tornozelo = polar(joelho, canela, 40)
        return [quadril, joelho, tornozelo, polar(tornozelo, canela - 90, 11)]
      }
      const bracoSolto = (forca: number): Ponto[] => {
        const a = 90 - 35 * forca
        const cotovelo = polar(ombro, a, 27)
        return [ombro, cotovelo, polar(cotovelo, a - 45, 24)]
      }
      return [
        longe('esq', ...perna(-s)),
        longe('esq', ...bracoSolto(s)),
        tronco(quadril, ombro),
        cabeca([165, 29]),
        membro('dir', ...perna(s)),
        membro('dir', ...bracoSolto(-s)),
      ]
    },
  },

  // De perfil: um chute baixo de cada vez, dobrando o joelho antes de esticar.
  'chute-frente': {
    chao: 181,
    ciclo: 1800,
    chaves: passos('Chute baixo à frente', 'Um de cada vez', 'Tronco parado'),
    desenhar: (p) => {
      const quadril: Ponto = [152, 97]
      const ombro: Ponto = [151, 50]
      const s = Math.sin(VOLTA * p)
      const perna = (forca: number): Ponto[] => {
        const e = Math.max(0, forca)
        const coxa = 90 - 46 * e
        const canela = coxa + 55 * Math.sin(Math.PI * e)
        const joelho = polar(quadril, coxa, 42)
        const tornozelo = polar(joelho, canela, 40)
        return [quadril, joelho, tornozelo, polar(tornozelo, canela - 90, 11)]
      }
      const guarda = (x: number): Ponto[] => [ombro, [x, 74], [x + 14, 62]]
      return [
        longe('esq', ...perna(-s)),
        longe('esq', ...guarda(158)),
        tronco(quadril, ombro),
        cabeca([153, 29]),
        membro('dir', ...perna(s)),
        membro('dir', ...guarda(164)),
      ]
    },
  },

  // De frente: um chute baixo para o lado, depois o outro.
  'chute-lado': {
    chao: 181,
    ciclo: 1800,
    chaves: passos('Chute para o lado', 'Um de cada vez', 'Tronco parado'),
    desenhar: (p) => {
      const s = Math.sin(VOLTA * p)
      const perna = (lado: -1 | 1): Peca => {
        const quadril: Ponto = [160 + lado * 10, 110]
        const angulo = 90 - lado * 38 * Math.max(0, lado * s)
        const joelho = polar(quadril, angulo, 35)
        const tornozelo = polar(joelho, angulo, 35)
        return membro(lado < 0 ? 'esq' : 'dir', quadril, joelho, tornozelo, [tornozelo[0] + lado * 10, tornozelo[1] + 1])
      }
      return [
        perna(-1),
        perna(1),
        membro('corpo', [150, 110], [170, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [142, 62], [178, 62]),
        cabeca([160, 39]),
        membro('esq', [142, 62], [130, 90], [148, 104]),
        membro('dir', [178, 62], [190, 90], [172, 104]),
      ]
    },
  },

  // De frente: um braço de cada vez sobe dos ombros até o alto.
  'soco-alto': {
    chao: 181,
    ciclo: 1400,
    chaves: passos('Mãos nos ombros', 'Um braço de cada vez', 'Barriga firme'),
    desenhar: (p) => {
      const s = Math.sin(VOLTA * p)
      const bracoDe = (lado: -1 | 1): Peca => {
        const e = Math.max(0, lado * s)
        const ombro: Ponto = [160 + lado * 18, 62]
        const mao = misturarPonto([160 + lado * 22, 52], [160 + lado * 16, 10], e)
        const cotovelo = misturarPonto([160 + lado * 34, 82], [160 + lado * 22, 36], e)
        return membro(lado < 0 ? 'esq' : 'dir', ombro, cotovelo, mao)
      }
      return [...pernasDeFrente(), tronco([160, 110], [160, 62]), membro('corpo', [142, 62], [178, 62]), cabeca([160, 39]), bracoDe(-1), bracoDe(1)]
    },
  },

  // De frente, segurando numa cadeira: a perna abre e cruza à frente.
  pendulo: {
    chao: 181,
    ciclo: 2400,
    chaves: passos('Segure na cadeira', 'Balance a perna', 'Cruze na frente'),
    desenhar: (p) => {
      const angulo = 81 - 31 * Math.sin(VOLTA * p)
      const joelho = polar([170, 110], angulo, 35)
      const tornozelo = polar(joelho, angulo, 35)
      return [
        objeto([104, 96], [104, 181]),
        objeto([76, 136], [104, 136]),
        objeto([76, 136], [76, 181]),
        membro('esq', [150, 110], [148, 145], [147, 179], [137, 180]),
        membro('corpo', [150, 110], [170, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [142, 62], [178, 62]),
        cabeca([160, 39]),
        braco('esq', [142, 62], [106, 98], -1),
        membro('dir', [178, 62], [194, 86], [172, 104]),
        membro('dir', [170, 110], joelho, tornozelo, [tornozelo[0] + 10, tornozelo[1] + 1]),
      ]
    },
  },

  // De perfil, na ponte: tira um pé de cada vez sem deixar o quadril cair.
  'ponte-marcha': {
    chao: 173,
    ciclo: 3200,
    chaves: passos('Suba o quadril e segure', 'Um pé de cada vez', 'Quadril não cai'),
    desenhar: (p) => {
      const ombro: Ponto = [92, 161]
      const quadril = polar(ombro, -27, 58)
      const s = Math.sin(VOLTA * p)
      const perna = (forca: number): Ponto[] => {
        const e = Math.max(0, Math.min(1, forca * 1.6))
        const tornozelo = misturarPonto([206, 165], [198, 112], e)
        return [quadril, articulacao(quadril, tornozelo, 55, 52, -1), tornozelo, somar(tornozelo, 14, 3 - 10 * e)]
      }
      return [
        longe('esq', ...perna(-s)),
        cabeca([68, 157]),
        tronco(ombro, quadril),
        membro('dir', ...perna(s)),
        membro('corpo', ombro, [118, 168], [150, 169]),
      ]
    },
  },

  // De perfil, deitado com os joelhos no alto: um calcanhar desce até quase o chão.
  'toque-calcanhar': {
    chao: 174,
    ciclo: 3400,
    chaves: passos('Joelhos em 90 graus', 'Desça um calcanhar', 'Lombar no chão'),
    desenhar: (p) => {
      const quadril: Ponto = [174, 166]
      const ombro: Ponto = [126, 166]
      const s = Math.sin(VOLTA * p)
      const perna = (forca: number): Ponto[] => {
        const e = Math.max(0, forca)
        const joelho = polar(quadril, misturar(-90, -38, e), 40)
        return [quadril, joelho, polar(joelho, misturar(0, 58, e), 38)]
      }
      return [
        longe('esq', ...perna(-s)),
        tronco(quadril, ombro),
        cabeca([103, 163]),
        membro('corpo', ombro, [146, 172], [170, 173]),
        membro('dir', ...perna(s)),
      ]
    },
  },

  // De perfil, elástico preso ao lado: as mãos vão à frente e o tronco não gira.
  'anti-giro': {
    chao: 181,
    chaves: [
      chave(0, 'Elástico preso ao lado', 900, 900),
      chave(1, 'Estique os braços', 1100, 300),
      chave(1, 'Não deixe o corpo girar', 0, 1500),
      chave(0, 'Volte devagar', 1200, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [150, 102]
      const ombro: Ponto = [152, 56]
      const mao = misturarPonto([172, 72], [202, 66], p)
      return [
        objeto([66, 40], [66, 181]),
        longe('apoio', quadril, [140, 140], [136, 179], [147, 180]),
        tronco(quadril, ombro),
        cabeca([155, 34]),
        membro('apoio', quadril, [163, 140], [164, 179], [175, 180]),
        elastico([68, 72], mao),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // De perfil, mãos na mesa: o corpo fica em linha reta e parado.
  'prancha-mesa': {
    chao: 180,
    chaves: [
      chave(0, 'Mãos firmes na mesa', 900, 900),
      chave(1, 'Corpo em linha reta'),
      chave(1, 'Respire e segure', 0, 1900),
      chave(0, 'Descanse', 1200, 300),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [90, 176]
      const ombro: Ponto = [190, 82]
      const mao: Ponto = [204, 130]
      const quadril = somar(misturarPonto(tornozelo, ombro, 0.62), 0, 12 * (1 - p))
      const d = Math.hypot(ombro[0] - quadril[0], ombro[1] - quadril[1])
      return [
        objeto([196, 134], [268, 134]),
        objeto([256, 134], [256, 181]),
        membro('apoio', quadril, misturarPonto(quadril, tornozelo, 0.52), tornozelo, [86, 180]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, (22 * (ombro[0] - quadril[0])) / d, (22 * (ombro[1] - quadril[1])) / d)),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // De perfil, deitado: abraça os joelhos e traz ao peito.
  'joelhos-peito': {
    chao: 175,
    chaves: [
      chave(0, 'Deite, joelhos dobrados', 900, 900),
      chave(1, 'Abrace os joelhos', 1500, 300),
      chave(1, 'Solte a lombar e respire', 0, 2200),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [170, 168]
      const ombro: Ponto = [122, 168]
      const joelho = misturarPonto([204, 132], [144, 132], p)
      const tornozelo = misturarPonto([220, 173], [180, 128], p)
      return [
        tronco(quadril, ombro),
        cabeca([99, 165]),
        membro('apoio', quadril, joelho, tornozelo),
        braco('dir', ombro, misturarPonto([150, 174], [158, 136], p), -1),
      ]
    },
  },

  // De perfil, segurando numa cadeira: o calcanhar vai ao glúteo, a mão segura o pé.
  'alongar-coxa': {
    chao: 181,
    chaves: [
      chave(0, 'Segure na cadeira', 900, 900),
      chave(1, 'Calcanhar no glúteo', 1500, 300),
      chave(1, 'Joelhos juntos', 0, 2200),
      chave(0, 'Solte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [160, 100]
      const ombro: Ponto = [161, 54]
      const joelho = polar(quadril, misturar(90, 101, p), 40)
      const tornozelo = polar(joelho, misturar(90, 240, p), 40)
      return [
        objeto([200, 82], [200, 181]),
        objeto([200, 136], [226, 136], [226, 181]),
        longe('apoio', quadril, [159, 140], [157, 178], [168, 180]),
        tronco(quadril, ombro),
        cabeca([163, 32]),
        braco('corpo', ombro, [199, 84], 1),
        membro('dir', quadril, joelho, tornozelo),
        membro('dir', ombro, misturarPonto([166, 82], [138, 80], p), misturarPonto([168, 108], tornozelo, p)),
      ]
    },
  },

  // De perfil, antebraço no batente da porta: um passo à frente abre o peito.
  'alongar-peito': {
    chao: 181,
    chaves: [
      chave(0, 'Antebraço na porta', 900, 900),
      chave(1, 'Dê um passo à frente', 1500, 300),
      chave(1, 'Sinta o peito abrir', 0, 2200),
      chave(0, 'Volte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [misturar(156, 168, p), 102]
      const ombro = somar(quadril, -1, -46)
      return [
        objeto([132, 4], [132, 181]),
        longe('apoio', quadril, [146, 141], [136, 179], [147, 180]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, 4, -22)),
        membro('apoio', quadril, [misturar(170, 188, p), 140], [misturar(174, 196, p), 179], [misturar(185, 207, p), 180]),
        membro('dir', ombro, [136, 58], [135, 30]),
      ]
    },
  },

  // De perfil, sentado no chão: puxa o elástico preso na sola dos pés.
  'remada-sentado': {
    chao: 172,
    chaves: [
      chave(0, 'Elástico na sola dos pés', 900, 900),
      chave(1, 'Puxe os cotovelos atrás', 1100, 300),
      chave(1, 'Peito aberto', 0, 1000),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [120, 168]
      const ombro: Ponto = [122, 121]
      const mao = misturarPonto([172, 134], [136, 142], p)
      return [
        tronco(quadril, ombro),
        cabeca([124, 99]),
        membro('apoio', quadril, [173, 158], [224, 169], [227, 157]),
        elastico([228, 162], mao),
        braco('dir', ombro, mao, 1),
      ]
    },
  },

  // De perfil, elástico no alto: os braços retos descem até as coxas.
  'puxada-reta': {
    chao: 181,
    chaves: [
      chave(0, 'Elástico no alto da porta', 900, 900),
      chave(1, 'Braços retos até a coxa', 1200, 300),
      chave(1, 'Aperte as costas', 0, 1000),
      chave(0, 'Volte devagar', 1500, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [156, 102]
      const ombro: Ponto = [160, 56]
      const mao = polar(ombro, misturar(-30, 98, p), 50)
      return [
        objeto([250, 4], [250, 181]),
        longe('apoio', quadril, [152, 141], [148, 179], [159, 180]),
        tronco(quadril, ombro),
        cabeca([164, 34]),
        membro('apoio', quadril, [164, 141], [166, 179], [177, 180]),
        elastico([248, 10], mao),
        membro('dir', ombro, misturarPonto(ombro, mao, 0.52), mao),
      ]
    },
  },

  // De frente, cotovelos colados no corpo: só os antebraços abrem.
  'rotacao-externa': {
    chao: 181,
    chaves: [
      chave(0, 'Cotovelos no corpo', 900, 900),
      chave(1, 'Abra os antebraços', 1200, 300),
      chave(1, 'Aperte as escápulas', 0, 1000),
      chave(0, 'Volte devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      const maoE = misturarPonto([152, 93], [108, 86], p)
      const maoD = misturarPonto([168, 93], [212, 86], p)
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        membro('esq', ombroE, [138, 90], maoE),
        membro('dir', ombroD, [182, 90], maoD),
        elastico(maoE, maoD),
      ]
    },
  },

  // De frente, pisando no elástico: um braço de cada vez.
  'rosca-alternada': {
    chao: 181,
    chaves: [
      chave(0, 'Pés sobre o elástico', 900, 700),
      chave(1, 'Dobre um braço', 1000, 300),
      chave(0, 'Desça devagar', 1200, 200),
      chave(-1, 'Agora o outro', 1000, 300),
      chave(0, 'Desça devagar', 1200, 200),
    ],
    desenhar: (p) => {
      const ombroE: Ponto = [142, 62]
      const ombroD: Ponto = [178, 62]
      // A mão sobe um pouco para dentro, para o antebraço aparecer de frente.
      const maoE = misturarPonto([134, 114], [154, 69], Math.max(0, -p))
      const maoD = misturarPonto([186, 114], [166, 69], Math.max(0, p))
      return [
        ...pernasDeFrente(),
        tronco([160, 110], [160, 62]),
        membro('corpo', ombroE, ombroD),
        cabeca([160, 39]),
        elastico([147, 182], maoE),
        elastico([173, 182], maoD),
        membro('esq', ombroE, [134, 89], maoE),
        membro('dir', ombroD, [186, 89], maoD),
      ]
    },
  },

  // De perfil, elástico no alto: cotovelos na linha do ombro, as mãos vêm à testa.
  'rosca-alta': {
    chao: 181,
    chaves: [
      chave(0, 'Cotovelos na linha do ombro', 900, 900),
      chave(1, 'Traga as mãos à testa', 1100, 300),
      chave(1, 'Aperte o bíceps', 0, 900),
      chave(0, 'Estique devagar', 1400, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [150, 102]
      const ombro: Ponto = [153, 57]
      const cotovelo: Ponto = [180, 59]
      const mao = polar(cotovelo, misturar(-8, -150, p), 25)
      return [
        objeto([250, 4], [250, 181]),
        longe('apoio', quadril, [146, 141], [142, 179], [153, 180]),
        tronco(quadril, ombro),
        cabeca([156, 35]),
        membro('apoio', quadril, [158, 141], [160, 179], [171, 180]),
        elastico([248, 12], mao),
        membro('dir', ombro, cotovelo, mao),
      ]
    },
  },

  // De perfil, pisando no elástico: braços retos sobem à frente até o ombro.
  'elevacao-frontal': {
    chao: 181,
    chaves: [
      chave(0, 'Pés sobre o elástico', 900, 900),
      chave(1, 'Suba até o ombro', 1200, 300),
      chave(1, 'Tronco parado', 0, 900),
      chave(0, 'Desça devagar', 1500, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [156, 100]
      const ombro: Ponto = [158, 54]
      const mao = polar(ombro, misturar(86, -2, p), 50)
      return [
        longe('apoio', quadril, [152, 140], [150, 179], [161, 180]),
        tronco(quadril, ombro),
        cabeca([161, 32]),
        membro('apoio', quadril, [160, 140], [160, 179], [171, 180]),
        elastico([172, 183], mao),
        membro('dir', ombro, misturarPonto(ombro, mao, 0.52), mao),
      ]
    },
  },

  // De perfil, segurando na cadeira: a perna reta vai para trás.
  coice: {
    chao: 181,
    chaves: [
      chave(0, 'Segure na cadeira', 900, 900),
      chave(1, 'Perna reta para trás', 1100, 300),
      chave(1, 'Aperte o glúteo', 0, 1000),
      chave(0, 'Volte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [158, 101]
      const ombro: Ponto = [170, 56]
      const angulo = misturar(90, 132, p)
      const joelho = polar(quadril, angulo, 40)
      const tornozelo = polar(joelho, angulo, 40)
      return [
        objeto([206, 84], [206, 181]),
        objeto([206, 136], [234, 136], [234, 181]),
        longe('apoio', quadril, [158, 141], [158, 179], [169, 180]),
        tronco(quadril, ombro),
        cabeca([176, 35]),
        braco('corpo', ombro, [205, 86], 1),
        elastico([158, 179], tornozelo),
        membro('dir', quadril, joelho, tornozelo, polar(tornozelo, angulo - 90, 11)),
      ]
    },
  },

  // De frente, segurando numa cadeira: a perna abre para o lado.
  abducao: {
    chao: 181,
    chaves: [
      chave(0, 'Segure na cadeira', 900, 900),
      chave(1, 'Abra a perna de lado', 1100, 300),
      chave(1, 'Tronco parado', 0, 900),
      chave(0, 'Volte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const angulo = misturar(89, 54, p)
      const joelho = polar([170, 110], angulo, 35)
      const tornozelo = polar(joelho, angulo, 35)
      return [
        objeto([104, 96], [104, 181]),
        objeto([76, 136], [104, 136]),
        objeto([76, 136], [76, 181]),
        membro('esq', [150, 110], [148, 145], [147, 179], [137, 180]),
        membro('corpo', [150, 110], [170, 110]),
        tronco([160, 110], [160, 62]),
        membro('corpo', [142, 62], [178, 62]),
        cabeca([160, 39]),
        braco('esq', [142, 62], [106, 98], -1),
        membro('dir', [178, 62], [194, 86], [172, 104]),
        elastico([147, 172], [tornozelo[0], tornozelo[1] - 7]),
        membro('dir', [170, 110], joelho, tornozelo, [tornozelo[0] + 10, tornozelo[1] + 1]),
      ]
    },
  },

  // De perfil, mãos na parede: flexão em pé, mais fácil que na mesa.
  'flexao-parede': {
    chao: 180,
    chaves: [
      chave(0, 'Mãos na parede', 900, 900),
      chave(1, 'Peito perto da parede', 1400, 400),
      chave(0, 'Empurre e volte', 1100, 400),
    ],
    desenhar: (p) => {
      const tornozelo: Ponto = [148, 177]
      const ombro = misturarPonto([186, 60], [210, 68], p)
      const quadril = misturarPonto(tornozelo, ombro, 0.62)
      const d = Math.hypot(ombro[0] - quadril[0], ombro[1] - quadril[1])
      return [
        objeto([238, 6], [238, 181]),
        membro('apoio', quadril, misturarPonto(quadril, tornozelo, 0.52), tornozelo, [157, 180]),
        tronco(quadril, ombro),
        cabeca(somar(ombro, (22 * (ombro[0] - quadril[0])) / d, (22 * (ombro[1] - quadril[1])) / d)),
        braco('dir', ombro, [235, 68], 1),
      ]
    },
  },

  // De perfil, mão apoiada na cadeira: só o antebraço estica para trás.
  'triceps-coice': {
    chao: 181,
    chaves: [
      chave(0, 'Apoie a mão na cadeira', 900, 900),
      chave(1, 'Estique o braço atrás', 1100, 300),
      chave(1, 'Braço colado no tronco', 0, 900),
      chave(0, 'Volte devagar', 1300, 300),
    ],
    desenhar: (p) => {
      const quadril: Ponto = [138, 104]
      const ombro = polar(quadril, -35, 48)
      const cotovelo = polar(ombro, 162, 27)
      const mao = polar(cotovelo, misturar(86, 170, p), 24)
      return [
        objeto([190, 130], [236, 130]),
        objeto([198, 130], [198, 181]),
        objeto([232, 80], [232, 181]),
        longe('apoio', quadril, [148, 142], [146, 179], [157, 180]),
        longe('apoio', ombro, [194, 102], [206, 128]),
        tronco(quadril, ombro),
        cabeca(polar(ombro, -25, 21)),
        membro('apoio', quadril, [136, 143], [124, 179], [135, 180]),
        elastico([134, 182], mao),
        membro('dir', ombro, cotovelo, mao),
      ]
    },
  },

  // Academia, corrida e bicicleta.
  ...MOVIMENTOS_ACADEMIA,
} satisfies Record<string, Movimento>

export type NomeMovimento = keyof typeof MOVIMENTOS

const suave = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

export const duracaoDe = (m: Movimento) =>
  m.ciclo ? m.chaves.length * 2800 : m.chaves.reduce((total, c) => total + c.mover + c.segurar, 0)

/** Fim (em ms) do trecho em que a legenda do instante `tempo` fica na tela. */
export function fimDoTrecho(m: Movimento, tempo: number) {
  if (m.ciclo) return (Math.floor(tempo / 2800) + 1) * 2800
  let fim = Math.floor(tempo / duracaoDe(m)) * duracaoDe(m)
  for (const c of m.chaves) {
    fim += c.mover + c.segurar
    if (fim > tempo) break
  }
  return fim
}

/** A posição mais marcante do movimento (a mais longe da de partida), para a miniatura das listas. */
export function poseDe(m: Movimento) {
  if (m.ciclo) return 0.25
  const partida = m.chaves[0].p
  return m.chaves.reduce((pose, c) => (Math.abs(c.p - partida) > Math.abs(pose - partida) ? c.p : pose), partida)
}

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
