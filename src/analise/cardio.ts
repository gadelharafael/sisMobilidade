// Técnica de corrida e de pedalada, filmadas de lado (ao vivo ou em vídeo). Junta os quadros e
// mede o que se repete: passos e voltas do pedal. As faixas são referência do app, não critério clínico.
import type { Modalidade } from '../dados/cardio.ts'
import { anguloArticular, anguloDaVertical, distancia, type Corpo } from '../pose/geometria.ts'
import { deFrente, lado, ve } from './personal.ts'

type Pe = { x: number; y: number; canelaX: number; canelaY: number } | null

type Amostra = {
  /** Segundos. */
  t: number
  quadrilX: number
  quadrilY: number
  /** Comprimento da perna, para medir tudo em relação ao corpo. */
  perna: number
  joelho: number
  /** Graus em relação à vertical; positivo quando o tronco cai para a direita da imagem. */
  tronco: number
  /** Positivo quando o rosto está virado para a direita da imagem. */
  rosto: number
  cotovelo: number | null
  pes: [Pe, Pe]
}

export type Coleta = { amostras: Amostra[]; vistos: number; deFrente: number }
export type Item = { nome: string; valor: string; ok: boolean; conselho: string | null }
export type Tecnica = { nota: number; cadencia: number; itens: Item[] }

export const novaColeta = (): Coleta => ({ amostras: [], vistos: 0, deFrente: 0 })

/** Cerca de 5 minutos a 20 quadros por segundo. */
const MAXIMO = 6000

function pe(c: Corpo, l: 'E' | 'D'): Pe {
  const joelho = c[`joelho${l}`]
  const tornozelo = c[`tornozelo${l}`]
  return ve(joelho, tornozelo) ? { x: tornozelo.x, y: tornozelo.y, canelaX: tornozelo.x - joelho.x, canelaY: tornozelo.y - joelho.y } : null
}

/** Guarda o que interessa do quadro. */
export function coletar(c: Coleta, corpo: Corpo | null, agora: number) {
  if (!corpo) return
  const p = lado(corpo)
  if (!ve(p.ombro, p.quadril, p.joelho, p.tornozelo)) return
  c.vistos++
  if (deFrente(corpo)) {
    c.deFrente++
    return
  }
  c.amostras.push({
    t: agora / 1000,
    quadrilX: p.quadril.x,
    quadrilY: p.quadril.y,
    perna: distancia(p.quadril, p.joelho) + distancia(p.joelho, p.tornozelo),
    joelho: anguloArticular(p.quadril, p.joelho, p.tornozelo),
    tronco: anguloDaVertical(p.quadril, p.ombro),
    rosto: corpo.nariz.v >= 0.5 ? corpo.nariz.x - p.ombro.x : 0,
    cotovelo: ve(p.ombro, p.cotovelo, p.punho) ? anguloArticular(p.ombro, p.cotovelo, p.punho) : null,
    pes: [pe(corpo, 'E'), pe(corpo, 'D')],
  })
  if (c.amostras.length > MAXIMO) c.amostras.shift()
}

export function mediana(valores: number[]) {
  if (!valores.length) return 0
  const o = valores.toSorted((a, b) => a - b)
  const meio = o.length >> 1
  return o.length % 2 ? o[meio] : (o[meio - 1] + o[meio]) / 2
}

/** Tira o tremido de um quadro só. */
const suavizar = (v: number[]) => v.map((x, i) => mediana([v[i - 1] ?? x, x, v[i + 1] ?? x]))

/** Posições dos topos de um sinal que oscila; `minimo` é o quanto precisa descer para contar. */
export function topos(valores: number[], minimo: number) {
  const indices: number[] = []
  let maior = -Infinity
  let onde = 0
  let menor = Infinity
  let subindo = true
  valores.forEach((v, i) => {
    if (subindo) {
      if (v > maior) {
        maior = v
        onde = i
      } else if (v < maior - minimo) {
        indices.push(onde)
        menor = v
        subindo = false
      }
    } else if (v < menor) menor = v
    else if (v > menor + minimo) {
      maior = v
      onde = i
      subindo = true
    }
  })
  return indices
}

type Ciclo = { de: number; ate: number; segundos: number }

/** Pares de topos seguidos com duração plausível (os buracos ficam de fora). */
function ciclos(a: Amostra[], indices: number[], minimo: number, maximo: number): Ciclo[] {
  return indices
    .slice(1)
    .map((ate, i) => ({ de: indices[i], ate, segundos: a[ate].t - a[indices[i]].t }))
    .filter((c) => c.segundos >= minimo && c.segundos <= maximo)
}

/** Duração típica: a média, sem os que fogem muito do meio. A mediana sozinha anda em degraus. */
function periodo(c: Ciclo[]) {
  const meio = mediana(c.map((x) => x.segundos))
  const perto = c.filter((x) => Math.abs(x.segundos - meio) <= meio * 0.25)
  return perto.reduce((t, x) => t + x.segundos, 0) / perto.length
}

const amplitude = (v: number[], de: number, ate: number) => {
  const trecho = v.slice(de, ate + 1)
  return Math.max(...trecho) - Math.min(...trecho)
}

const item = (nome: string, valor: string, conselho: string | null): Item => ({ nome, valor, ok: !conselho, conselho })
const nota = (perdas: number) => Math.max(0, Math.round(10 - perdas))

