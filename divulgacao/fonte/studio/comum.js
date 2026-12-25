// Identidade visual: o simetrógrafo do app (grade e fio de prumo), azul à esquerda e âmbar à direita.
export const COR = {
  gelo: '#f2f6ff',
  suave: '#a9bce0',
  azul: '#3b82f6',
  azulClaro: '#7db4ff',
  ambar: '#e39b12',
  ambarClaro: '#ffc04d',
  verde: '#35d6a0',
  rosa: '#ff6f8f',
}

export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mistura = (a, b, p) => a + (b - a) * p
export const suave = (p) => 1 - (1 - p) ** 3
export const vaivem = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)
/** 0 antes de `de`, 1 depois de `de + dur`. */
export const entra = (t, de, dur = 0.6) => suave(limitar((t - de) / dur))

export async function carregarFontes() {
  const fontes = [
    new FontFace('Bahn', 'url(fontes/bahnschrift.ttf)', { weight: '300 700', stretch: '75% 100%' }),
    new FontFace('Jakarta', 'url(fontes/jakarta.woff2)', { weight: '200 800' }),
  ]
  for (const f of await Promise.all(fontes.map((f) => f.load()))) document.fonts.add(f)
}

export const imagem = (url) =>
  new Promise((ok, no) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => no(new Error('sem imagem ' + url))
    i.src = url
  })

export function caixa(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

export function fonte(g, tam, peso, familia = 'Jakarta', estreito = false, espaco = 0) {
  g.font = `${peso} ${tam}px ${familia}`
  g.fontStretch = estreito ? 'condensed' : 'normal'
  g.letterSpacing = `${espaco}px`
}

/** Texto sempre numa linha só: encolhe até caber na largura. */
export function escrever(g, texto, x, y, o = {}) {
  const { tam = 40, peso = 600, familia = 'Jakarta', cor = COR.gelo, alinhar = 'center', largura = 960, estreito = false, espaco = 0, alfa = 1, brilho = null, lados = false } = o
  if (alfa <= 0.002) return 0
  g.save()
  g.globalAlpha *= alfa
  g.textAlign = alinhar
  g.textBaseline = 'alphabetic'
  let t = tam
  fonte(g, t, peso, familia, estreito, espaco)
  while (t > 12 && g.measureText(texto).width > largura) fonte(g, --t, peso, familia, estreito, espaco)
  const w = g.measureText(texto).width
  const x0 = alinhar === 'center' ? x - w / 2 : alinhar === 'right' ? x - w : x
  if (lados) {
    const gr = g.createLinearGradient(x0, 0, x0 + w, 0)
    gr.addColorStop(0.05, '#5c9dff')
    gr.addColorStop(0.5, '#f2f6ff')
    gr.addColorStop(0.95, '#ffb52e')
    g.fillStyle = gr
  } else g.fillStyle = cor
  if (brilho) {
    g.shadowColor = brilho
    g.shadowBlur = 34
  }
  g.fillText(texto, x, y)
  g.restore()
  return w
}

export const titulo = (g, texto, x, y, o = {}) =>
  escrever(g, texto.toUpperCase(), x, y, { tam: 116, peso: 700, familia: 'Bahn', estreito: true, espaco: 1, brilho: 'rgba(80,145,255,.45)', ...o })

export function fundo(W, H) {
  const c = new OffscreenCanvas(W, H)
  const g = c.getContext('2d')
  const base = g.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0, '#0b1838')
  base.addColorStop(0.55, '#050c1f')
  base.addColorStop(1, '#030713')
  g.fillStyle = base
  g.fillRect(0, 0, W, H)
  const halo = (x, y, r, cor) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, cor)
    rg.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = rg
    g.fillRect(0, 0, W, H)
  }
  halo(-90, H * 0.45, 780, 'rgba(59,130,246,.26)')
  halo(W + 90, H * 0.66, 780, 'rgba(227,155,18,.15)')

  const risco = (x0, y0, x1, y1) => {
    g.beginPath()
    g.moveTo(x0, y0)
    g.lineTo(x1, y1)
    g.stroke()
  }
  g.lineWidth = 1
  g.strokeStyle = 'rgba(135,175,255,.075)'
  for (let x = (W / 2) % 90; x < W; x += 90) risco(x, 0, x, H)
  for (let y = 45; y < H; y += 90) risco(0, y, W, y)
  // Réguas laterais, como num quadro de avaliação postural.
  g.lineWidth = 2
  for (let y = 9; y < H; y += 18) {
    const L = (y - 45) % 90 === 0 ? 24 : 10
    g.strokeStyle = 'rgba(92,157,255,.42)'
    risco(0, y, L, y)
    g.strokeStyle = 'rgba(255,181,46,.34)'
    risco(W - L, y, W, y)
  }
  g.setLineDash([14, 16])
  g.strokeStyle = 'rgba(242,246,255,.13)'
  risco(W / 2, 0, W / 2, H)
  return c
}

