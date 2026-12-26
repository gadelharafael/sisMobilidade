// Raio-X da postura: uma foto parada de frente e outra de lado. Os limites são referências
// do app para escolher exercícios leves, não são medidas clínicas.
import { EXERCICIOS, type Exercicio } from '../dados/exercicios.ts'
import type { NomeMovimento } from '../dados/movimentos.ts'
import {
  anguloArticular,
  anguloDaVertical,
  comprimentoTronco,
  desnivel,
  distancia,
  inclinacaoLateral,
  larguraRelativaOmbros,
  mediana,
  meio,
  visiveis,
  type Corpo,
  type Ponto,
} from '../pose/geometria.ts'

export type MedidasFrente = {
  /** Graus. Positivo = orelha direita mais alta (a cabeça pende para a esquerda). */
  cabeca: number
  /** Graus. Positivo = lado direito mais alto. */
  ombros: number
  quadris: number
  /** Graus. Positivo = tronco para a esquerda da pessoa. */
  tronco: number
  /** Graus fora da reta. Positivo = para dentro. */
  joelhos: number
}
export type MedidasLado = {
  /** Graus da vertical entre ombro e orelha. Positivo = cabeça à frente. */
  cabecaFrente: number
  /** Graus. Positivo = inclinado para a frente. */
  troncoFrente: number
  /** % da altura ombro–tornozelo. Positivo = quadril à frente da linha. */
  quadrilFrente: number
  /** Graus além do reto, para trás. */
  joelhoTravado: number
}
export type Medidas = MedidasFrente & MedidasLado

const PARTES_DO_PERFIL = ['orelha', 'ombro', 'quadril', 'joelho', 'tornozelo'] as const

/** x da reta a–b na altura de p. */
const naReta = (p: Ponto, a: Ponto, b: Ponto) => a.x + (b.x - a.x) * ((p.y - a.y) / (b.y - a.y || 1))

export function medirFrente(c: Corpo): MedidasFrente {
  const centro = meio(c.quadrilE, c.quadrilD).x
  const [e, d] = (['E', 'D'] as const).map((l) => {
    const [quadril, joelho, tornozelo] = [c[`quadril${l}`], c[`joelho${l}`], c[`tornozelo${l}`]]
    const reto = naReta(joelho, quadril, tornozelo)
    const paraDentro = Math.sign(joelho.x - reto) === Math.sign(centro - reto) ? 1 : -1
    return paraDentro * (180 - anguloArticular(quadril, joelho, tornozelo))
  })
  return {
    cabeca: desnivel(c.orelhaE, c.orelhaD),
    ombros: desnivel(c.ombroE, c.ombroD),
    quadris: desnivel(c.quadrilE, c.quadrilD),
    tronco: inclinacaoLateral(c),
    joelhos: Math.abs(e) > Math.abs(d) ? e : d,
  }
}

/** De perfil, um lado do corpo fica escondido: vale o que a câmera enxerga melhor. */
export function ladoVisivel(c: Corpo): 'E' | 'D' {
  const soma = (l: 'E' | 'D') => PARTES_DO_PERFIL.reduce((total, parte) => total + c[`${parte}${l}`].v, 0)
  return soma('E') >= soma('D') ? 'E' : 'D'
}

/** O traço da cabeça: de orelha a orelha de frente; do ombro à orelha de lado. */
export function tracoDaCabeca(c: Corpo): [Ponto, Ponto][] {
  if (larguraRelativaOmbros(c) >= 0.3) return [[c.orelhaE, c.orelhaD]]
  const l = ladoVisivel(c)
  return [[c[`ombro${l}`], c[`orelha${l}`]]]
}

export function medirLado(c: Corpo): MedidasLado {
  const l = ladoVisivel(c)
  const [orelha, ombro, quadril, joelho, tornozelo] = PARTES_DO_PERFIL.map((parte) => c[`${parte}${l}`])
  // Para onde a pessoa olha: o nariz fica à frente da orelha.
  const frente = Math.sign(c.nariz.x - orelha.x) || 1
  const paraTras = (joelho.x - naReta(joelho, quadril, tornozelo)) * frente < 0
  return {
    cabecaFrente: anguloDaVertical(ombro, orelha) * frente,
    troncoFrente: anguloDaVertical(quadril, ombro) * frente,
    quadrilFrente: (((quadril.x - naReta(quadril, tornozelo, ombro)) * frente) / (tornozelo.y - ombro.y || 1)) * 100,
    joelhoTravado: paraTras ? 180 - anguloArticular(quadril, joelho, tornozelo) : 0,
  }
}

/* ---------- O que as medidas dizem ---------- */