function corrida(a: Amostra[]): Tecnica | null {
  const perna = mediana(a.map((x) => x.perna))
  // O quadril sobe uma vez a cada passo.
  const altura = suavizar(a.map((x) => -x.quadrilY / perna))
  const passos = ciclos(a, topos(altura, 0.015), 0.2, 1)
  if (passos.length < 5) return null
  const cadencia = Math.round(60 / periodo(passos))
  const andando = cadencia < 135
  const sentido = Math.sign(a.reduce((t, x) => t + x.rosto, 0)) || 1
  const inclinacao = Math.round(mediana(a.map((x) => x.tronco * sentido)))
  const pulo = mediana(passos.map((c) => amplitude(altura, c.de, c.ate)))

  // Pisada: quando o pé toca o chão à frente, a canela deve estar quase em pé.
  const chao = a.flatMap((x) => x.pes.flatMap((p) => (p ? [p.y] : []))).toSorted((x, y) => x - y)
  const solo = chao[Math.floor(chao.length * 0.95)]
  const canelas: number[] = []
  for (const k of [0, 1] as const) {
    let noAr = false
    for (const x of a) {
      const p = x.pes[k]
      if (!p) continue
      if (p.y < solo - perna * 0.1) noAr = true
      else if (noAr && p.y >= solo - perna * 0.05) {
        noAr = false
        if ((p.x - x.quadrilX) * sentido > 0) canelas.push((Math.atan2(p.canelaX * sentido, p.canelaY) * 180) / Math.PI)
      }
    }
  }
  const cotovelos = a.flatMap((x) => (x.cotovelo === null ? [] : [x.cotovelo]))
  const cotovelo = cotovelos.length > a.length * 0.3 ? Math.round(mediana(cotovelos)) : null

  let perdas = 0
  const itens: Item[] = []
  if (andando) itens.push(item('Cadência (caminhada)', `${cadencia} passos/min`, null))
  else {
    perdas += cadencia < 150 ? 2.5 : cadencia < 160 ? 1 : 0
    itens.push(item('Cadência', `${cadencia} passos/min`, cadencia < 160 ? 'Passos mais curtos e rápidos' : null))
  }
  const tronco = inclinacao > 15 ? 'Deixe o tronco mais reto' : inclinacao < -1 ? 'Incline um pouco à frente' : null
  perdas += tronco ? 1.5 : 0
  itens.push(item('Inclinação do tronco', `${inclinacao}°`, tronco))
  if (!andando) {
    const alto = pulo > 0.12
    perdas += alto ? 1.5 : 0
    itens.push(item('Sobe e desce do quadril', `${Math.round(pulo * 100)}% da perna`, alto ? 'Pule menos: vá para a frente' : null))
    if (canelas.length >= 3) {
      const longe = mediana(canelas) > 12
      perdas += longe ? 2 : 0
      itens.push(item('Pisada', longe ? 'à frente' : 'sob o corpo', longe ? 'Pise mais perto do corpo' : null))
    }
    if (cotovelo !== null) {
      perdas += cotovelo > 125 ? 1 : 0
      itens.push(item('Cotovelos', `${cotovelo}°`, cotovelo > 125 ? 'Dobre os braços perto de 90°' : null))
    }
  }
  return { nota: nota(perdas), cadencia, itens }
}

function bike(a: Amostra[]): Tecnica | null {
  const perna = mediana(a.map((x) => x.perna))
  const joelho = suavizar(a.map((x) => x.joelho))
  const voltas = ciclos(a, topos(joelho, 20), 0.4, 2.5)
  if (voltas.length < 3) return null
  const cadencia = Math.round(60 / periodo(voltas))
  // Joelho no ponto mais baixo do pedal: 180° é a perna reta.
  const embaixo = Math.round(mediana(voltas.map((c) => joelho[c.ate])))
  const quadril = suavizar(a.map((x) => x.quadrilY / perna))
  const balanco = mediana(voltas.map((c) => amplitude(quadril, c.de, c.ate)))
  const tronco = Math.round(90 - mediana(a.map((x) => Math.abs(x.tronco))))

  const selim = embaixo < 137 ? 'Selim baixo: suba um pouco' : embaixo > 150 ? 'Selim alto: baixe um pouco' : null
  const balanca = balanco > 0.07
  const perdas = (selim ? 3 : 0) + (balanca ? 2 : 0) + (cadencia < 60 ? 1.5 : 0)
  return {
    nota: nota(perdas),
    cadencia,
    itens: [
      item('Joelho no ponto baixo', `${embaixo}°`, selim),
      item('Cadência', `${cadencia} rpm`, cadencia < 60 ? 'Alivie a carga e gire mais' : null),
      item('Quadril', balanca ? 'balançando' : 'firme', balanca ? 'Quadril firme: baixe o selim' : null),
      item('Tronco', `${tronco}° do chão`, null),
    ],
  }
}

/** Avalia o que foi coletado a partir de `desde` (ms). null quando ainda não dá para medir. */
export function avaliarTecnica(c: Coleta, modalidade: Modalidade, desde = 0): Tecnica | null {
  const a = desde ? c.amostras.filter((x) => x.t >= desde / 1000) : c.amostras
  if (a.length < 20) return null
  return modalidade === 'corrida' ? corrida(a) : bike(a)
}

/** Por que ainda não há avaliação. */
export function oQueFalta(c: Coleta) {
  if (!c.vistos) return 'Mostre o corpo inteiro'
  if (c.deFrente > c.vistos / 2) return 'Filme de lado'
  return 'Pouco movimento: filme mais'
}
