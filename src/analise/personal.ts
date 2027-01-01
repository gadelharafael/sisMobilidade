// Personal: olha os pontos do corpo durante o treino, conta, corrige, elogia e compara os lados.
// Só diz que está certo quando conseguiu medir. Não enxerga a curvatura da coluna.
// Frases de tela: até ~28 letras, para caber em uma linha.
import {
  anguloArticular,
  anguloDaVertical,
  comprimentoTronco,
  desnivel,
  distancia,
  inclinacaoLateral,
  larguraRelativaOmbros,
  meio,
  visiveis,
  type Corpo,
  type Ponto,
} from '../pose/geometria.ts'
import type { IdExercicio } from '../dados/treinos.ts'

export type Vista = 'frente' | 'lado' | 'qualquer'
export type Lados = { E: number; D: number }
export type Medida = {
  /** Correção a fazer agora, ou null se está certo. */
  erro: string | null
  /** 0 = posição inicial, 1 = posição final do movimento. */
  fase?: number
  /** Quanto cada lado fez (maior = mais), para comparar. */
  lados?: Lados
  /** Lado que está trabalhando agora, nos movimentos alternados. */
  ativo?: keyof Lados
}
/** O que o avaliador lembra da posição inicial; cada um usa o que precisar. */
export type Memoria = { referencia: number; tronco?: number; altura?: number; x?: number }

export type Avaliador = {
  vista: Vista
  tipo: 'repeticao' | 'alternado' | 'sustentar'
  /** Fase a partir da qual a repetição conta. */
  alvo?: number
  /** O que dizer quando a repetição sai curta. */
  incompleta?: string
  /** Contar em voz alta. */
  contar?: boolean
  /** Nos movimentos rápidos, a voz só diz de 5 em 5 ou de 10 em 10. */
  contarDe?: number
  /** Como se posicionar, quando não é só "de frente" ou "de lado". */
  posicao?: string
  /** Só mostra o aviso na tela quando não vê o corpo (a pessoa pode estar andando longe). */
  mudoSemCorpo?: boolean
  /** Tempo com o erro antes de falar, em ms. */
  paciencia?: number
  /** Yoga: menos falas, para não quebrar a concentração. */
  calma?: boolean
  /** O que dizer quando o corpo não aparece (no lugar de "Fique de lado, inteiro"). */
  semCorpo?: string
  /** null quando os pontos necessários não aparecem. */
  medir: (c: Corpo, m: Memoria) => Medida | null
}

export const limitar = (v: number) => Math.max(0, Math.min(1, v))
export const ve = (...pontos: Ponto[]) => visiveis(pontos, 0.5)
export const deFrente = (c: Corpo) => larguraRelativaOmbros(c) > 0.5
export const troncoDe = (c: Corpo) => comprimentoTronco(c) || 1

/** De perfil um lado fica encoberto: usa o mais visível. */
export function lado(c: Corpo) {
  const soma = (l: 'E' | 'D') =>
    [c[`ombro${l}`], c[`cotovelo${l}`], c[`punho${l}`], c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]].reduce((t, p) => t + p.v, 0)
  const l = soma('E') >= soma('D') ? 'E' : 'D'
  return {
    ombro: c[`ombro${l}`],
    cotovelo: c[`cotovelo${l}`],
    punho: c[`punho${l}`],
    quadril: c[`quadril${l}`],
    joelho: c[`joelho${l}`],
    tornozelo: c[`tornozelo${l}`],
  }
}

/** Positivo quando o ponto está abaixo da linha a–b. */
function abaixoDaLinha(a: Ponto, b: Ponto, p: Ponto) {
  const t = (p.x - a.x) / (b.x - a.x || 1)
  return p.y - (a.y + (b.y - a.y) * t)
}

/** Ângulo do segmento com a horizontal, de 0 a 90. */
const comHorizontal = (a: Ponto, b: Ponto) => (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI

const marchar = (alvo: number, contarDe = 10): Avaliador => ({
  vista: 'qualquer',
  tipo: 'alternado',
  alvo,
  contar: true,
  contarDe,
  incompleta: 'Suba mais o joelho',
  medir: (c) => {
    if (!ve(c.quadrilE, c.quadrilD, c.joelhoE, c.joelhoD, c.ombroE, c.ombroD)) return null
    const t = troncoDe(c)
    const sobe = (q: Ponto, j: Ponto) => limitar(1 - (j.y - q.y) / (t * 0.75))
    const E = sobe(c.quadrilE, c.joelhoE)
    const D = sobe(c.quadrilD, c.joelhoD)
    return { erro: null, fase: Math.max(E, D), ativo: E > D ? 'E' : 'D', lados: { E, D } }
  },
})

const agachamento: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Desça um pouco mais',
  contar: true,
  medir: (c, m) => {
    if (deFrente(c)) {
      if (!ve(c.quadrilE, c.quadrilD, c.joelhoE, c.joelhoD, c.tornozeloE, c.tornozeloD)) return null
      const quadril = meio(c.quadrilE, c.quadrilD)
      const pes = meio(c.tornozeloE, c.tornozeloD)
      const altura = pes.y - quadril.y
      m.referencia = Math.max(m.referencia, altura)
      const fase = limitar((m.referencia - altura) / (m.referencia * 0.3))
      const joelhos = Math.abs(c.joelhoE.x - c.joelhoD.x)
      const tornozelos = Math.abs(c.tornozeloE.x - c.tornozeloD.x)
      const larguraQuadril = Math.abs(c.quadrilE.x - c.quadrilD.x) || 1
      let erro: string | null = null
      if (fase > 0.35 && joelhos < tornozelos * 0.8) erro = 'Joelhos para fora'
      else if (fase > 0.35 && Math.abs(quadril.x - pes.x) > larguraQuadril * 0.5) erro = 'Peso nos dois pés'
      else if (Math.abs(inclinacaoLateral(c)) > 9) erro = 'Tronco reto'
      else if (Math.abs(desnivel(c.quadrilE, c.quadrilD)) > 9) erro = 'Quadril nivelado'
      const t = troncoDe(c)
      const dobra = (q: Ponto, j: Ponto) => limitar(1 - (j.y - q.y) / (t * 0.8))
      return {
        erro,
        fase,
        lados: fase > 0.6 ? { E: dobra(c.quadrilE, c.joelhoE), D: dobra(c.quadrilD, c.joelhoD) } : undefined,
      }
    }
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho, p.tornozelo)) return null
    const joelho = anguloArticular(p.quadril, p.joelho, p.tornozelo)
    const inclinado = Math.abs(anguloDaVertical(p.quadril, p.ombro))
    return { erro: inclinado > 50 ? 'Levante o peito' : null, fase: limitar((170 - joelho) / 80) }
  },
}