export type Nivel = 'ok' | 'leve' | 'forte'
export type Achado = { id: keyof Medidas; nome: string; valor: string; nivel: Nivel; movimentos: NomeMovimento[] }

type Regra = {
  id: keyof Medidas
  /** Acima do primeiro número é leve; acima do segundo, forte. */
  limites: [number, number]
  ok: string
  /** Nome do achado com valor positivo e negativo; vazio = esse sentido não conta. */
  nomes: [string, string]
  movimentos: [NomeMovimento[], NomeMovimento[]]
  unidade?: string
}

// Nomes com até ~30 letras: cada achado ocupa uma linha no celular.
const REGRAS: Regra[] = [
  { id: 'cabecaFrente', limites: [12, 22], ok: 'Cabeça alinhada', nomes: ['Cabeça à frente', ''], movimentos: [['abertura', 'remada-elastico'], []] },
  { id: 'cabeca', limites: [3, 7], ok: 'Cabeça reta', nomes: ['Cabeça pende à esquerda', 'Cabeça pende à direita'], movimentos: [['inclinacao', 'gato-camelo'], ['inclinacao', 'gato-camelo']] },
  { id: 'ombros', limites: [2, 5], ok: 'Ombros nivelados', nomes: ['Ombro direito mais alto', 'Ombro esquerdo mais alto'], movimentos: [['inclinacao', 'remada-elastico'], ['inclinacao', 'remada-elastico']] },
  { id: 'quadris', limites: [2, 5], ok: 'Quadril nivelado', nomes: ['Quadril direito mais alto', 'Quadril esquerdo mais alto'], movimentos: [['prancha-lateral', 'ponte'], ['prancha-lateral', 'ponte']] },
  { id: 'tronco', limites: [2, 5], ok: 'Tronco no prumo', nomes: ['Tronco cai à esquerda', 'Tronco cai à direita'], movimentos: [['inclinacao', 'prancha-lateral'], ['inclinacao', 'prancha-lateral']] },
  { id: 'troncoFrente', limites: [5, 10], ok: 'Tronco ereto', nomes: ['Tronco inclinado à frente', 'Tronco inclinado para trás'], movimentos: [['flexor', 'perdigueiro'], ['dead-bug', 'ponte']] },
  { id: 'quadrilFrente', limites: [4, 8], ok: 'Quadril alinhado', nomes: ['Quadril empurrado à frente', 'Quadril para trás'], movimentos: [['flexor', 'dead-bug'], ['ponte', 'flexor']], unidade: '%' },
  { id: 'joelhos', limites: [6, 12], ok: 'Joelhos alinhados', nomes: ['Joelhos para dentro', 'Joelhos para fora'], movimentos: [['ponte-elastico', 'agachamento-elastico'], ['ponte', 'perdigueiro']] },
  { id: 'joelhoTravado', limites: [5, 10], ok: 'Joelhos soltos', nomes: ['Joelho travado para trás', ''], movimentos: [['bom-dia', 'ponte'], []] },
]

const PESO: Record<Nivel, number> = { ok: 0, leve: 1, forte: 2 }

export function achar(m: Medidas): Achado[] {
  return REGRAS.map((r) => {
    const v = m[r.id]
    const sentido = v >= 0 ? 0 : 1
    const tamanho = r.nomes[sentido] ? Math.abs(v) : 0
    const nivel: Nivel = tamanho > r.limites[1] ? 'forte' : tamanho > r.limites[0] ? 'leve' : 'ok'
    return {
      id: r.id,
      nome: nivel === 'ok' ? r.ok : r.nomes[sentido],
      valor: `${Math.round(Math.abs(v))}${r.unidade ?? '°'}`,
      nivel,
      movimentos: nivel === 'ok' ? [] : r.movimentos[sentido],
    }
  })
}

export const notaDe = (achados: Achado[]) => Math.max(0, 10 - achados.reduce((total, a) => total + PESO[a.nivel], 0))

/** O que ajustar, do mais forte para o mais leve. */
export const ajustes = (achados: Achado[]) => achados.filter((a) => a.nivel !== 'ok').toSorted((a, b) => PESO[b.nivel] - PESO[a.nivel])

// Movimentos com vídeo que não estão na lista fixa de exercícios.
const OUTROS: Partial<Record<NomeMovimento, { nome: string; porLado?: boolean }>> = {
  'ponte-elastico': { nome: 'Ponte elástico' },
  'remada-elastico': { nome: 'Remada' },
  'agachamento-elastico': { nome: 'Agachamento' },
  abertura: { nome: 'Abertura' },
  'dead-bug': { nome: 'Dead bug' },
  'bom-dia': { nome: 'Bom-dia' },
  flexor: { nome: 'Flexor', porLado: true },
}

