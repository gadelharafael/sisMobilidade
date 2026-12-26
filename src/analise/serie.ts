// Uma série na academia: espera a pessoa parar na posição inicial, conta com o personal, mede o
// ritmo de cada repetição, anota as correções e percebe quando a série acabou.
import { anguloDaVertical, distancia, type Corpo } from '../pose/geometria.ts'
import type { Padrao } from './academia.ts'
import { acompanhar, compararLados, lado, novoTreinador, troncoDe, ve, type Fala, type Medida, type Treinador } from './personal.ts'

/** Parou de se mexer, saiu da imagem ou se levantou. */
export type Fim = 'parado' | 'saiu' | 'levantou'
/** Segundos de ida e de volta de uma repetição (null quando não deu para medir). */
type Ciclo = { ida: number | null; volta: number | null }

/** Quanto ficar parado, na posição inicial, para a contagem começar. */
const PARADO_PARA_COMECAR = 800
/** Sem repetição nem movimento por este tempo, a série acabou. */
const PARADO_PARA_ACABAR = 10_000
const SUMIDO_PARA_ACABAR = 5000

export type Serie = {
  treinador: Treinador
  comecou: boolean
  fim: Fim | null
  inicio: number
  /** Onde o corpo estava quando parou, e desde quando. */
  posicao: { corpo: Corpo | null; desde: number }
  movimento: { fase: number; desde: number }
  /** Último instante embaixo e em cima, para cronometrar. */
  extremos: { zero: number; um: number }
  parcial: Ciclo
  ciclos: Ciclo[]
  semCorpoDesde: number | null
  tronco: number | null
  troncoMudouDesde: number | null
  correcoes: Record<string, number>
  corrigindo: string
  ritmoAvisado: number
}

export const novaSerie = (): Serie => ({
  treinador: novoTreinador(),
  comecou: false,
  fim: null,
  inicio: 0,
  posicao: { corpo: null, desde: 0 },
  movimento: { fase: 0, desde: 0 },
  extremos: { zero: -1, um: -1 },
  parcial: { ida: null, volta: null },
  ciclos: [],
  semCorpoDesde: null,
  tronco: null,
  troncoMudouDesde: null,
  correcoes: {},
  corrigindo: '',
  ritmoAvisado: -Infinity,
})

const faseDe = (m: Medida) => m.fase ?? (m.lados ? Math.max(m.lados.E, m.lados.D) : 0)

/** Inclinação do tronco com sinal; null se ombro ou quadril não aparecem. */
function tronco(corpo: Corpo) {
  const p = lado(corpo)
  return ve(p.ombro, p.quadril) ? anguloDaVertical(p.quadril, p.ombro) : null
}

const ARTICULACOES = (['ombro', 'cotovelo', 'punho', 'quadril', 'joelho', 'tornozelo'] as const).flatMap((n) => [`${n}E`, `${n}D`] as const)

/** Alguma articulação visível saiu do lugar. */
function mexeu(antes: Corpo, depois: Corpo) {
  const limite = troncoDe(depois) * 0.12
  return ARTICULACOES.some((n) => ve(antes[n], depois[n]) && distancia(antes[n], depois[n]) > limite)
}

/** O que falta antes de contar: aparecer e parar na posição inicial. */
function esperarInicio(s: Serie, corpo: Corpo | null, agora: number, p: Padrao, pode: (t: Fala['tipo']) => boolean): Fala | null {
  // Só as falas de posição valem: o treinador é zerado quando a série começa de verdade.
  const fala = acompanhar(s.treinador, corpo, agora, p, 0, (tipo) => tipo === 'posicao' && pode(tipo))
  if (!corpo || !s.treinador.medida) {
    s.posicao = { corpo: null, desde: agora }
    return fala
  }
  // Quem não parou e já fez duas repetições está treinando: conta com o que já fez.
  if (s.treinador.reps >= 2) {
    Object.assign(s, { comecou: true, inicio: agora, movimento: { fase: faseDe(s.treinador.medida), desde: agora } })
    s.tronco = p.troncoFixo ? tronco(corpo) : null
    return fala
  }
  if (!s.posicao.corpo || mexeu(s.posicao.corpo, corpo)) s.posicao = { corpo, desde: agora }
  s.treinador.situacao = 'posicao'
  s.treinador.aviso = 'Pare na posição inicial'
  if (agora - s.posicao.desde < PARADO_PARA_COMECAR) return null
  // Sem memória, a posição atual é medida como se fosse a primeira.
  const partida = p.medir(corpo, { referencia: 0 })
  if (!partida || (!p.partidaLivre && faseDe(partida) > 0.35)) return null

  const fase = faseDe(partida)
  Object.assign(s, novaSerie(), { comecou: true, inicio: agora, movimento: { fase, desde: agora } })
  s.tronco = p.troncoFixo ? tronco(corpo) : null
  s.treinador.situacao = 'certo'
  s.treinador.aviso = p.tipo === 'sustentar' ? 'Valendo: segure' : 'Pode começar'
  return pode('posicao') ? { tipo: 'posicao', texto: 'Pode começar' } : null
}

/**
 * Cronometra o caminho entre os dois extremos, sem contar as pausas neles. O trecho medido vai
 * da fase 0,2 até perto do alvo; o tempo é esticado para estimar o movimento inteiro.
 */