const afundo: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Desça um pouco mais',
  contar: true,
  medir: (c) => {
    if (!ve(c.quadrilE, c.joelhoE, c.tornozeloE) && !ve(c.quadrilD, c.joelhoD, c.tornozeloD)) return null
    const joelho = Math.min(
      anguloArticular(c.quadrilE, c.joelhoE, c.tornozeloE),
      anguloArticular(c.quadrilD, c.joelhoD, c.tornozeloD),
    )
    const inclinado = Math.abs(anguloDaVertical(meio(c.quadrilE, c.quadrilD), meio(c.ombroE, c.ombroD)))
    return { erro: inclinado > 25 ? 'Tronco reto' : null, fase: limitar((170 - joelho) / 75) }
  },
}

const ponte: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Suba mais o quadril',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    return { erro: null, fase: limitar((anguloArticular(p.ombro, p.quadril, p.joelho) - 135) / 35) }
  },
}

const bomDia: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Quadril mais para trás',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho, p.tornozelo)) return null
    const fase = limitar((Math.abs(anguloDaVertical(p.quadril, p.ombro)) - 10) / 45)
    const joelho = anguloArticular(p.quadril, p.joelho, p.tornozelo)
    return { erro: fase > 0.4 && joelho < 135 ? 'Dobre menos os joelhos' : null, fase }
  },
}

const flexao: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Desça mais o peito',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril, p.tornozelo)) return null
    let erro: string | null = null
    if (anguloArticular(p.ombro, p.quadril, p.tornozelo) < 162) {
      erro = abaixoDaLinha(p.ombro, p.tornozelo, p.quadril) > 0 ? 'Não deixe o quadril cair' : 'Abaixe o quadril'
    }
    return { erro, fase: limitar((160 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 70) }
  },
}

const remada: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Puxe mais o cotovelo',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const inclinado = Math.abs(anguloDaVertical(p.quadril, p.ombro))
    return {
      erro: inclinado > 22 ? 'Tronco reto' : null,
      fase: limitar((160 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 70),
    }
  },
}

const abertura: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.65,
  incompleta: 'Abra um pouco mais',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const largura = Math.abs(c.ombroE.x - c.ombroD.x) || 1
    const fase = limitar((Math.abs(c.punhoE.x - c.punhoD.x) / largura - 1) / 1.6)
    const t = troncoDe(c)
    const centro = meio(c.ombroE, c.ombroD).x
    const E = Math.abs(c.punhoE.x - centro)
    const D = Math.abs(c.punhoD.x - centro)
    let erro: string | null = null
    if (Math.max(c.punhoE.y - c.ombroE.y, c.punhoD.y - c.ombroD.y) > t * 0.45) erro = 'Braços na altura do ombro'
    else if (fase > 0.4 && Math.min(E, D) / Math.max(E, D) < 0.75) erro = 'Abra os dois lados igual'
    return { erro, fase, lados: fase > 0.6 ? { E, D } : undefined }
  },
}

const puxada: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.65,
  incompleta: 'Puxe até o peito',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.cotoveloE, c.cotoveloD, c.punhoE, c.punhoD)) return null
    // Braços caídos não são o exercício: as mãos precisam estar acima dos cotovelos.
    if (c.punhoE.y > c.cotoveloE.y || c.punhoD.y > c.cotoveloD.y) return { erro: 'Mãos no alto, no elástico' }
    const t = troncoDe(c)
    const alturaE = (c.ombroE.y - c.punhoE.y) / t
    const alturaD = (c.ombroD.y - c.punhoD.y) / t
    const fase = limitar((0.75 - (alturaE + alturaD) / 2) / 0.6)
    return {
      erro: Math.abs(c.punhoE.y - c.punhoD.y) > t * 0.22 ? 'Puxe os dois juntos' : null,
      fase,
      lados: fase > 0.6 ? { E: limitar(1 - alturaE), D: limitar(1 - alturaD) } : undefined,
    }
  },
}

const empurrar: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Estique os braços',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    // Para que lado a pessoa olha, para saber se o tronco está caindo para trás.
    const sentido = Math.sign(c.nariz.x - p.ombro.x) || 1
    const paraTras = -anguloDaVertical(p.quadril, p.ombro) * sentido
    return {
      erro: paraTras > 10 ? 'Sem arquear a lombar' : null,
      fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 80) / 75),
    }
  },
}

const rosca: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.7,
  incompleta: 'Suba até o fim',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const afastado = Math.abs(p.cotovelo.x - p.ombro.x) > troncoDe(c) * (deFrente(c) ? 0.45 : 0.3)
    return {
      erro: afastado ? 'Cotovelos junto ao corpo' : null,
      fase: limitar((155 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 100),
    }
  },
}

/** Prancha: ombro, quadril e joelho em linha. */
const prancha: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    if (anguloArticular(p.ombro, p.quadril, p.joelho) >= 160) return { erro: null }
    return { erro: abaixoDaLinha(p.ombro, p.joelho, p.quadril) > 0 ? 'Suba o quadril' : 'Abaixe o quadril' }
  },
}

const perdigueiro: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  paciencia: 2500,
  medir: (c) => {
    if (!ve(c.ombroE, c.quadrilE) && !ve(c.ombroD, c.quadrilD)) return null
    const t = troncoDe(c)
    const esticado = (a: Ponto, b: Ponto, minimo: number) => ve(a, b) && distancia(a, b) > t * minimo && comHorizontal(a, b) < 22
    const braco = esticado(c.ombroE, c.punhoE, 0.7) || esticado(c.ombroD, c.punhoD, 0.7)
    const perna = esticado(c.quadrilE, c.tornozeloE, 1.1) || esticado(c.quadrilD, c.tornozeloD, 1.1)
    return { erro: !braco ? 'Estique o braço' : !perna ? 'Estique a perna' : null }
  },
}

const circulos: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const E = (c.punhoE.y - c.ombroE.y) / t
    const D = (c.punhoD.y - c.ombroD.y) / t
    return {
      erro: Math.max(E, D) > 0.45 ? 'Braços na altura do ombro' : null,
      lados: { E: limitar(1 - Math.abs(E)), D: limitar(1 - Math.abs(D)) },
    }
  },
}

const flexor: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  medir: (c) => {
    if (!ve(c.ombroE, c.ombroD, c.quadrilE, c.quadrilD)) return null
    const inclinado = Math.abs(anguloDaVertical(meio(c.quadrilE, c.quadrilD), meio(c.ombroE, c.ombroD)))
    return { erro: inclinado > 15 ? 'Tronco reto' : null }
  },
}

