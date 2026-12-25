// Teste de simetria: inclinação lateral do tronco para cada lado, de frente para a câmera.
import {
  comprimentoTronco,
  desnivel,
  inclinacaoLateral,
  larguraRelativaOmbros,
  mediana,
  meio,
  visiveis,
  type Corpo,
} from '../pose/geometria.ts'

export type Fase = 'enquadrar' | 'mao' | 'baixar' | 'neutro' | 'esquerda' | 'direita' | 'fim'
export type Aviso = 'aparecer' | 'de-frente' | 'mao-errada' | 'lado-errado' | 'quadril' | null

export const REPETICOES = 2
const INICIO_REPETICAO = 6
const FIM_REPETICAO = 3
const DURACAO_MINIMA = 600

type Amostra = { inclinacao: number; quadrilX: number; ombros: number; quadris: number }

export type Teste = {
  fase: Fase
  /** Desde quando a condição da etapa está sendo cumprida. */
  marcaTempo: number | null
  aviso: Aviso
  filtro: number[]
  amostras: Amostra[]
  base: Amostra | null
  /** Inclinação ao vivo em relação à postura parada. Positivo = esquerda. */
  inclinacao: number
  repeticao: { inicio: number; pico: number } | null
  maximo: number
  picosE: number[]
  picosD: number[]
}

export const novoTeste = (): Teste => ({
  fase: 'enquadrar',
  marcaTempo: null,
  aviso: null,
  filtro: [],
  amostras: [],
  base: null,
  inclinacao: 0,
  repeticao: null,
  maximo: 0,
  picosE: [],
  picosD: [],
})

const irPara = (t: Teste, fase: Fase): Teste => ({ ...t, fase, marcaTempo: null, repeticao: null, maximo: 0, amostras: [] })

/** Só muda de etapa depois de a condição se manter pelo tempo pedido. */
function sustentar(t: Teste, condicao: boolean, agora: number, ms: number, fase: Fase): Teste {
  if (!condicao) return { ...t, marcaTempo: null }
  if (t.marcaTempo === null) return { ...t, marcaTempo: agora }
  return agora - t.marcaTempo >= ms ? irPara(t, fase) : t
}