export function marca(g, icone, cx, y, tam = 44, alfa = 1) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  fonte(g, tam, 800, 'Jakarta', false, -1)
  const a = g.measureText('sis').width
  const b = g.measureText('Mobilidade').width
  const lado = tam * 1.4
  const vao = tam * 0.36
  const x = cx - (lado + vao + a + b) / 2
  g.drawImage(icone, x, y - lado / 2, lado, lado)
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillStyle = '#6aa8ff'
  g.fillText('sis', x + lado + vao, y + 2)
  g.fillStyle = COR.gelo
  g.fillText('Mobilidade', x + lado + vao + a, y + 2)
  g.restore()
}

export function pilulas(g, textos, cy, { tam = 32, alfa = 1, largura = 990, cx = 540 } = {}) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  let t = tam
  let medidas
  let total
  do {
    fonte(g, t, 700)
    medidas = textos.map((s) => g.measureText(s).width + t * 1.5)
    total = medidas.reduce((a, b) => a + b, 0) + 14 * (textos.length - 1)
  } while (total > largura && --t > 16)
  let x = cx - total / 2
  textos.forEach((s, i) => {
    const w = medidas[i]
    const h = t * 2
    caixa(g, x, cy - h / 2, w, h, h / 2)
    g.fillStyle = 'rgba(30,62,128,.55)'
    g.fill()
    g.lineWidth = 2
    g.strokeStyle = 'rgba(140,180,255,.6)'
    g.stroke()
    g.fillStyle = COR.gelo
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(s, x + w / 2, cy + 1)
    x += w + 14
  })
  g.restore()
}

/** Item de lista com o visto sendo desenhado. */
export function item(g, texto, x, y, p, { tam = 42, largura = 760 } = {}) {
  if (p <= 0.002) return
  g.save()
  g.globalAlpha *= p
  const dx = (1 - p) * -40
  g.translate(dx, 0)
  g.beginPath()
  g.arc(x, y, 27, 0, Math.PI * 2)
  g.fillStyle = 'rgba(53,214,160,.18)'
  g.fill()
  g.lineWidth = 3
  g.strokeStyle = COR.verde
  g.stroke()
  g.lineWidth = 6
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(x - 12, y + 1)
  g.lineTo(x - 3, y + 10)
  g.lineTo(x + 13, y - 9)
  g.stroke()
  escrever(g, texto, x + 54, y + tam * 0.34, { tam, peso: 700, alinhar: 'left', largura })
  g.restore()
}

/** Moldura de celular com a captura dentro, desenhada uma vez e reaproveitada a cada quadro. */
export function celular(img, w) {
  const borda = Math.round(w * 0.032)
  const barra = Math.round(w * 0.12)
  const altImg = Math.round((w * img.height) / img.width)
  const W = w + 2 * borda
  const H = altImg + barra + 2 * borda
  const m = 100
  const c = new OffscreenCanvas(W + 2 * m, H + 2 * m)
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.save()
  g.shadowColor = 'rgba(62,135,255,.55)'
  g.shadowBlur = 85
  caixa(g, m, m, W, H, w * 0.16)
  g.fillStyle = '#0b1226'
  g.fill()
  g.restore()
  const metal = g.createLinearGradient(m, m, m + W, m + H)
  metal.addColorStop(0, '#4a5f92')
  metal.addColorStop(0.22, '#17213d')
  metal.addColorStop(0.78, '#111a30')
  metal.addColorStop(1, '#6b5326')
  caixa(g, m, m, W, H, w * 0.16)
  g.fillStyle = metal
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = 'rgba(175,205,255,.6)'
  g.stroke()

  const x = m + borda
  const y = m + borda
  g.save()
  caixa(g, x, y, w, barra + altImg, w * 0.135)
  g.clip()
  const amostra = new OffscreenCanvas(1, 1).getContext('2d')
  amostra.drawImage(img, 6, 6, 1, 1, 0, 0, 1, 1)
  const [r, v, a] = amostra.getImageData(0, 0, 1, 1).data
  g.fillStyle = `rgb(${r},${v},${a})`
  g.fillRect(x, y, w, barra + altImg)
  g.drawImage(img, x, y + barra, w, altImg)
  const meio = y + barra * 0.56
  g.fillStyle = COR.gelo
  fonte(g, Math.round(w * 0.045), 700)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('9:41', x + w * 0.17, meio)
  const bx = x + w * 0.77
  const bw = w * 0.085
  const bh = w * 0.042
  g.lineWidth = 1.5
  g.strokeStyle = 'rgba(242,246,255,.75)'
  caixa(g, bx, meio - bh / 2, bw, bh, bh * 0.3)
  g.stroke()
  g.fillRect(bx + 3, meio - bh / 2 + 3, (bw - 6) * 0.8, bh - 6)
  g.fillStyle = '#000'
  caixa(g, x + w * 0.36, y + barra * 0.2, w * 0.28, barra * 0.66, barra * 0.33)
  g.fill()
  g.restore()
  return { canvas: c, w: W, h: H, borda, barra, tela: w, altImg }
}