const inclinacao: Avaliador = {
  vista: 'frente',
  tipo: 'alternado',
  alvo: 0.5,
  incompleta: 'Incline um pouco mais',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.quadrilE, c.quadrilD)) return null
    const graus = inclinacaoLateral(c)
    const E = limitar(graus / 24)
    const D = limitar(-graus / 24)
    let erro: string | null = null
    if (ve(c.tornozeloE, c.tornozeloD)) {
      const desloca = Math.abs(meio(c.quadrilE, c.quadrilD).x - meio(c.tornozeloE, c.tornozeloD).x)
      if (desloca > (Math.abs(c.quadrilE.x - c.quadrilD.x) || 1) * 0.7) erro = 'Quadril parado'
    }
    return { erro, fase: Math.max(E, D), ativo: E > D ? 'E' : 'D', lados: { E, D } }
  },
}

const polichinelo: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.8,
  incompleta: 'Braços mais altos',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const E = (c.ombroE.y - c.punhoE.y) / t
    const D = (c.ombroD.y - c.punhoD.y) / t
    const fase = limitar(((E + D) / 2 + 0.7) / 1.4)
    return {
      erro: Math.abs(E - D) > 0.45 ? 'Suba os dois braços' : null,
      fase,
      lados: fase > 0.7 ? { E: limitar((E + 0.7) / 1.4), D: limitar((D + 0.7) / 1.4) } : undefined,
    }
  },
}

const soco: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Estique o braço',
  contar: true,
  contarDe: 10,
  medir: (c) => {
    if (!ve(c.ombroE, c.cotoveloE, c.punhoE) && !ve(c.ombroD, c.cotoveloD, c.punhoD)) return null
    const E = limitar((anguloArticular(c.ombroE, c.cotoveloE, c.punhoE) - 100) / 60)
    const D = limitar((anguloArticular(c.ombroD, c.cotoveloD, c.punhoD) - 100) / 60)
    const baixas = c.punhoE.y > c.ombroE.y + troncoDe(c) * 0.5 && c.punhoD.y > c.ombroD.y + troncoDe(c) * 0.5
    return { erro: baixas ? 'Mãos perto do queixo' : null, fase: Math.max(E, D), ativo: E > D ? 'E' : 'D', lados: { E, D } }
  },
}

const passoLateral: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  medir: (c, m) => {
    if (!deFrente(c) || !ve(c.quadrilE, c.quadrilD, c.joelhoE, c.joelhoD, c.tornozeloE, c.tornozeloD)) return null
    const altura = meio(c.tornozeloE, c.tornozeloD).y - meio(c.quadrilE, c.quadrilD).y
    m.referencia = Math.max(m.referencia, altura)
    const joelhos = Math.abs(c.joelhoE.x - c.joelhoD.x)
    const tornozelos = Math.abs(c.tornozeloE.x - c.tornozeloD.x)
    let erro: string | null = null
    if (joelhos < tornozelos * 0.85) erro = 'Joelhos para fora'
    else if (altura > m.referencia * 0.94) erro = 'Fique mais baixo'
    return { erro }
  },
}

/* ---------------- força: peito, ombros e braços ---------------- */

/** Mãos à frente do peito: conta quando os braços se fecham. */
const crucifixo: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.65,
  incompleta: 'Feche mais os braços',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const largura = Math.abs(c.ombroE.x - c.ombroD.x) || 1
    const t = troncoDe(c)
    const fase = limitar((2.4 - Math.abs(c.punhoE.x - c.punhoD.x) / largura) / 1.8)
    const centro = meio(c.ombroE, c.ombroD).x
    const E = Math.abs(c.punhoE.x - centro)
    const D = Math.abs(c.punhoD.x - centro)
    let erro: string | null = null
    if (Math.max(c.punhoE.y - c.ombroE.y, c.punhoD.y - c.ombroD.y) > t * 0.55) erro = 'Mãos na altura do peito'
    else if (fase < 0.4 && Math.min(E, D) / Math.max(E, D) < 0.72) erro = 'Abra os dois lados igual'
    return { erro, fase, lados: fase < 0.3 ? { E, D } : undefined }
  },
}

const desenvolvimento: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Estique até o alto',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const E = (c.ombroE.y - c.punhoE.y) / t
    const D = (c.ombroD.y - c.punhoD.y) / t
    const fase = limitar((E + D) / 2 / 0.85)
    let erro: string | null = null
    if (Math.abs(inclinacaoLateral(c)) > 8) erro = 'Tronco reto'
    else if (Math.abs(E - D) > 0.28) erro = 'Suba os dois juntos'
    return { erro, fase, lados: fase > 0.6 ? { E: limitar(E), D: limitar(D) } : undefined }
  },
}

const elevacaoLateral: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.8,
  incompleta: 'Suba até o ombro',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.quadrilE, c.quadrilD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    // 0 = mãos no quadril, 1 = mãos na altura dos ombros.
    const E = (c.quadrilE.y - c.punhoE.y) / t
    const D = (c.quadrilD.y - c.punhoD.y) / t
    const fase = limitar((E + D) / 2)
    let erro: string | null = null
    if (Math.max(E, D) > 1.25) erro = 'Não passe do ombro'
    else if (Math.abs(inclinacaoLateral(c)) > 8) erro = 'Tronco reto'
    else if (Math.abs(E - D) > 0.22) erro = 'Suba os dois juntos'
    return { erro, fase, lados: fase > 0.7 ? { E: limitar(E), D: limitar(D) } : undefined }
  },
}

/** Tríceps puxando de cima: o braço fica colado no corpo e só o cotovelo estica. */
const tricepsPorta: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Estique os braços',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    let erro: string | null = null
    if (Math.abs(p.cotovelo.x - p.ombro.x) > troncoDe(c) * 0.35) erro = 'Cotovelos junto ao corpo'
    else if (Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 25) erro = 'Tronco reto'
    return { erro, fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 85) / 75) }
  },
}

/** Tríceps acima da cabeça: cotovelos apontando para cima e lombar parada. */
const tricepsFrances: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.7,
  incompleta: 'Estique os braços',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const sentido = Math.sign(c.nariz.x - p.ombro.x) || 1
    let erro: string | null = null
    if (p.cotovelo.y > p.ombro.y) erro = 'Cotovelos para o alto'
    else if (-anguloDaVertical(p.quadril, p.ombro) * sentido > 10) erro = 'Sem arquear a lombar'
    return { erro, fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 80) / 80) }
  },
}

/* ---------------- posturas de yoga (todas de sustentação) ---------------- */

