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

export function desenhar(canvas: HTMLCanvasElement, largura: number, altura: number, corpo: Corpo | null, espelhar = true) {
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

  // Fio de prumo: a vertical que passa pelo meio do quadril.
  linha({ ...quadril, y: 0 }, { ...quadril, y: altura }, 'rgba(242,246,255,.55)', 2, [10 * u, 10 * u])
  linha(corpo.ombroE, corpo.ombroD, '#f2f6ff', 4)
  linha(corpo.quadrilE, corpo.quadrilD, '#f2f6ff', 4)
  linha(quadril, ombros, '#f2f6ff', 7)

  for (const lado of LADOS) {
    for (const [a, b] of lado.ossos) linha(corpo[a], corpo[b], lado.cor, 8)
    const juntas = new Set<keyof Corpo>(lado.ossos.flat())
    for (const nome of juntas) {
      const p = corpo[nome]
      if (p.v < 0.5) continue
      g.beginPath()
      g.setLineDash([])
      g.arc(x(p), p.y, 9 * u, 0, Math.PI * 2)
      g.fillStyle = lado.cor
      g.fill()
      g.lineWidth = 3 * u
      g.strokeStyle = '#f2f6ff'
      g.stroke()
    }
  }
}
