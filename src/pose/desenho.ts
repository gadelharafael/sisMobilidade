// Desenha o esqueleto (espelhado na câmera frontal), com o fio de prumo e o eixo do tronco.
import { meio, type Corpo, type Ponto } from './geometria.ts'

export const COR_ESQUERDA = '#3b82f6'
export const COR_DIREITA = '#c98500'

const ossos = (lado: 'E' | 'D') =>
  [
    [`ombro${lado}`, `cotovelo${lado}`],
    [`cotovelo${lado}`, `punho${lado}`],
    [`ombro${lado}`, `quadril${lado}`],
    [`quadril${lado}`, `joelho${lado}`],
    [`joelho${lado}`, `tornozelo${lado}`],
  ] as const

const LADOS = [
  { cor: COR_ESQUERDA, ossos: ossos('E') },
  { cor: COR_DIREITA, ossos: ossos('D') },
]

export function desenhar(
  canvas: HTMLCanvasElement,
  largura: number,
  altura: number,
  corpo: Corpo | null,
  espelhar = true,
  /** Traços a mais (a cabeça, no raio-X). */
  extras: [Ponto, Ponto][] = [],
) {
  if (canvas.width !== largura) canvas.width = largura
  if (canvas.height !== altura) canvas.height = altura
  const g = canvas.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, largura, altura)
  if (!corpo) return

  const u = Math.max(largura, altura) / 1280
  const x = (p: Ponto) => (espelhar ? largura - p.x : p.x)
  const linha = (a: Ponto, b: Ponto, cor: string, espessura: number, traco: number[] = []) => {
    if (a.v < 0.5 || b.v < 0.5) return
    g.beginPath()
    g.setLineDash(traco)
    g.lineCap = 'round'
    g.strokeStyle = cor
    g.lineWidth = espessura * u
    g.moveTo(x(a), a.y)
    g.lineTo(x(b), b.y)
    g.stroke()
  }

  const quadril = meio(corpo.quadrilE, corpo.quadrilD)
  const ombros = meio(corpo.ombroE, corpo.ombroD)
  const bola = (p: Ponto, raio: number, cor: string) => {
    g.beginPath()
    g.setLineDash([])
    g.arc(x(p), p.y, raio * u, 0, Math.PI * 2)
    g.fillStyle = cor
    g.fill()
  }

  // Fio de prumo: a vertical que passa pelo meio do quadril.
  linha({ ...quadril, y: 0 }, { ...quadril, y: altura }, 'rgba(242,246,255,.55)', 2, [10 * u, 10 * u])

  const tracos: [Ponto, Ponto, string, number][] = [
    [corpo.ombroE, corpo.ombroD, '#f2f6ff', 4],
    [corpo.quadrilE, corpo.quadrilD, '#f2f6ff', 4],
    [quadril, ombros, '#f2f6ff', 7],
    ...LADOS.flatMap((lado) => lado.ossos.map(([a, b]): [Ponto, Ponto, string, number] => [corpo[a], corpo[b], lado.cor, 8])),
    ...extras.map(([a, b]): [Ponto, Ponto, string, number] => [a, b, '#f2f6ff', 5]),
  ]
  // Neon sem desfoque, que pesaria no celular: dois halos translúcidos por baixo de cada traço.
  for (const [vezes, opacidade] of [[3.4, 0.14], [1.9, 0.3]] as const) {
    g.globalAlpha = opacidade
    for (const [a, b, cor, espessura] of tracos) linha(a, b, cor, espessura * vezes)
  }
  g.globalAlpha = 1
  for (const [a, b, cor, espessura] of tracos) {
    linha(a, b, cor, espessura)
    // O miolo claro faz o traço parecer aceso.
    linha(a, b, 'rgba(255,255,255,.55)', espessura * 0.3)
  }

  for (const p of extras.flat()) {
    if (p.v >= 0.5) bola(p, 7, '#7dd3fc')
  }

  for (const lado of LADOS) {
    const juntas = new Set<keyof Corpo>(lado.ossos.flat())
    for (const nome of juntas) {
      const p = corpo[nome]
      if (p.v < 0.5) continue
      g.globalAlpha = 0.28
      bola(p, 19, lado.cor)
      g.globalAlpha = 1
      bola(p, 9, lado.cor)
      g.lineWidth = 3 * u
      g.strokeStyle = '#f2f6ff'
      g.stroke()
    }
  }
}