const dobraDoJoelho = (c: Corpo, l: 'E' | 'D') => anguloArticular(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`])
const pernas = (c: Corpo) => [c.quadrilE, c.quadrilD, c.joelhoE, c.joelhoD, c.tornozeloE, c.tornozeloD]
/** Distância entre os pés em relação ao tronco. */
const abertura2D = (c: Corpo) => Math.abs(c.tornozeloE.x - c.tornozeloD.x) / troncoDe(c)

const montanha: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  calma: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.quadrilE, c.quadrilD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const E = (c.ombroE.y - c.punhoE.y) / t
    const D = (c.ombroD.y - c.punhoD.y) / t
    const noAlto = E > 0 || D > 0
    let erro: string | null = null
    if (Math.abs(inclinacaoLateral(c)) > 6) erro = 'Tronco reto'
    else if (Math.abs(desnivel(c.ombroE, c.ombroD)) > 7) erro = 'Ombros na mesma altura'
    else if (noAlto && Math.abs(E - D) > 0.35) erro = 'Suba os dois braços'
    return { erro, lados: E > 0.3 || D > 0.3 ? { E: limitar(E), D: limitar(D) } : undefined }
  },
}

const guerreiro2: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  calma: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD, ...pernas(c))) return null
    const t = troncoDe(c)
    const bracos = Math.max(Math.abs(c.punhoE.y - c.ombroE.y), Math.abs(c.punhoD.y - c.ombroD.y)) / t
    let erro: string | null = null
    if (abertura2D(c) < 1.3) erro = 'Afaste mais os pés'
    else if (Math.min(dobraDoJoelho(c, 'E'), dobraDoJoelho(c, 'D')) > 148) erro = 'Dobre mais o joelho'
    else if (bracos > 0.35) erro = 'Braços na linha do ombro'
    else if (Math.abs(inclinacaoLateral(c)) > 10) erro = 'Tronco reto'
    return { erro }
  },
}

const triangulo: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  calma: true,
  medir: (c) => {
    // Com o tronco inclinado os ombros deixam de ficar lado a lado: usa a distância entre eles.
    if (!ve(c.ombroE, c.ombroD, ...pernas(c)) || distancia(c.ombroE, c.ombroD) < troncoDe(c) * 0.45) return null
    let erro: string | null = null
    if (abertura2D(c) < 1.2) erro = 'Afaste mais os pés'
    else if (Math.min(dobraDoJoelho(c, 'E'), dobraDoJoelho(c, 'D')) < 155) erro = 'Estique as pernas'
    else if (Math.abs(inclinacaoLateral(c)) < 25) erro = 'Incline mais o tronco'
    return { erro }
  },
}

const arvore: Avaliador = {
  vista: 'frente',
  tipo: 'sustentar',
  calma: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, ...pernas(c))) return null
    let erro: string | null = null
    if (Math.abs(c.tornozeloE.y - c.tornozeloD.y) < troncoDe(c) * 0.25) erro = 'Suba um pé'
    else if (Math.abs(inclinacaoLateral(c)) > 8) erro = 'Tronco reto'
    else if (Math.abs(desnivel(c.quadrilE, c.quadrilD)) > 11) erro = 'Quadril nivelado'
    return { erro }
  },
}

const guerreiro1: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  medir: (c) => {
    const p = lado(c)
    const joelhos = (['E', 'D'] as const)
      .filter((l) => ve(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]))
      .map((l) => dobraDoJoelho(c, l))
    if (!joelhos.length || !ve(p.ombro, p.quadril)) return null
    let erro: string | null = null
    if (Math.min(...joelhos) > 148) erro = 'Dobre mais o joelho'
    else if (Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 20) erro = 'Tronco reto'
    else if (ve(p.punho) && p.punho.y > p.ombro.y) erro = 'Braços ao alto'
    return { erro }
  },
}

const cachorro: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.tornozelo, p.punho)) return null
    // V invertido: o quadril é o ponto mais alto e o corpo dobra nele.
    const alto = p.quadril.y < p.ombro.y && p.quadril.y < p.tornozelo.y
    return { erro: !alto || anguloArticular(p.ombro, p.quadril, p.tornozelo) > 125 ? 'Suba mais o quadril' : null }
  },
}

const ponteParada: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    return { erro: anguloArticular(p.ombro, p.quadril, p.joelho) < 150 ? 'Suba mais o quadril' : null }
  },
}

/* ---------------- chão, alongamento e respiração ---------------- */

const CHAO = 'Deite de lado para o celular'
const SEM_DEITADO = 'Mostre o corpo inteiro'
type Parte = 'ombro' | 'quadril' | 'joelho' | 'tornozelo'
/** Lados em que todas as partes pedidas aparecem. */
const visivelEm = (c: Corpo, partes: Parte[]) => (['E', 'D'] as const).filter((l) => ve(...partes.map((p) => c[`${p}${l}`])))
/** Quanto o ponto de cima está acima do de baixo, em troncos. */
const acima = (c: Corpo, alto: Ponto, baixo: Ponto) => (baixo.y - alto.y) / troncoDe(c)

/** Calcanhar saindo do chão: o tornozelo sobe em relação ao ponto mais baixo já visto. */
const panturrilha: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Suba mais na ponta',
  contar: true,
  semCorpo: 'Mostre as pernas inteiras',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.quadril, p.joelho, p.tornozelo)) return null
    m.referencia = Math.max(m.referencia, p.tornozelo.y)
    return { erro: null, fase: limitar((m.referencia - p.tornozelo.y) / (troncoDe(c) * 0.09)) }
  },
}

/** Joelho à frente sem tirar o calcanhar do chão. */
const tornozelo: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  paciencia: 2000,
  medir: (c) => {
    // Só a perna apoiada no pé: a canela de quem está ajoelhado fica deitada.
    const pernas = visivelEm(c, ['joelho', 'tornozelo']).filter((l) => acima(c, c[`joelho${l}`], c[`tornozelo${l}`]) > 0.3)
    if (!pernas.length) return null
    const inclina = (l: 'E' | 'D') => Math.abs(anguloDaVertical(c[`tornozelo${l}`], c[`joelho${l}`]))
    const l = pernas.reduce((a, b) => (inclina(b) > inclina(a) ? b : a))
    const calcanhar = c[`calcanhar${l}`]
    const ponta = c[`pe${l}`]
    let erro: string | null = null
    if (ve(calcanhar, ponta) && ponta.y - calcanhar.y > troncoDe(c) * 0.08) erro = 'Calcanhar no chão'
    else if (inclina(l) < 18) erro = 'Joelho mais à frente'
    return { erro }
  },
}

/** Quatro apoios: conta cada vez que a cabeça desce (costas arredondadas) e volta. */
const gatoCamelo: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Baixe mais a cabeça',
  contar: true,
  paciencia: 2000,
  posicao: 'Quatro apoios, de lado',
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const p = lado(c)
    if (!ve(c.nariz, p.ombro, p.quadril, p.punho)) return null
    const t = troncoDe(c)
    return {
      erro: Math.abs(p.punho.x - p.ombro.x) > t * 0.45 ? 'Mãos sob os ombros' : null,
      fase: limitar((c.nariz.y - p.ombro.y) / (t * 0.35)),
    }
  },
}

/** Deitado: cada perna que estica conta; ombros e costas não saem do chão. */
const deadBug: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Estique mais a perna',
  contar: true,
  paciencia: 2000,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const estica = (l: 'E' | 'D') =>
      pernas.includes(l) ? limitar((anguloArticular(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]) - 105) / 55) : 0
    const [E, D] = [estica('E'), estica('D')]
    return {
      erro: comHorizontal(p.quadril, p.ombro) > 20 ? 'Lombar e ombros no chão' : null,
      fase: Math.max(E, D),
      ativo: E > D ? 'E' : 'D',
      lados: { E, D },
    }
  },
}

/** Abdominal curto: só os ombros saem do chão, para poupar a lombar. */
const curlUp: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Tire os ombros do chão',
  contar: true,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril)) return null
    const subiu = comHorizontal(p.quadril, p.ombro)
    return { erro: subiu > 35 ? 'Suba só um pouco' : null, fase: limitar((subiu - 4) / 14) }
  },
}

const crianca: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: 'De joelhos, de lado',
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.tornozelo)) return null
    return { erro: distancia(p.quadril, p.tornozelo) > troncoDe(c) * 0.75 ? 'Quadril nos calcanhares' : null }
  },
}

/** Deitado, uma perna para o alto. */
const posterior: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const alta = Math.max(...pernas.map((l) => acima(c, c[`tornozelo${l}`], c[`quadril${l}`])))
    let erro: string | null = null
    if (comHorizontal(p.quadril, p.ombro) > 25) erro = 'Deite as costas no chão'
    else if (alta < 0.7) erro = 'Suba mais a perna'
    return { erro }
  },
}

/** Deitado, o tornozelo no outro joelho e a coxa puxada para o peito. */
const figura4: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const alto = Math.max(...pernas.map((l) => acima(c, c[`joelho${l}`], c[`quadril${l}`])))
    let erro: string | null = null
    if (comHorizontal(p.quadril, p.ombro) > 30) erro = 'Deite as costas no chão'
    else if (alto < 0.45) erro = 'Puxe a coxa para o peito'
    return { erro }
  },
}

/** A câmera confere os ombros: subindo em direção às orelhas, a respiração está no peito. */
const respiracao: Avaliador = {
  vista: 'qualquer',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2000,
  posicao: 'Apareça da cabeça ao quadril',
  medir: (c, m) => {
    const l = c.orelhaE.v >= c.orelhaD.v ? 'E' : 'D'
    if (!ve(c[`orelha${l}`], c[`ombro${l}`], lado(c).quadril)) return null
    const folga = distancia(c[`orelha${l}`], c[`ombro${l}`]) / troncoDe(c)
    m.referencia = Math.max(m.referencia, folga)
    return { erro: folga < m.referencia * 0.75 ? 'Solte os ombros' : null }
  },
}

/** De bruços, apoiado nos antebraços: o peito sobe sem forçar a lombar. */
const esfinge: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.cotovelo)) return null
    let erro: string | null = null
    if (comHorizontal(p.quadril, p.ombro) > 50) erro = 'Desça, sem forçar a lombar'
    else if (acima(c, p.ombro, p.quadril) < 0.2) erro = 'Suba um pouco o peito'
    else if (Math.abs(p.cotovelo.x - p.ombro.x) > troncoDe(c) * 0.4) erro = 'Cotovelos sob os ombros'
    return { erro }
  },
}

const torcao: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const dobrado = Math.min(...pernas.map((l) => anguloArticular(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`])))
    let erro: string | null = null
    if (comHorizontal(p.quadril, p.ombro) > 30) erro = 'Ombros no chão'
    else if (dobrado > 140) erro = 'Dobre os joelhos'
    return { erro }
  },
}