export function avancar(t: Teste, corpo: Corpo | null, agora: number): Teste {
  if (t.fase === 'fim') return t
  if (!corpo || !visiveis([corpo.ombroE, corpo.ombroD, corpo.quadrilE, corpo.quadrilD], 0.6)) {
    return { ...t, aviso: 'aparecer', marcaTempo: null, amostras: [] }
  }
  if (larguraRelativaOmbros(corpo) < 0.45) return { ...t, aviso: 'de-frente', marcaTempo: null, amostras: [] }

  const filtro = [...t.filtro.slice(-6), inclinacaoLateral(corpo)]
  const bruta = mediana(filtro)
  const s: Teste = { ...t, filtro, inclinacao: bruta - (t.base?.inclinacao ?? 0), aviso: null }
  const tronco = comprimentoTronco(corpo)
  const quadrilX = meio(corpo.quadrilE, corpo.quadrilD).x

  switch (s.fase) {
    case 'enquadrar':
      return sustentar(s, true, agora, 1200, 'mao')

    case 'mao': {
      const direita = corpo.punhoD.v > 0.5 && corpo.punhoD.y < corpo.ombroD.y
      const esquerda = corpo.punhoE.v > 0.5 && corpo.punhoE.y < corpo.ombroE.y
      const passo = sustentar(s, direita && !esquerda, agora, 700, 'baixar')
      return esquerda && !direita ? { ...passo, aviso: 'mao-errada' } : passo
    }

    case 'baixar': {
      const baixas =
        corpo.punhoE.y > corpo.ombroE.y + tronco * 0.5 && corpo.punhoD.y > corpo.ombroD.y + tronco * 0.5
      return sustentar(s, baixas, agora, 500, 'neutro')
    }

    case 'neutro': {
      const amostra: Amostra = {
        inclinacao: bruta,
        quadrilX,
        ombros: desnivel(corpo.ombroE, corpo.ombroD),
        quadris: desnivel(corpo.quadrilE, corpo.quadrilD),
      }
      const parado = !s.amostras.length || Math.abs(bruta - mediana(s.amostras.map((a) => a.inclinacao))) < 2.5
      if (!parado) return { ...s, amostras: [], marcaTempo: null }

      const amostras = [...s.amostras, amostra]
      const marcaTempo = s.marcaTempo ?? agora
      if (agora - marcaTempo < 2000) return { ...s, amostras, marcaTempo }

      const base: Amostra = {
        inclinacao: mediana(amostras.map((a) => a.inclinacao)),
        quadrilX: mediana(amostras.map((a) => a.quadrilX)),
        ombros: mediana(amostras.map((a) => a.ombros)),
        quadris: mediana(amostras.map((a) => a.quadris)),
      }
      return irPara({ ...s, base, inclinacao: 0 }, 'esquerda')
    }

    case 'esquerda':
    case 'direita': {
      const sentido = s.fase === 'esquerda' ? 1 : -1
      const valor = s.inclinacao * sentido
      const quadrilFora = Math.abs(quadrilX - s.base!.quadrilX) / tronco > 0.22
      const aviso: Aviso = valor < -10 ? 'lado-errado' : quadrilFora ? 'quadril' : null

      let repeticao = s.repeticao
      let picos = s.fase === 'esquerda' ? s.picosE : s.picosD
      if (!repeticao) {
        if (valor > INICIO_REPETICAO) repeticao = { inicio: agora, pico: valor }
      } else if (valor < FIM_REPETICAO) {
        if (agora - repeticao.inicio >= DURACAO_MINIMA) picos = [...picos, repeticao.pico]
        repeticao = null
      } else if (valor > repeticao.pico) {
        repeticao = { ...repeticao, pico: valor }
      }

      const proximo: Teste = {
        ...s,
        aviso,
        repeticao,
        maximo: Math.max(s.maximo, valor),
        picosE: s.fase === 'esquerda' ? picos : s.picosE,
        picosD: s.fase === 'direita' ? picos : s.picosD,
      }
      if (picos.length < REPETICOES) return proximo
      return irPara(proximo, s.fase === 'esquerda' ? 'direita' : 'fim')
    }

    default:
      return s
  }
}

/** Para quem não consegue passar do limite mínimo: guarda o máximo alcançado e segue. */
export function registrarLado(t: Teste): Teste {
  if (t.fase === 'esquerda') return irPara({ ...t, picosE: [...t.picosE, t.maximo] }, 'direita')
  if (t.fase === 'direita') return irPara({ ...t, picosD: [...t.picosD, t.maximo] }, 'fim')
  return t
}

export type Nivel = 'equilibrado' | 'leve' | 'marcante'
export type Resultado = {
  esquerda: number
  direita: number
  diferenca: number
  percentual: number
  nivel: Nivel
  /** Direção em que a pessoa inclina menos. */
  menor: 'esquerda' | 'direita' | null
  /** Desnível parado, em graus. Positivo = direito mais alto. */
  ombros: number
  quadris: number
}

export function comparar(esquerda: number, direita: number) {
  const diferenca = Math.abs(esquerda - direita)
  const maior = Math.max(esquerda, direita)
  const percentual = maior > 0 ? (diferenca / maior) * 100 : 0
  // Abaixo de 3 graus a diferença se confunde com o ruído da câmera.
  const nivel: Nivel = diferenca < 3 || percentual < 10 ? 'equilibrado' : percentual < 20 ? 'leve' : 'marcante'
  const menor = nivel === 'equilibrado' ? null : esquerda < direita ? ('esquerda' as const) : ('direita' as const)
  return { diferenca, percentual, nivel, menor }
}

export function resultado(t: Teste): Resultado | null {
  if (t.fase !== 'fim' || !t.base) return null
  const esquerda = Math.round(Math.max(0, ...t.picosE))
  const direita = Math.round(Math.max(0, ...t.picosD))
  return {
    esquerda,
    direita,
    ...comparar(esquerda, direita),
    ombros: t.base.ombros,
    quadris: t.base.quadris,
  }
}
