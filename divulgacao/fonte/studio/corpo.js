// Holograma com os 33 pontos do modelo de pose, na ordem do MediaPipe. A esquerda aparece à esquerda (espelho).
import { COR, fonte, caixa, limitar, mistura, suave, vaivem } from './comum.js'

const J = ['nariz', 'oE', 'oD', 'cE', 'cD', 'pE', 'pD', 'qE', 'qD', 'jE', 'jD', 'tE', 'tD', 'hE', 'hD', 'fE', 'fD']
const pose = (v) => Object.fromEntries(J.map((n, i) => [n, v[i]]))

const emPe = pose([[0, .17], [-.22, .4], [.22, .4], [-.3, .7], [.3, .7], [-.35, .98], [.35, .98], [-.13, 1], [.13, 1], [-.15, 1.45], [.15, 1.45], [-.16, 1.87], [.16, 1.87], [-.15, 1.93], [.15, 1.93], [-.23, 1.98], [.23, 1.98]])
const com = (mudancas) => ({ ...emPe, ...mudancas })

export const POSES = {
  emPe,
  bracos: com({ cE: [-.52, .41], pE: [-.81, .42], cD: [.52, .41], pD: [.81, .42] }),
  agacha: pose([[0, .46], [-.23, .69], [.23, .69], [-.33, .96], [.33, .96], [-.08, .9], [.08, .9], [-.15, 1.33], [.15, 1.33], [-.4, 1.45], [.4, 1.45], [-.28, 1.87], [.28, 1.87], [-.27, 1.93], [.27, 1.93], [-.37, 1.98], [.37, 1.98]]),
  guerreiro: pose([[-.03, .4], [-.25, .66], [.19, .66], [-.56, .66], [.5, .66], [-.86, .66], [.8, .66], [-.17, 1.24], [.08, 1.24], [-.57, 1.42], [.37, 1.57], [-.58, 1.9], [.65, 1.88], [-.54, 1.94], [.63, 1.94], [-.75, 1.97], [.72, 1.98]]),
  abertos: com({ cE: [-.5, .22], pE: [-.64, -.06], cD: [.5, .22], pD: [.64, -.06] }),
}

export function pontos33(p) {
  const [nx, ny] = p.nariz
  const r = (dx, dy) => [nx + dx, ny + dy]
  const mao = (punho, cotovelo, lado) => {
    const dx = punho[0] - cotovelo[0]
    const dy = punho[1] - cotovelo[1]
    const L = Math.hypot(dx, dy) || 1
    const [ux, uy] = [dx / L, dy / L]
    const em = (a, b) => [punho[0] + ux * a - uy * b * lado, punho[1] + uy * a + ux * b * lado]
    return [em(.095, .035), em(.11, -.02), em(.05, -.06)]
  }
  const E = mao(p.pE, p.cE, 1)
  const D = mao(p.pD, p.cD, -1)
  return [
    p.nariz, r(-.022, -.04), r(-.044, -.047), r(-.066, -.04), r(.022, -.04), r(.044, -.047), r(.066, -.04), r(-.11, -.012), r(.11, -.012), r(-.034, .048), r(.034, .048),
    p.oE, p.oD, p.cE, p.cD, p.pE, p.pD, E[0], D[0], E[1], D[1], E[2], D[2],
    p.qE, p.qD, p.jE, p.jD, p.tE, p.tD, p.hE, p.hD, p.fE, p.fD,
  ]
}

export function naSequencia(seq, t) {
  const i = seq.findIndex(([q]) => q > t)
  if (i === -1) return seq.at(-1)[1]
  if (i === 0) return seq[0][1]
  const [ta, a] = seq[i - 1]
  const [tb, b] = seq[i]
  const k = vaivem(limitar((t - ta) / (tb - ta)))
  return Object.fromEntries(J.map((n) => [n, [mistura(a[n][0], b[n][0], k), mistura(a[n][1], b[n][1], k)]]))
}

const LIGACOES = [
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10],
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
]

const lado = (i) => (i <= 10 ? 'rosto' : i % 2 === 1 ? 'E' : 'D')
const CORES = { rosto: '#dbe8ff', E: '#4f95ff', D: '#f2a81d' }

const brilhos = Object.fromEntries(
  Object.entries(CORES).map(([nome, cor]) => {
    const c = new OffscreenCanvas(96, 96)
    const g = c.getContext('2d')
    const rg = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    rg.addColorStop(0, cor + 'cc')
    rg.addColorStop(0.35, cor + '44')
    rg.addColorStop(1, cor + '00')
    g.fillStyle = rg
    g.fillRect(0, 0, 96, 96)
    return [nome, c]
  }),
)