const pernasParede: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho', 'tornozelo'])
    if (!pernas.length) return null
    const altura = (l: 'E' | 'D') => acima(c, c[`tornozelo${l}`], c[`quadril${l}`])
    const l = pernas.reduce((a, b) => (altura(b) > altura(a) ? b : a))
    let erro: string | null = null
    if (altura(l) < 0.8) erro = 'Suba as pernas na parede'
    else if (anguloArticular(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]) < 140) erro = 'Estique as pernas sem força'
    return { erro }
  },
}

const savasana: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 3000,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.tornozelo)) return null
    const deitado = comHorizontal(p.quadril, p.ombro) <= 20 && comHorizontal(p.quadril, p.tornozelo) <= 30
    return { erro: deitado ? null : 'Deite e solte o corpo' }
  },
}

/* ---------------- mais opções, para o treino não se repetir ---------------- */

type Perna = 'E' | 'D'
/** Os dois lados de um movimento alternado: quanto cada um fez agora. */
const alternando = (E: number, D: number, erro: string | null = null): Medida => ({
  erro,
  fase: Math.max(E, D),
  ativo: E > D ? 'E' : 'D',
  lados: { E, D },
})
/** Para onde a pessoa olha na imagem: 1 para a direita, -1 para a esquerda. */
const sentidoDe = (c: Corpo, ombro: Ponto) => Math.sign(c.nariz.x - ombro.x) || 1

/** Calcanhar indo ao glúteo. Só vale com o joelho apontando para o chão: à frente é marcha. */
const calcanharGluteo: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Leve mais o calcanhar',
  contar: true,
  contarDe: 10,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho', 'tornozelo'])
    if (!pernas.length) return null
    const dobra = (l: Perna) => {
      const [quadril, joelho, tornozelo] = [c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]]
      if (!pernas.includes(l) || Math.abs(anguloDaVertical(joelho, quadril)) > 30) return 0
      return limitar((160 - anguloArticular(quadril, joelho, tornozelo)) / 80)
    }
    return alternando(dobra('E'), dobra('D'))
  },
}

const chuteFrente: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Estique mais a perna',
  contar: true,
  contarDe: 10,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'tornozelo'])
    if (!pernas.length) return null
    const vai = (l: Perna) =>
      pernas.includes(l) ? limitar((Math.abs(c[`tornozelo${l}`].x - c[`quadril${l}`].x) / troncoDe(c) - 0.3) / 0.6) : 0
    return alternando(vai('E'), vai('D'))
  },
}

