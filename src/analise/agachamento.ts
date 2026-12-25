// Agachamento visto de perfil: conta repetições e olha joelho, tronco e ritmo.
import {
  anguloArticular,
  anguloDaVertical,
  larguraRelativaOmbros,
  mediana,
  visiveis,
  type Corpo,
} from '../pose/geometria.ts'

export type Dica = 'aparecer' | 'de-lado' | 'peito' | null

export type Repeticao = {
  joelhoMin: number
  troncoMax: number
  duracao: number
  profundidade: 'boa' | 'parcial'
  tronco: 'ok' | 'inclinado'
  ritmo: 'ok' | 'rapido'
}

export type Agachamento = {
  pronto: boolean
  marcaTempo: number | null
  lado: 'E' | 'D'
  dica: Dica
  joelho: number
  tronco: number
  filtroJoelho: number[]
  filtroTronco: number[]
  atual: { inicio: number; joelhoMin: number; troncoMax: number } | null
  repeticoes: Repeticao[]
}

export const novoAgachamento = (): Agachamento => ({
  pronto: false,
  marcaTempo: null,
  lado: 'E',
  dica: null,
  joelho: 180,
  tronco: 0,
  filtroJoelho: [],
  filtroTronco: [],
  atual: null,
  repeticoes: [],
})

const pernaDe = (c: Corpo, lado: 'E' | 'D') =>
  [c[`ombro${lado}`], c[`quadril${lado}`], c[`joelho${lado}`], c[`tornozelo${lado}`]] as const

export function avancarAgachamento(a: Agachamento, corpo: Corpo | null, agora: number): Agachamento {
  if (!corpo) return { ...a, dica: 'aparecer', marcaTempo: null }

  // De perfil, um lado fica encoberto: usa o mais visível e não troca no meio da descida.
  const soma = (lado: 'E' | 'D') => pernaDe(corpo, lado).reduce((total, p) => total + p.v, 0)
  const lado = a.atual ? a.lado : soma('E') >= soma('D') ? 'E' : 'D'
  const [ombro, quadril, joelho, tornozelo] = pernaDe(corpo, lado)

  if (!visiveis([ombro, quadril, joelho, tornozelo])) return { ...a, lado, dica: 'aparecer', marcaTempo: null }
  if (!a.atual && larguraRelativaOmbros(corpo) > 0.5) return { ...a, lado, dica: 'de-lado', marcaTempo: null }

  const filtroJoelho = [...a.filtroJoelho.slice(-4), anguloArticular(quadril, joelho, tornozelo)]
  const filtroTronco = [...a.filtroTronco.slice(-4), Math.abs(anguloDaVertical(quadril, ombro))]
  const s: Agachamento = {
    ...a,
    lado,
    filtroJoelho,
    filtroTronco,
    joelho: mediana(filtroJoelho),
    tronco: mediana(filtroTronco),
    dica: null,
  }

  if (!s.pronto) {
    if (s.joelho < 155) return { ...s, marcaTempo: null }
    const marcaTempo = s.marcaTempo ?? agora
    return agora - marcaTempo >= 1000 ? { ...s, pronto: true, marcaTempo: null } : { ...s, marcaTempo }
  }

  if (!s.atual) {
    if (s.joelho >= 150) return s
    return { ...s, atual: { inicio: agora, joelhoMin: s.joelho, troncoMax: s.tronco } }
  }

  const atual = {
    inicio: s.atual.inicio,
    joelhoMin: Math.min(s.atual.joelhoMin, s.joelho),
    troncoMax: Math.max(s.atual.troncoMax, s.tronco),
  }
  if (s.joelho <= 160) return { ...s, atual, dica: s.tronco > 55 ? 'peito' : null }

  // Voltou a ficar em pé. Descidas muito curtas não contam.
  if (atual.joelhoMin > 135) return { ...s, atual: null }
  const duracao = agora - atual.inicio
  const repeticao: Repeticao = {
    joelhoMin: Math.round(atual.joelhoMin),
    troncoMax: Math.round(atual.troncoMax),
    duracao,
    profundidade: atual.joelhoMin <= 105 ? 'boa' : 'parcial',
    tronco: atual.troncoMax > 50 ? 'inclinado' : 'ok',
    ritmo: duracao < 1500 ? 'rapido' : 'ok',
  }
  return { ...s, atual: null, repeticoes: [...s.repeticoes, repeticao] }
}

/** Profundidade parcial não é erro: com dor lombar, vale ir até onde for confortável. */
export const bemFeita = (r: Repeticao) => r.tronco === 'ok' && r.ritmo === 'ok'

export function comentar(r: Repeticao) {
  if (r.tronco === 'inclinado') return 'Abra o peito, o tronco inclinou muito.'
  if (r.ritmo === 'rapido') return 'Vá mais devagar.'
  if (r.profundidade === 'parcial') return 'Se não doer, desça um pouco mais.'
  return 'Boa.'
}