function cronometrar(s: Serie, fase: number, agora: number, alvo: number) {
  const alto = Math.min(0.75, alvo)
  const segundos = (desde: number) => (agora - desde) / 1000 / (alto - 0.2)
  const { extremos } = s
  if (fase >= alto) {
    if (extremos.zero > extremos.um) s.parcial.ida = segundos(extremos.zero)
    extremos.um = agora
  } else if (fase <= 0.2) {
    if (extremos.um > extremos.zero) {
      s.ciclos.push({ ida: s.parcial.ida, volta: segundos(extremos.um) })
      s.parcial = { ida: null, volta: null }
      extremos.zero = agora
      return s.ciclos.at(-1)!
    }
    extremos.zero = agora
  }
  return null
}

/** Analisa um quadro. Devolve o que falar agora; `s.fim` avisa que a série acabou. */
export function avancarSerie(
  s: Serie,
  corpo: Corpo | null,
  agora: number,
  p: Padrao,
  pode: (tipo: Fala['tipo']) => boolean = () => true,
): Fala | null {
  if (s.fim) return null
  if (!s.comecou) return esperarInicio(s, corpo, agora, p, pode)

  const t = s.treinador
  const feitas = t.reps

  // Nos exercícios de tronco parado, levantar ou sentar encerra a série.
  if (s.tronco !== null && corpo) {
    const atual = tronco(corpo)
    if (atual !== null && Math.abs(atual - s.tronco) > 35) {
      s.troncoMudouDesde ??= agora
      if (agora - s.troncoMudouDesde > 500) {
        if (feitas > 0) s.fim = 'levantou'
        else Object.assign(s, novaSerie())
      }
      return null
    }
    s.troncoMudouDesde = null
  }

  let fala = acompanhar(t, corpo, agora, p, 0, pode)
  const medida = t.medida
  // Nas posturas não há repetições: vale o tempo certo.
  const fezAlgo = t.reps > 0 || (p.tipo === 'sustentar' && t.metades[0].certo > 3000)

  const corrigindo = t.situacao === 'corrigir' ? t.aviso : ''
  if (corrigindo && corrigindo !== s.corrigindo) s.correcoes[corrigindo] = (s.correcoes[corrigindo] ?? 0) + 1
  s.corrigindo = corrigindo

  if (!medida) {
    s.semCorpoDesde ??= agora
    if (fezAlgo && agora - s.semCorpoDesde > SUMIDO_PARA_ACABAR) s.fim = 'saiu'
    return fala
  }
  s.semCorpoDesde = null
  if (p.tipo === 'sustentar') return fala

  const fase = faseDe(medida)
  if (Math.abs(fase - s.movimento.fase) > 0.2) s.movimento = { fase, desde: agora }
  if (t.reps > 0 && agora - s.movimento.desde > PARADO_PARA_ACABAR) s.fim = 'parado'

  const ciclo = p.tipo === 'repeticao' ? cronometrar(s, fase, agora, p.alvo!) : null
  // A volta (a favor do peso) rápida demais perde o controle: avisa de vez em quando.
  const retorno = ciclo && (p.esforco === 'ida' ? ciclo.volta : ciclo.ida)
  if (!fala && retorno && retorno < 0.7 && agora - s.ritmoAvisado > 15_000 && pode('correcao')) {
    s.ritmoAvisado = agora
    fala = { tipo: 'correcao', texto: 'Controle a volta' }
  }
  return fala
}

export type Resumo = {
  reps: number
  certas: number
  /** Nos exercícios de segurar: segundos com a postura certa. */
  segundos: number
  amplitude: number | null
  simetria: number | null
  /** Média de segundos fazendo força e voltando. */
  forca: number | null
  retorno: number | null
  /** Quanto a repetição ficou mais lenta do começo para o fim (0 a 1). */
  perda: number | null
  /** De 0 a 10. */
  nota: number
  correcoes: [string, number][]
}

const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null)

export function resumir(s: Serie, p: Padrao): Resumo {
  const t = s.treinador
  const [metade] = t.metades
  const certo = metade.total ? metade.certo / metade.total : 0
  const forcas = s.ciclos.map((c) => (p.esforco === 'ida' ? c.ida : c.volta)).filter((v): v is number => v !== null && v > 0)
  const retornos = s.ciclos.map((c) => (p.esforco === 'ida' ? c.volta : c.ida)).filter((v): v is number => v !== null)
  // Compara a repetição mais rápida com a média das duas últimas.
  const perda = forcas.length >= 4 ? Math.max(0, 1 - Math.min(...forcas) / media(forcas.slice(-2))!) : null
  const picos = p.tipo === 'alternado' ? [...t.picos.E, ...t.picos.D] : metade.picos
  const amplitude = media(picos.map((v) => Math.min(1, v)))
  const simetria = compararLados(t, p, false)?.percentual ?? null

  let nota = 0
  if (p.tipo === 'sustentar') nota = certo * 10
  else if (t.reps) nota = 10 * (0.55 * (t.certas / t.reps) + 0.3 * (amplitude ?? 1) + 0.15 * ((simetria ?? 100) / 100))

  return {
    reps: t.reps,
    certas: t.certas,
    segundos: p.tipo === 'sustentar' ? Math.round(metade.certo / 1000) : 0,
    amplitude: amplitude === null ? null : Math.round(amplitude * 100),
    simetria,
    forca: media(forcas),
    retorno: media(retornos),
    perda,
    nota: Math.round(nota),
    correcoes: Object.entries(s.correcoes).toSorted((a, b) => b[1] - a[1]),
  }
}