/** Ponto da captura (frações de 0 a 1) em coordenadas do quadro, para os destaques. */
export const noCelular = (cel, cx, cy, fx, fy) => [cx - cel.w / 2 + cel.borda + fx * cel.tela, cy - cel.h / 2 + cel.borda + cel.barra + fy * cel.altImg]

/** Recorte de uma parte da captura, como um cartão flutuante. */
export function recorte(img, [sx, sy, sw, sh], w, { raio = w * 0.055, borda = 'rgba(160,195,255,.65)', luz = 'rgba(62,135,255,.6)' } = {}) {
  const h = Math.round((w * sh) / sw)
  const m = 90
  const c = new OffscreenCanvas(w + 2 * m, h + 2 * m)
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.save()
  g.shadowColor = luz
  g.shadowBlur = 70
  caixa(g, m, m, w, h, raio)
  g.fillStyle = '#0d1b38'
  g.fill()
  g.restore()
  g.save()
  caixa(g, m, m, w, h, raio)
  g.clip()
  g.drawImage(img, sx, sy, sw, sh, m, m, w, h)
  g.restore()
  caixa(g, m, m, w, h, raio)
  g.lineWidth = 3
  g.strokeStyle = borda
  g.stroke()
  return { canvas: c, w, h }
}

export function por(g, peca, cx, cy, { giro = 0, escala = 1, alfa = 1 } = {}) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  g.translate(cx, cy)
  g.rotate(giro)
  g.scale(escala, escala)
  g.drawImage(peca.canvas, -peca.canvas.width / 2, -peca.canvas.height / 2)
  g.restore()
}

export function destaque(g, [x0, y0], [x1, y1], cor, p, t) {
  if (p <= 0.002) return
  g.save()
  g.globalAlpha *= p
  const f = 10 + Math.sin(t * 7) * 3 + (1 - p) * 30
  g.shadowColor = cor
  g.shadowBlur = 26
  g.lineWidth = 6
  g.strokeStyle = cor
  caixa(g, x0 - f, y0 - f, x1 - x0 + 2 * f, y1 - y0 + 2 * f, 22)
  g.stroke()
  g.restore()
}

export function selo(g, texto, cx, cy, alfa = 1) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  fonte(g, 22, 600, 'Bahn', false, 3)
  const w = g.measureText(texto).width + 30
  caixa(g, cx - w / 2, cy - 21, w, 42, 8)
  g.fillStyle = 'rgba(5,11,28,.94)'
  g.fill()
  g.lineWidth = 1.5
  g.strokeStyle = 'rgba(160,190,255,.55)'
  g.stroke()
  g.fillStyle = COR.suave
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(texto, cx + 1.5, cy + 1)
  g.restore()
}

export function qrcode(g, qr, cx, cy, lado, alfa = 1) {
  if (alfa <= 0.002) return
  g.save()
  g.globalAlpha *= alfa
  g.shadowColor = 'rgba(80,150,255,.7)'
  g.shadowBlur = 60
  caixa(g, cx - lado / 2, cy - lado / 2, lado, lado, lado * 0.07)
  g.fillStyle = '#ffffff'
  g.fill()
  g.shadowBlur = 0
  const n = qr.linhas.length
  const m = lado / (n + 8)
  const x0 = cx - (m * n) / 2
  const y0 = cy - (m * n) / 2
  g.fillStyle = '#061233'
  for (let l = 0; l < n; l++)
    for (let c = 0; c < n; c++) if (qr.linhas[l][c] === '1') g.fillRect(x0 + c * m, y0 + l * m, m + 0.6, m + 0.6)
  g.restore()
}