/** De frente, a perna abre para o lado: chute, balanço na cadeira e abdução. */
const abrirPerna = (troca: Partial<Avaliador>): Avaliador => ({
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Abra mais a perna',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.quadrilE, c.quadrilD, c.tornozeloE, c.tornozeloD)) return null
    const abre = (l: Perna) => limitar((Math.abs(c[`tornozelo${l}`].x - c[`quadril${l}`].x) / troncoDe(c) - 0.2) / 0.5)
    const [E, D] = [abre('E'), abre('D')]
    const erro = Math.abs(inclinacaoLateral(c)) > 14 ? 'Tronco reto' : null
    return troca.tipo === 'alternado' ? alternando(E, D, erro) : { erro, fase: Math.max(E, D) }
  },
  ...troca,
})

const socoAlto: Avaliador = {
  vista: 'frente',
  tipo: 'alternado',
  alvo: 0.7,
  incompleta: 'Estique até o alto',
  contar: true,
  contarDe: 10,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const sobe = (l: Perna) => limitar((c[`ombro${l}`].y - c[`punho${l}`].y) / (troncoDe(c) * 0.8))
    return alternando(sobe('E'), sobe('D'), Math.abs(inclinacaoLateral(c)) > 10 ? 'Tronco reto' : null)
  },
}

/** Ponte com um pé saindo do chão de cada vez, sem o quadril cair. */
const ponteMarcha: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Tire mais o pé do chão',
  contar: true,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c, m) => {
    const pernas = visivelEm(c, ['joelho', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    // O chão é o ponto mais baixo em que um pé já esteve.
    m.referencia = Math.max(m.referencia, ...pernas.map((l) => c[`tornozelo${l}`].y))
    const sobe = (l: Perna) => (pernas.includes(l) ? limitar((m.referencia - c[`tornozelo${l}`].y) / (troncoDe(c) * 0.45)) : 0)
    // A linha do quadril se mede pela perna que ficou apoiada.
    const apoio = pernas.reduce((a, b) => (sobe(b) < sobe(a) ? b : a))
    const caiu = anguloArticular(p.ombro, p.quadril, c[`joelho${apoio}`]) < 145
    return alternando(sobe('E'), sobe('D'), caiu ? 'Suba o quadril' : null)
  },
}

/** Deitado com os joelhos no alto: cada calcanhar que desce até o chão conta. */
const toqueCalcanhar: Avaliador = {
  vista: 'lado',
  tipo: 'alternado',
  alvo: 0.6,
  incompleta: 'Desça mais o calcanhar',
  contar: true,
  paciencia: 2000,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const desce = (l: Perna) => (pernas.includes(l) ? limitar((0.7 - acima(c, c[`tornozelo${l}`], c[`quadril${l}`])) / 0.7) : 0)
    return alternando(desce('E'), desce('D'), comHorizontal(p.quadril, p.ombro) > 20 ? 'Lombar e ombros no chão' : null)
  },
}

/** Elástico preso ao lado: as mãos vão à frente e o tronco fica parado. */
const antiGiro: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Estique os braços',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 12 ? 'Tronco reto' : null,
      fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 80) / 75),
    }
  },
}