// Pontos de partida sempre iguais, para o vídeo sair idêntico a cada geração.
let semente = 7
const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647
const PARTIDA = Array.from({ length: 33 }, () => ({ x: sorte() * 2.6 - 1.3, y: sorte() * 2.6 - 0.3, atraso: sorte() }))

/** x, y: topo central do corpo; s: pixels por unidade (o corpo tem 2 unidades de altura). */
export function desenharCorpo(g, p, { x, y, s, alfa = 1, revelados = 33, montagem = 1 }) {
  if (alfa <= 0.002) return []
  const alvo = pontos33(p)
  const pts = alvo.map(([px, py], i) => {
    const a = PARTIDA[i]
    const k = suave(limitar(montagem * 1.6 - a.atraso * 0.6))
    return [x + mistura(a.x, px, k) * s, y + mistura(a.y, py, k) * s]
  })
  const ordem = alvo.map((_, i) => i).sort((a, b) => alvo[b][1] - alvo[a][1])
  const visivel = new Set(ordem.slice(0, revelados))
  const corpo = limitar((montagem - 0.62) / 0.38)

  g.save()
  g.globalAlpha *= alfa
  g.lineCap = 'round'
  g.lineJoin = 'round'
  // Volume translúcido por baixo, para parecer um corpo e não só um grafo.
  if (corpo > 0 && revelados >= 33) {
    g.save()
    g.globalAlpha *= corpo * 0.14
    g.strokeStyle = g.fillStyle = '#5b95ff'
    g.beginPath()
    for (const i of [11, 12, 24, 23]) g.lineTo(...pts[i])
    g.closePath()
    g.lineWidth = s * 0.1
    g.fill()
    g.stroke()
    for (const [a, b, l] of [[11, 13, .13], [13, 15, .1], [12, 14, .13], [14, 16, .1], [23, 25, .17], [25, 27, .13], [24, 26, .17], [26, 28, .13]]) {
      g.lineWidth = s * l
      g.beginPath()
      g.moveTo(...pts[a])
      g.lineTo(...pts[b])
      g.stroke()
    }
    g.beginPath()
    g.arc(pts[0][0], pts[0][1] - s * 0.015, s * 0.14, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  for (const [a, b] of LIGACOES) {
    if (!visivel.has(a) || !visivel.has(b) || corpo <= 0) continue
    const mesmo = lado(a) === lado(b)
    g.strokeStyle = mesmo ? CORES[lado(a)] : '#e8f0ff'
    g.globalAlpha = alfa * corpo * (a <= 10 ? 0.55 : 0.95)
    g.lineWidth = s * (a <= 10 || (a >= 15 && a <= 22 && b >= 15 && b <= 22) ? 0.006 : 0.017)
    g.beginPath()
    g.moveTo(...pts[a])
    g.lineTo(...pts[b])
    g.stroke()
  }
  g.globalAlpha = alfa
  pts.forEach(([px, py], i) => {
    if (!visivel.has(i)) return
    const miudo = i <= 10 || (i >= 17 && i <= 22)
    const R = s * (miudo ? 0.032 : 0.085)
    g.drawImage(brilhos[lado(i)], px - R, py - R, 2 * R, 2 * R)
    g.beginPath()
    g.arc(px, py, s * (miudo ? 0.008 : 0.022), 0, Math.PI * 2)
    g.fillStyle = CORES[lado(i)]
    g.fill()
    if (!miudo) {
      g.lineWidth = s * 0.007
      g.strokeStyle = '#f2f6ff'
      g.stroke()
    }
  })
  g.restore()
  return pts
}

export function angulo(a, b, c) {
  const g = Math.abs((Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(a[1] - b[1], a[0] - b[0])) * 180) / Math.PI
  return Math.round(g > 180 ? 360 - g : g)
}

/** Etiqueta de leitura ligada a uma articulação; o número é calculado do próprio desenho. */
export function leitura(g, texto, [px, py], [dx, dy], cor, alfa) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  const x = px + dx
  const y = py + dy
  g.strokeStyle = cor
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(px, py)
  g.lineTo(x, y)
  g.stroke()
  fonte(g, 32, 600, 'Bahn', false, 2)
  const w = g.measureText(texto).width + 34
  caixa(g, x - w / 2, y - 27, w, 54, 10)
  g.fillStyle = 'rgba(5,11,28,.92)'
  g.fill()
  g.stroke()
  g.fillStyle = COR.gelo
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(texto, x + 1, y + 2)
  g.restore()
}