// Três botões lado a lado: os nomes compridos da lista fixa são encurtados neles.
const CURTOS: Partial<Record<NomeMovimento, string>> = { inclinacao: 'Inclinação', 'prancha-lateral': 'Prancha', ponte: 'Ponte' }
export const nomeCurto = (e: Exercicio) => CURTOS[e.movimento] ?? e.nome

export function exercicioDe(movimento: NomeMovimento): Exercicio {
  const pronto = EXERCICIOS.find((e) => e.movimento === movimento)
  if (pronto) return pronto
  const { nome, porLado = false } = OUTROS[movimento] ?? { nome: movimento }
  // Alongamento de um lado é segurado; os demais são por repetição.
  return { id: movimento, nome, icone: 'alongar', objetivo: '', movimento, series: 2, repeticoes: porLado ? 1 : 10, segundosPorRepeticao: porLado ? 30 : 4, porLado }
}

/** Três exercícios: um para cada achado, começando pelo mais forte. */
export function sugeridos(achados: Achado[]): Exercicio[] {
  const lista = ajustes(achados)
  const movimentos = [0, 1].flatMap((i) => lista.flatMap((a) => a.movimentos.slice(i, i + 1)))
  const base: NomeMovimento[] = movimentos.length ? movimentos : ['gato-camelo', 'ponte', 'perdigueiro']
  return [...new Set(base)].slice(0, 3).map(exercicioDe)
}

/* ---------- A captura: de frente, depois de lado ---------- */

export type FaseRaioX = 'frente' | 'lado' | 'fim'
export type AvisoRaioX = 'corpo' | 'de-frente' | 'de-lado' | 'parado' | null

export type Captura = {
  fase: FaseRaioX
  aviso: AvisoRaioX
  /** Desde quando a pessoa está parada na posição pedida. */
  desde: number | null
  /** Onde os ombros estavam quando ela parou. */
  ancora: Ponto | null
  /** Segundos que faltam para a foto. */
  contagem: number | null
  amostras: (MedidasFrente | MedidasLado)[]
  frente: MedidasFrente | null
  lado: MedidasLado | null
}

export const novaCaptura = (): Captura => ({
  fase: 'frente',
  aviso: null,
  desde: null,
  ancora: null,
  contagem: null,
  amostras: [],
  frente: null,
  lado: null,
})

/** Um instante para se ajeitar e depois três segundos contados. */
const ASSENTAR = 700
export const DURACAO_DA_FOTO = ASSENTAR + 3000

function corpoInteiro(c: Corpo, deFrente: boolean) {
  const lados: ('E' | 'D')[] = deFrente ? ['E', 'D'] : [ladoVisivel(c)]
  return c.nariz.v >= 0.5 && lados.every((l) => visiveis(PARTES_DO_PERFIL.map((parte) => c[`${parte}${l}`])))
}

const medianas = <T extends Record<string, number>>(amostras: T[]) =>
  Object.fromEntries(Object.keys(amostras[0]).map((k) => [k, mediana(amostras.map((a) => a[k]))])) as T

export function avancarRaioX(s: Captura, corpo: Corpo | null, agora: number): Captura {
  if (s.fase === 'fim') return s
  const recomecar = (aviso: AvisoRaioX): Captura => ({ ...s, aviso, desde: null, ancora: null, contagem: null, amostras: [] })
  const deFrente = s.fase === 'frente'
  if (!corpo || !corpoInteiro(corpo, deFrente)) return recomecar('corpo')
  const largura = larguraRelativaOmbros(corpo)
  if (deFrente && largura < 0.45) return recomecar('de-frente')
  if (!deFrente && largura > 0.3) return recomecar('de-lado')
  const ombros = meio(corpo.ombroE, corpo.ombroD)
  if (s.ancora && distancia(ombros, s.ancora) > comprimentoTronco(corpo) * 0.08) return recomecar('parado')

  const desde = s.desde ?? agora
  const passou = agora - desde
  const amostras = passou < ASSENTAR ? [] : [...s.amostras, deFrente ? medirFrente(corpo) : medirLado(corpo)]
  if (passou < DURACAO_DA_FOTO) {
    return {
      ...s,
      // "Fique parado" continua na tela até a pessoa sossegar, sem piscar.
      aviso: passou < ASSENTAR && s.aviso === 'parado' ? 'parado' : null,
      desde,
      ancora: s.ancora ?? ombros,
      contagem: passou < ASSENTAR ? null : Math.ceil((DURACAO_DA_FOTO - passou) / 1000),
      amostras,
    }
  }
  const feito = recomecar(null)
  return deFrente
    ? { ...feito, fase: 'lado', frente: medianas(amostras as MedidasFrente[]) }
    : { ...feito, fase: 'fim', lado: medianas(amostras as MedidasLado[]) }
}