const joelhosPeito: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  posicao: CHAO,
  semCorpo: SEM_DEITADO,
  medir: (c) => {
    const pernas = visivelEm(c, ['joelho'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const longe = Math.min(...pernas.map((l) => distancia(c[`joelho${l}`], p.ombro))) > troncoDe(c)
    return { erro: comHorizontal(p.quadril, p.ombro) > 30 ? 'Deite as costas no chão' : longe ? 'Traga os joelhos ao peito' : null }
  },
}

/** Em pé, puxando o pé para o glúteo: o joelho dobra quase todo. */
const alongarCoxa: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'joelho', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const dobra = Math.min(...pernas.map((l) => anguloArticular(c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`])))
    const torto = Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 20
    return { erro: torto ? 'Tronco reto' : dobra > 60 ? 'Calcanhar mais perto' : null }
  },
}

/** Antebraço no batente da porta: o cotovelo fica na altura do ombro. */
const alongarPeito: Avaliador = {
  vista: 'lado',
  tipo: 'sustentar',
  calma: true,
  paciencia: 2500,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.quadril)) return null
    const torto = Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 15
    const fora = Math.abs(p.cotovelo.y - p.ombro.y) > troncoDe(c) * 0.35
    return { erro: torto ? 'Tronco reto' : fora ? 'Cotovelo na linha do ombro' : null }
  },
}

/** Braços retos descendo à frente: o ângulo entre o braço e o tronco diminui. */
const puxadaReta: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.7,
  incompleta: 'Desça até as coxas',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: anguloArticular(p.ombro, p.cotovelo, p.punho) < 135 ? 'Braços quase esticados' : null,
      fase: limitar((110 - anguloArticular(p.quadril, p.ombro, p.punho)) / 85),
    }
  },
}

/** Cotovelos colados no corpo: as mãos se afastam. */
const rotacaoExterna: Avaliador = {
  vista: 'frente',
  tipo: 'repeticao',
  alvo: 0.65,
  incompleta: 'Abra mais os antebraços',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.cotoveloE, c.cotoveloD, c.punhoE, c.punhoD)) return null
    const largura = Math.abs(c.ombroE.x - c.ombroD.x) || 1
    const fase = limitar(Math.abs(c.punhoE.x - c.punhoD.x) / largura - 0.9)
    const solto = Math.max(Math.abs(c.cotoveloE.x - c.ombroE.x), Math.abs(c.cotoveloD.x - c.ombroD.x)) > largura * 0.4
    const centro = meio(c.ombroE, c.ombroD).x
    const lados = { E: Math.abs(c.punhoE.x - centro), D: Math.abs(c.punhoD.x - centro) }
    return { erro: solto ? 'Cotovelos junto ao corpo' : null, fase, lados: fase > 0.6 ? lados : undefined }
  },
}

const roscaAlternada: Avaliador = {
  vista: 'frente',
  tipo: 'alternado',
  alvo: 0.7,
  incompleta: 'Suba até o fim',
  contar: true,
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.cotoveloE, c.cotoveloD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const sobe = (l: Perna) => limitar((0.4 - (c[`punho${l}`].y - c[`cotovelo${l}`].y) / t) / 0.7)
    const solto = Math.max(Math.abs(c.cotoveloE.x - c.ombroE.x), Math.abs(c.cotoveloD.x - c.ombroD.x)) > t * 0.4
    return alternando(sobe('E'), sobe('D'), solto ? 'Cotovelos junto ao corpo' : null)
  },
}

const roscaAlta: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.7,
  incompleta: 'Traga até a testa',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: Math.abs(p.cotovelo.y - p.ombro.y) > troncoDe(c) * 0.35 ? 'Cotovelos na linha do ombro' : null,
      fase: limitar((160 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 100),
    }
  },
}

const elevacaoFrontal: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Suba até o ombro',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const paraTras = -anguloDaVertical(p.quadril, p.ombro) * sentidoDe(c, p.ombro)
    const alto = p.ombro.y - p.punho.y > troncoDe(c) * 0.35
    return {
      erro: paraTras > 10 ? 'Tronco reto' : alto ? 'Não passe do ombro' : null,
      fase: limitar((anguloArticular(p.quadril, p.ombro, p.punho) - 20) / 65),
    }
  },
}

/** Perna reta indo para trás: o tornozelo passa atrás do quadril. */
const coice: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.6,
  incompleta: 'Leve a perna mais atrás',
  contar: true,
  medir: (c) => {
    const pernas = visivelEm(c, ['quadril', 'tornozelo'])
    const p = lado(c)
    if (!pernas.length || !ve(p.ombro, p.quadril)) return null
    const sentido = sentidoDe(c, p.ombro)
    const atras = Math.max(...pernas.map((l) => ((c[`quadril${l}`].x - c[`tornozelo${l}`].x) * sentido) / troncoDe(c)))
    return {
      erro: Math.abs(anguloDaVertical(p.quadril, p.ombro)) > 35 ? 'Não incline tanto' : null,
      fase: limitar((atras - 0.15) / 0.55),
    }
  },
}

/** Tronco inclinado e braço colado: só o cotovelo estica. */
const tricepsCoice: Avaliador = {
  vista: 'lado',
  tipo: 'repeticao',
  alvo: 0.75,
  incompleta: 'Estique o braço todo',
  contar: true,
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: anguloArticular(p.quadril, p.ombro, p.cotovelo) > 40 ? 'Braço colado no tronco' : null,
      fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 90) / 65),
    }
  },
}

/** Todos os exercícios do treino têm a sua análise. */
export const AVALIADORES: Partial<Record<IdExercicio, Avaliador>> = {
  marcha: marchar(0.25),
  degrau: marchar(0.3, 5),
  // Andando, a pessoa sai do quadro: aí o tempo corre sem a voz insistir.
  caminhada: { ...marchar(0.15, 20), mudoSemCorpo: true, semCorpo: 'Caminhe perto do celular' },
  agachamento,
  sentarLevantar: agachamento,
  ponte,
  panturrilha,
  tornozelo,
  gatoCamelo,
  deadBug,
  curlUp,
  crianca,
  posterior,
  figura4,
  respiracao,
  esfinge,
  torcao,
  pernasParede,
  savasana,
  circulos,
  flexor,
  inclinacao,
  agachamentoElastico: agachamento,
  ponteElastico: ponte,
  afundo,
  bomDia,
  pranchaLateral: prancha,
  perdigueiro,
  flexao,
  remadaElastico: remada,
  abertura,
  puxada,
  pranchaJoelhos: prancha,
  empurrar,
  rosca,
  joelhoAlto: marchar(0.55),
  polichinelo,
  soco,
  passoElastico: passoLateral,
  montanha,
  guerreiro2,
  triangulo,
  arvore,
  guerreiro1,
  cachorro,
  ponteYoga: ponteParada,
  crucifixo,
  desenvolvimento,
  elevacaoLateral,
  tricepsPorta,
  tricepsFrances,
  flexaoFechada: flexao,
  roscaMartelo: rosca,
  calcanharGluteo,
  chuteFrente,
  chuteLado: abrirPerna({ tipo: 'alternado', contarDe: 10 }),
  socoAlto,
  pendulo: abrirPerna({ incompleta: 'Balance mais a perna', contarDe: 5 }),
  ponteMarcha,
  toqueCalcanhar,
  antiGiro,
  pranchaMesa: prancha,
  joelhosPeito,
  alongarCoxa,
  alongarPeito,
  remadaSentado: { ...remada, posicao: 'Sente de lado para a câmera', semCorpo: 'Mostre o tronco e os braços' },
  puxadaReta,
  rotacaoExterna,
  roscaAlternada,
  roscaAlta,
  elevacaoFrontal,
  coice,
  abducao: abrirPerna({}),
  flexaoParede: { ...flexao, incompleta: 'Chegue mais o peito' },
  tricepsCoice,
}

/* ---------------- acompanhamento ao longo do tempo ---------------- */

export const ELOGIOS = ['Muito bem, continue', 'Isso, está correto', 'Ótimo, continue assim', 'Perfeito, mantenha']

export type Fala = { tipo: 'contagem' | 'correcao' | 'elogio' | 'posicao'; texto: string }
/** certo | corrigir | posicao (não está vendo) | tempo (sem avaliação) */
export type Situacao = 'certo' | 'corrigir' | 'posicao' | 'tempo'

type Metade = { certo: number; total: number; picos: number[] }
type Ciclo = { noAlto: boolean; pico: number; quase: number }

export type Treinador = {
  memoria: Memoria
  situacao: Situacao
  aviso: string
  reps: number
  certas: number
  /** Movimento em andamento; nos alternados, um por lado. */
  ciclo: { unico: Ciclo; E: Ciclo; D: Ciclo }
  erroNaRep: boolean
  erro: string | null
  erroDesde: number
  certoDesde: number | null
  semCorpoDesde: number | null
  ultimaFala: number
  ultimas: Record<string, number>
  elogios: number
  ultimoElogio: number
  picos: { E: number[]; D: number[] }
  soma: { E: number; D: number; n: number }
  metades: [Metade, Metade]
  ultimoQuadro: number
  /** O que o avaliador mediu no último quadro. */
  medida: Medida | null
}

const metade = (): Metade => ({ certo: 0, total: 0, picos: [] })
const ciclo = (): Ciclo => ({ noAlto: false, pico: 0, quase: 0 })

/** Avança um movimento: devolve o pico quando completa, ou 'curto' se voltou antes. */
function passarFase(c: Ciclo, fase: number, alvo: number): number | 'curto' | null {
  if (!c.noAlto) {
    c.quase = Math.max(c.quase, fase)
    if (fase >= alvo) {
      c.noAlto = true
      c.pico = fase
    } else if (fase <= 0.12 && c.quase >= alvo * 0.55) {
      c.quase = 0
      return 'curto'
    }
    return null
  }
  c.pico = Math.max(c.pico, fase)
  if (fase > Math.min(0.25, alvo * 0.6)) return null
  c.noAlto = false
  c.quase = 0
  return c.pico
}

export const novoTreinador = (): Treinador => ({
  memoria: { referencia: 0 },
  situacao: 'posicao',
  aviso: '',
  reps: 0,
  certas: 0,
  ciclo: { unico: ciclo(), E: ciclo(), D: ciclo() },
  erroNaRep: false,
  erro: null,
  erroDesde: 0,
  certoDesde: null,
  semCorpoDesde: null,
  ultimaFala: -Infinity,
  ultimas: {},
  elogios: 0,
  ultimoElogio: -Infinity,
  picos: { E: [], D: [] },
  soma: { E: 0, D: 0, n: 0 },
  metades: [metade(), metade()],
  ultimoQuadro: 0,
  medida: null,
})

/** Analisa um quadro. Altera o treinador e devolve o que falar agora, se houver algo. */
/** `pode` diz se a voz aceita aquele tipo de fala agora; o que é recusado não conta como dito. */
export function acompanhar(
  t: Treinador,
  corpo: Corpo | null,
  agora: number,
  a: Avaliador | undefined,
  parte: 0 | 1,
  pode: (tipo: Fala['tipo']) => boolean = () => true,
): Fala | null {
  const dt = t.ultimoQuadro ? Math.min(250, agora - t.ultimoQuadro) : 0
  t.ultimoQuadro = agora
  if (!a) {
    t.situacao = 'tempo'
    t.aviso = 'Acompanhando pelo tempo'
    return null
  }

  const falar = (tipo: Fala['tipo'], texto: string): Fala | null => {
    if (!pode(tipo)) return null
    t.ultimaFala = agora
    t.ultimas[texto] = agora
    return { tipo, texto }
  }
  const podeRepetir = (texto: string, ms: number) => agora - (t.ultimas[texto] ?? -Infinity) > ms

  const medida = corpo ? a.medir(corpo, t.memoria) : null
  t.medida = medida
  if (!medida) {
    t.semCorpoDesde ??= agora
    t.certoDesde = null
    if (agora - t.semCorpoDesde < 2000) return null
    const texto =
      a.semCorpo ?? (a.vista === 'lado' ? 'Fique de lado, inteiro' : a.vista === 'frente' ? 'Fique de frente, inteiro' : 'Apareça inteiro')
    t.situacao = 'posicao'
    t.aviso = texto
    if (a.mudoSemCorpo) return null
    return podeRepetir(texto, 10000) && agora - t.ultimaFala > 3000 ? falar('posicao', texto) : null
  }
  t.semCorpoDesde = null

  const m = t.metades[parte]
  m.total += dt
  if (!medida.erro) m.certo += dt
  if (medida.lados && a.tipo !== 'alternado') {
    t.soma.E += medida.lados.E
    t.soma.D += medida.lados.D
    t.soma.n++
  }

  let fala: Fala | null = null
  if (medida.erro) {
    if (t.erro !== medida.erro) {
      t.erro = medida.erro
      t.erroDesde = agora
    }
    t.certoDesde = null
    if (agora - t.erroDesde >= (a.paciencia ?? 800)) {
      t.situacao = 'corrigir'
      t.aviso = medida.erro
      t.erroNaRep = true
      // Contagem e elogio são curtos: a correção não precisa esperar muito por eles.
      if (podeRepetir(medida.erro, 7000) && agora - t.ultimaFala > 1200) fala = falar('correcao', medida.erro)
    }
  } else {
    t.erro = null
    t.certoDesde ??= agora
    if (t.situacao !== 'corrigir' || agora - t.certoDesde > 700) {
      // Antes da primeira repetição ainda não há o que aprovar.
      const semRepeticao = a.tipo !== 'sustentar' && t.reps === 0
      t.situacao = semRepeticao ? 'posicao' : 'certo'
      t.aviso = semRepeticao ? 'Acompanhando você' : 'Correto, continue'
    }
  }

  // Nos alternados cada lado tem o seu ciclo: enquanto um desce, o outro já sobe.
  const movimentos: ('unico' | 'E' | 'D')[] = a.tipo === 'alternado' ? ['E', 'D'] : a.tipo === 'repeticao' ? ['unico'] : []
  for (const qual of movimentos) {
    const fase = qual === 'unico' ? medida.fase : medida.lados?.[qual]
    if (fase === undefined) continue
    const pico = passarFase(t.ciclo[qual], fase, a.alvo!)
    if (pico === 'curto') {
      if (a.incompleta && podeRepetir(a.incompleta, 7000) && agora - t.ultimaFala > 1500) {
        t.aviso = a.incompleta
        t.situacao = 'corrigir'
        fala = falar('correcao', a.incompleta)
      }
    } else if (pico !== null) {
      t.reps++
      const comErro = t.erroNaRep
      if (!comErro) t.certas++
      t.erroNaRep = false
      if (qual !== 'unico') t.picos[qual].push(pico)
      m.picos.push(pico)
      if (a.contar && !fala && agora - t.ultimaFala > 900 && t.reps % (a.contarDe ?? 1) === 0) {
        const elogio = !comErro && t.reps % 4 === 0 ? `. ${ELOGIOS[t.elogios++ % ELOGIOS.length]}` : ''
        fala = falar('contagem', `${t.reps}${elogio}`)
      }
    }
  }

  const certoHa = t.certoDesde === null ? 0 : agora - t.certoDesde
  const merece = a.tipo === 'sustentar' ? certoHa > 5000 : certoHa > 6000 && t.reps >= 3 && !a.contar
  if (!fala && merece && agora - t.ultimoElogio > (a.calma ? 24000 : 11000) && agora - t.ultimaFala > 3500) {
    fala = falar('elogio', ELOGIOS[t.elogios++ % ELOGIOS.length])
    if (fala) t.ultimoElogio = agora
  }
  return fala
}

const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length

export type Simetria = { percentual: number; menor: 'direito' | 'esquerdo' | null }

/**
 * Compara os dois lados do exercício. Nos de um lado por vez, a orientação é começar
 * pelo direito, então a primeira metade é o lado direito.
 */
export function compararLados(t: Treinador, a: Avaliador | undefined, porLado: boolean): Simetria | null {
  if (!a) return null
  let E: number
  let D: number
  if (porLado) {
    const [direito, esquerdo] = t.metades
    const valor = (m: Metade) => (a.tipo === 'sustentar' ? m.certo / m.total : m.picos.length ? media(m.picos) : NaN)
    D = direito.total > 2000 ? valor(direito) : NaN
    E = esquerdo.total > 2000 ? valor(esquerdo) : NaN
  } else if (a.tipo === 'alternado') {
    if (!t.picos.E.length || !t.picos.D.length) return null
    E = media(t.picos.E)
    D = media(t.picos.D)
  } else {
    if (t.soma.n < 5) return null
    E = t.soma.E / t.soma.n
    D = t.soma.D / t.soma.n
  }
  const maior = Math.max(E, D)
  if (!Number.isFinite(maior) || maior <= 0) return null
  const percentual = Math.round((Math.min(E, D) / maior) * 100)
  return { percentual, menor: percentual < 85 ? (E < D ? 'esquerdo' : 'direito') : null }
}

export const falaDaSimetria = (s: Simetria) =>
  s.menor ? `O lado ${s.menor} fez um pouco menos.` : 'Os dois lados iguais. Ótimo!'
