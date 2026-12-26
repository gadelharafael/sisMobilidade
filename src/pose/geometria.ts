/** Índices do MediaPipe Pose. E/D é o lado anatômico da própria pessoa. */
export const P = {
  nariz: 0,
  orelhaE: 7,
  orelhaD: 8,
  ombroE: 11,
  ombroD: 12,
  cotoveloE: 13,
  cotoveloD: 14,
  punhoE: 15,
  punhoD: 16,
  quadrilE: 23,
  quadrilD: 24,
  joelhoE: 25,
  joelhoD: 26,
  tornozeloE: 27,
  tornozeloD: 28,
  calcanharE: 29,
  calcanharD: 30,
  peE: 31,
  peD: 32,
} as const

export type Marco = { x: number; y: number; z?: number; visibility?: number }
/** Ponto em pixels do vídeo; v é a confiança de 0 a 1. */
export type Ponto = { x: number; y: number; v: number }
export type Corpo = Record<keyof typeof P, Ponto>

const PARES = ['orelha', 'ombro', 'cotovelo', 'punho', 'quadril', 'joelho', 'tornozelo', 'calcanhar', 'pe'] as const

/** Converte os marcos (0 a 1) em pixels; ângulos calculados sem isso saem distorcidos. */
export function lerCorpo(marcos: readonly Marco[], largura: number, altura: number, trocarLados = false): Corpo {
  const corpo = {} as Corpo
  for (const [nome, indice] of Object.entries(P) as [keyof typeof P, number][]) {
    const m = marcos[indice]
    corpo[nome] = { x: m.x * largura, y: m.y * altura, v: m.visibility ?? 1 }
  }
  if (!trocarLados) return corpo

  const trocado = { ...corpo }
  for (const parte of PARES) {
    trocado[`${parte}E`] = corpo[`${parte}D`]
    trocado[`${parte}D`] = corpo[`${parte}E`]
  }
  return trocado
}

export const meio = (a: Ponto, b: Ponto): Ponto => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) })

export const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y)

export const visiveis = (pontos: Ponto[], minimo = 0.5) => pontos.every((p) => p.v >= minimo)

const graus = (rad: number) => (rad * 180) / Math.PI

/** Graus entre a vertical e o segmento base→topo; positivo quando o topo vai para a direita da imagem. */
export const anguloDaVertical = (base: Ponto, topo: Ponto) => graus(Math.atan2(topo.x - base.x, base.y - topo.y))

/** Ângulo interno da articulação em b, de 0 a 180. */
export function anguloArticular(a: Ponto, b: Ponto, c: Ponto) {
  const g = Math.abs(graus(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)))
  return g > 180 ? 360 - g : g
}

export const comprimentoTronco = (c: Corpo) => distancia(meio(c.ombroE, c.ombroD), meio(c.quadrilE, c.quadrilD))

/** Perto de 0 a pessoa está de perfil; acima de ~0,5 está de frente. */
export const larguraRelativaOmbros = (c: Corpo) => Math.abs(c.ombroE.x - c.ombroD.x) / (comprimentoTronco(c) || 1)

/** Inclinação lateral do tronco em graus. Positivo = para a esquerda da pessoa. */
export function inclinacaoLateral(c: Corpo) {
  // O ombro esquerdo indica para que lado da imagem fica a esquerda da pessoa.
  const sentido = Math.sign(c.ombroE.x - c.ombroD.x) || 1
  return sentido * anguloDaVertical(meio(c.quadrilE, c.quadrilD), meio(c.ombroE, c.ombroD))
}

/** Desnível entre dois pontos em graus. Positivo = o lado direito está mais alto. */
export const desnivel = (esquerdo: Ponto, direito: Ponto) =>
  graus(Math.atan2(esquerdo.y - direito.y, Math.abs(esquerdo.x - direito.x)))

export function mediana(valores: number[]) {
  const o = valores.toSorted((a, b) => a - b)
  const m = o.length >> 1
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}
