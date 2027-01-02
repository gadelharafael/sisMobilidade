// Reels em formato UGC (1080 × 1920): o Professor, personagem em 3D, "grava" como num vídeo de
// celular e dá a aula em três partes (raio-X, montar o treino e as modalidades), com legenda palavra
// por palavra, cortes secos, adesivos, a lousa que se escreve e as telas do app
// (node captura.mjs ugc, com corpo simulado e dados de exemplo).
import { caixa, carregarFontes, celular, destaque, entra, escrever, fundo, imagem, limitar, marca, mistura, por, qrcode, suave } from './comum.js'
import { boneco } from './professor.js'
import { envelope, gravar, salvar } from './professor-gravacao.js'
import { trilha } from './professor-som.js'
import { FALAS, NA_LEGENDA } from './professor-roteiro.js'

const W = 1080
const H = 1920
const DUR = 60
/** Tempo mínimo do quadro final, com o QR. */
const FINAL = 4
const ENDERECO = 'gadelharafael.github.io/sisMobilidade'
const ORDEM = Object.keys(FALAS)
/** Respiro antes de cada fala; nas trocas de cena sobra um pouco mais. */
const PAUSA = { gancho: 0.45, prazer: 0.25, raiox: 0.35, nota: 0.1, vixe: 0.3, treino: 0.35, semana: 0.4, troca: 0.25, pouquinho: 0.55, modos: 0.4, boletim: 0.25, tempo: 0.35, chama: 0.4, manda: 0.3 }
const TROCAS = ['raiox', 'treino', 'semana', 'modos', 'tempo', 'chama']
const GIZ = 'rgba(236,246,240,.92)'
const GIZ_AMARELO = '#ffd86b'
const GIZ_AZUL = '#9fe4ff'
const AMBAR = '#ffc04d'

const acaso = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
/** Entrada que passa um pouco do ponto e volta. */
const volta = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2

/* ---------- a voz: cortes secos e a hora de cada palavra ---------- */

/** Cortes secos: encurta as pausas longas da voz e ajusta o instante de cada palavra. */
function cortar(contexto, b, marcas) {
  const d = b.getChannelData(0)
  const sr = b.sampleRate
  const trechos = []
  let i = 0
  while (i < d.length) {
    while (i < d.length && Math.abs(d[i]) < 0.012) i++
    if (i >= d.length) break
    const ini = i
    let ultimo = i
    while (i < d.length && i - ultimo < sr * 0.22) {
      if (Math.abs(d[i]) >= 0.012) ultimo = i
      i++
    }
    trechos.push([Math.max(0, ini - Math.round(sr * 0.06)), Math.min(d.length, ultimo + Math.round(sr * 0.2))])
  }
  const total = trechos.reduce((s, [a, z]) => s + z - a, 0)
  const novo = contexto.createBuffer(1, total, sr)
  const saida = novo.getChannelData(0)
  const mapa = []
  let o = 0
  for (const [a, z] of trechos) {
    saida.set(d.subarray(a, z), o)
    mapa.push([a / sr, z / sr, o / sr])
    o += z - a
  }
  const novoTempo = (x) => {
    for (const [a, z, n] of mapa) {
      if (x < a) return n
      if (x < z) return n + x - a
    }
    return total / sr
  }
  return { buffer: novo, palavras: marcas.map(([x]) => novoTempo(x)) }
}

/** Legendas curtas: corta na pontuação, em três palavras ou quando a linha enche. */
function paginasDa(texto, horas, em, fim) {
  const palavras = texto.split(/\s+/).map((p, i) => ({ texto: p, de: em + (horas[i] ?? horas.at(-1) ?? 0) }))
  for (const [dito, escrito] of Object.entries(NA_LEGENDA)) {
    const partes = dito.split(' ')
    for (let i = 0; i + partes.length <= palavras.length; i++) {
      if (partes.every((p, k) => palavras[i + k].texto === p)) palavras.splice(i, partes.length, { texto: escrito, de: palavras[i].de })
    }
  }
  const paginas = []
  let atual = []
  for (const p of palavras) {
    atual.push(p)
    const letras = atual.reduce((s, x) => s + x.texto.length + 1, -1)
    if (/[.!?,:]$/.test(p.texto) || letras >= 15 || atual.length === 3) {
      paginas.push({ palavras: atual, de: atual[0].de })
      atual = []
    }
  }
  if (atual.length) paginas.push({ palavras: atual, de: atual[0].de })
  paginas.forEach((p, i) => (p.ate = paginas[i + 1]?.de ?? fim + 0.25))
  return paginas
}

function linhaDoTempo(duracoes) {
  const falado = ORDEM.reduce((s, id) => s + duracoes[id] + (PAUSA[id] ?? 0), 0)
  // Nas trocas de cena sobra um respiro curto; o resto fica para o QR no fim.
  const sobra = Math.min(0.45, Math.max(0, DUR - FINAL - falado) / TROCAS.length)
  const em = {}
  let t = 0
  for (const id of ORDEM) {
    t += (PAUSA[id] ?? 0) + (TROCAS.includes(id) ? sobra : 0)
    em[id] = t
    t += duracoes[id]
  }
  return em
}

/* ---------- a sala de aula na academia ---------- */

const LOUSA = { x: 70, y: 330, w: 940, h: 850 }

function sala() {
  const c = new OffscreenCanvas(W + 200, H + 200)
  const g = c.getContext('2d')
  g.translate(100, 100)
  const parede = g.createLinearGradient(0, -100, 0, 1500)
  parede.addColorStop(0, '#1b2f5e')
  parede.addColorStop(1, '#32588c')
  g.fillStyle = parede
  g.fillRect(-100, -100, W + 200, 1650)
  // Janela com a luz da manhã.
  const ceu = g.createLinearGradient(-100, 180, 60, 900)
  ceu.addColorStop(0, '#d9f1ff')
  ceu.addColorStop(1, '#ffe7b8')
  g.fillStyle = ceu
  caixa(g, -140, 190, 190, 760, 18)
  g.fill()
  g.strokeStyle = '#f4f7ff'
  g.lineWidth = 14
  g.stroke()
  g.beginPath()
  g.moveTo(-140, 560)
  g.lineTo(50, 560)
  g.stroke()
  const luz = g.createRadialGradient(-40, 500, 0, -40, 500, 900)
  luz.addColorStop(0, 'rgba(255,236,190,.35)')
  luz.addColorStop(1, 'rgba(255,236,190,0)')
  g.fillStyle = luz
  g.fillRect(-100, -100, W + 200, 1700)
  // Relógio.
  g.fillStyle = '#f2f6ff'
  g.beginPath()
  g.arc(955, 215, 62, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = AMBAR
  g.lineWidth = 12
  g.stroke()
  g.strokeStyle = '#13203f'
  g.lineWidth = 8
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(955, 215)
  g.lineTo(955, 178)
  g.moveTo(955, 215)
  g.lineTo(980, 228)
  g.stroke()
  // Chão de madeira.
  g.fillStyle = '#a87449'
  g.fillRect(-100, 1480, W + 200, 600)
  g.strokeStyle = '#7c5232'
  g.lineWidth = 5
  for (let y = 1480; y < H + 100; y += 62) {
    g.beginPath()
    g.moveTo(-100, y)
    g.lineTo(W + 100, y)
    g.stroke()
    for (let x = -100 + ((y / 62) % 3) * 140; x < W + 100; x += 420) {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x, y + 62)
      g.stroke()
    }
  }
  g.fillStyle = 'rgba(10,20,45,.25)'
  g.fillRect(-100, 1480, W + 200, 26)
  // Estante de halteres à direita.
  g.fillStyle = '#24304f'
  g.fillRect(900, 1300, 240, 22)
  g.fillRect(900, 1420, 240, 22)
  g.fillRect(915, 1300, 18, 190)
  g.fillRect(1100, 1300, 18, 190)
  const halter = (x, y, r, cor) => {
    g.fillStyle = '#9aa7c2'
    g.fillRect(x - 34, y - 6, 68, 12)
    g.fillStyle = cor
    for (const dx of [-40, 40]) {
      caixa(g, x + dx - 14, y - r, 28, 2 * r, 9)
      g.fill()
    }
  }
  halter(960, 1270, 28, '#3b82f6')
  halter(1070, 1272, 26, '#e39b12')
  halter(990, 1392, 30, '#35d6a0')
  // Colchonete enrolado e planta à esquerda.
  g.fillStyle = '#7c4dd8'
  g.save()
  g.translate(70, 1360)
  g.rotate(-0.16)
  caixa(g, -40, -150, 80, 310, 40)
  g.fill()
  g.fillStyle = '#9b74ee'
  g.beginPath()
  g.ellipse(0, -140, 40, 18, 0, 0, Math.PI * 2)
  g.fill()
  g.restore()
  g.fillStyle = '#c96b3c'
  caixa(g, 150, 1390, 90, 100, 14)
  g.fill()
  g.fillStyle = '#2f9a62'
  for (let i = 0; i < 11; i++) {
    g.beginPath()
    g.ellipse(195 + (acaso(i) - 0.5) * 100, 1350 - acaso(i + 3) * 90, 20, 44, (acaso(i + 7) - 0.5) * 1.8, 0, Math.PI * 2)
    g.fill()
  }
  // Fundo desfocado, como na câmera do celular.
  const borrado = new OffscreenCanvas(c.width, c.height)
  const b = borrado.getContext('2d')
  b.filter = 'blur(5px)'
  b.drawImage(c, 0, 0)
  return borrado
}

/** A lousa, nítida: moldura de madeira, quadro verde, apagado e apoio do giz. */
function quadroNegro() {
  const c = new OffscreenCanvas(W, H)
  const g = c.getContext('2d')
  const { x, y, w, h } = LOUSA
  g.shadowColor = 'rgba(0,8,24,.5)'
  g.shadowBlur = 36
  g.shadowOffsetY = 14
  caixa(g, x - 24, y - 24, w + 48, h + 48, 22)
  g.fillStyle = '#9a6a42'
  g.fill()
  g.shadowColor = 'transparent'
  const verde = g.createLinearGradient(x, y, x + w, y + h)
  verde.addColorStop(0, '#23513f')
  verde.addColorStop(1, '#163a2e')
  caixa(g, x, y, w, h, 8)
  g.fillStyle = verde
  g.fill()
  // Marcas de apagador.
  for (let i = 0; i < 9; i++) {
    const cx = x + 80 + acaso(i) * (w - 160)
    const cy = y + 80 + acaso(i + 20) * (h - 160)
    const r = g.createRadialGradient(cx, cy, 0, cx, cy, 170)
    r.addColorStop(0, 'rgba(235,245,240,.07)')
    r.addColorStop(1, 'rgba(235,245,240,0)')
    g.fillStyle = r
    g.fillRect(x, y, w, h)
  }
  g.fillStyle = '#7e5433'
  g.fillRect(x - 24, y + h + 20, w + 48, 20)
  g.fillStyle = '#f4f7ff'
  g.fillRect(x + 120, y + h + 10, 70, 12)
  g.fillStyle = GIZ_AMARELO
  g.fillRect(x + 220, y + h + 10, 56, 12)
  return c
}

/* ---------- o giz ---------- */

/** Um risco de giz pela linha de pontos, até a fração p do comprimento. */
function risco(g, pontos, p, { cor = GIZ, largura = 7 } = {}) {
  if (p <= 0) return
  const comp = []
  let total = 0
  for (let i = 1; i < pontos.length; i++) {
    total += Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1])
    comp.push(total)
  }
  const ate = total * limitar(p)
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.lineWidth = largura
  g.strokeStyle = cor
  g.beginPath()
  g.moveTo(...pontos[0])
  for (let i = 1; i < pontos.length; i++) {
    if (comp[i - 1] <= ate) {
      g.lineTo(...pontos[i])
      continue
    }
    const ini = i > 1 ? comp[i - 2] : 0
    const k = (ate - ini) / (comp[i - 1] - ini || 1)
    if (k > 0) g.lineTo(mistura(pontos[i - 1][0], pontos[i][0], k), mistura(pontos[i - 1][1], pontos[i][1], k))
    break
  }
  g.stroke()
  g.globalAlpha *= 0.35
  g.lineWidth = largura * 0.4
  g.translate(3, 2.5)
  g.stroke()
  g.restore()
}

const arco = (cx, cy, r, de = 0, ate = Math.PI * 2, n = 32) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(de + ((ate - de) * i) / n), cy + r * Math.sin(de + ((ate - de) * i) / n)])

/** Texto de giz que aparece da esquerda para a direita. */
function letreiro(g, texto, x, y, p, { tam = 48, cor = GIZ, alinhar = 'center', largura = 260 } = {}) {
  if (p <= 0) return
  g.save()
  let t = tam
  g.font = `700 ${t}px "Segoe Print"`
  while (t > 20 && g.measureText(texto).width > largura) g.font = `700 ${--t}px "Segoe Print"`
  const w = g.measureText(texto).width
  const x0 = alinhar === 'center' ? x - w / 2 : x
  g.beginPath()
  g.rect(x0 - 8, y - t * 1.1, (w + 24) * limitar(p), t * 1.8)
  g.clip()
  g.fillStyle = cor
  g.fillText(texto, x0, y)
  g.restore()
}

/** O que está escrito na lousa em cada momento; q(atraso, duração) diz quanto de cada risco já saiu. */
const PAGINAS = {
  camarao(g, q) {
    // Um boneco de lado, com a cabeça lá na frente e o celular na mão.
    risco(g, arco(262, 590, 44), q(0, 0.35))
    risco(g, [[232, 625], [206, 652], [178, 670]], q(0.3, 0.2))
    risco(g, [[178, 670], [138, 702], [120, 756], [124, 820], [148, 884]], q(0.45, 0.3))
    risco(g, [[152, 704], [196, 790], [262, 758]], q(0.75, 0.25))
    risco(g, [[254, 722], [282, 718], [290, 766], [262, 770], [254, 722]], q(0.95, 0.25), { cor: GIZ_AZUL, largura: 6 })
    risco(g, [[148, 884], [182, 976], [150, 1070], [204, 1072]], q(0.9, 0.3))
    risco(g, [[148, 884], [124, 978], [106, 1072], [158, 1074]], q(1.05, 0.3))
    for (let y = 552; y < 1080; y += 46) risco(g, [[136, y], [136, y + 24]], q(1.2 + (y - 552) / 1400, 0.1), { cor: GIZ_AMARELO, largura: 4 })
    risco(g, arco(136, 690, 74, -Math.PI / 2, -0.35, 14), q(1.7, 0.25), { cor: GIZ_AMARELO, largura: 5 })
    letreiro(g, '25°', 178, 598, q(1.85, 0.25), { tam: 38, cor: GIZ_AMARELO, largura: 64 })
    letreiro(g, 'postura', 897, 590, q(0.6, 0.5), { tam: 50, largura: 200 })
    letreiro(g, 'de', 897, 664, q(1.05, 0.25), { tam: 50 })
    letreiro(g, 'camarão?', 897, 742, q(1.25, 0.5), { tam: 50, cor: GIZ_AMARELO, largura: 200 })
    risco(g, [[808, 766], [866, 774], [928, 764], [988, 770]], q(1.75, 0.25), { cor: GIZ_AMARELO })
  },
  aulas(g, q) {
    letreiro(g, 'Aula de hoje:', 232, 520, q(0, 0.5), { tam: 38, cor: GIZ_AMARELO, largura: 240 })
    ;['1. raio-X', '2. treino', '3. tudo!'].forEach((l, i) => letreiro(g, l, 218, 620 + i * 96, q(0.4 + i * 0.35, 0.4), { tam: 44, largura: 220 }))
    // O símbolo do app, de giz.
    risco(g, arco(896, 576, 30), q(0.5, 0.3), { cor: GIZ_AZUL })
    risco(g, [[820, 632], [896, 642], [972, 632]], q(0.8, 0.25), { cor: GIZ_AZUL, largura: 9 })
    risco(g, [[896, 642], [896, 720], [870, 800]], q(1.0, 0.25), { cor: GIZ_AZUL, largura: 9 })
    risco(g, [[896, 720], [922, 800]], q(1.2, 0.2), { cor: GIZ_AZUL, largura: 9 })
    letreiro(g, 'sis', 896, 882, q(1.3, 0.25), { tam: 44, cor: GIZ_AZUL })
    letreiro(g, 'Mobilidade', 896, 944, q(1.5, 0.5), { tam: 34, largura: 184 })
  },
  licao(g, q) {
    letreiro(g, 'Lição de casa:', 540, 640, q(0, 0.45), { tam: 84, cor: GIZ_AMARELO, largura: 820 })
    letreiro(g, 'treinar hoje ✓', 540, 770, q(0.45, 0.4), { tam: 68, largura: 820 })
  },
  tempo(g, q) {
    letreiro(g, 'treino:', 196, 590, q(0, 0.3), { tam: 46 })
    letreiro(g, '15 min', 196, 690, q(0.25, 0.4), { tam: 62, cor: GIZ_AMARELO })
    risco(g, arco(196, 670, 118, -2.4, 4.1, 40).map(([x, y]) => [x, 670 + (y - 670) * 0.62]), q(0.6, 0.45), { cor: GIZ_AMARELO })
    risco(g, arco(875, 660, 78), q(0.5, 0.45))
    risco(g, [[875, 612], [875, 660], [908, 676]], q(0.9, 0.25))
    letreiro(g, 'filme?', 875, 830, q(1.1, 0.4), { tam: 52, cor: GIZ_AZUL })
  },
}

/* ---------- adesivos, legenda e o celular ---------- */

function adesivo(g, linhas, x, y, p, { tam = 44, fundo: cor1 = '#ffffff', cor = '#07142e', giro = 0, borda = null } = {}) {
  if (p <= 0.002) return
  g.save()
  g.translate(x, y)
  g.rotate(giro)
  const k = p < 1 ? Math.max(0.01, volta(p)) : 1
  g.scale(k, k)
  g.font = `800 ${tam}px Jakarta, "Segoe UI Emoji"`
  const w = Math.max(...linhas.map((l) => g.measureText(l).width)) + tam * 1.3
  const h = linhas.length * tam * 1.28 + tam * 0.6
  g.shadowColor = 'rgba(0,10,30,.45)'
  g.shadowBlur = 28
  g.shadowOffsetY = 9
  caixa(g, -w / 2, -h / 2, w, h, tam * 0.55)
  g.fillStyle = cor1
  g.fill()
  g.shadowColor = 'transparent'
  if (borda) {
    g.lineWidth = 5
    g.strokeStyle = borda
    g.stroke()
  }
  g.fillStyle = cor
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  linhas.forEach((l, i) => g.fillText(l, 0, -h / 2 + tam * 0.94 + i * tam * 1.28))
  g.restore()
}

function legenda(g, pagina, t, y) {
  const tam = 76
  g.save()
  g.font = `800 ${tam}px Jakarta, "Segoe UI Emoji"`
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.lineJoin = 'round'
  const espaco = g.measureText(' ').width * 1.15 + 12
  const larguras = pagina.palavras.map((p) => g.measureText(p.texto).width)
  const total = larguras.reduce((a, b) => a + b, 0) + espaco * (larguras.length - 1)
  const k = Math.min(1, 960 / total) * (0.86 + 0.14 * limitar((t - pagina.de) / 0.1))
  g.translate(540, y)
  g.scale(k, k)
  const atual = pagina.palavras.findLastIndex((p) => p.de <= t + 0.03)
  let x = -total / 2
  pagina.palavras.forEach((p, i) => {
    const w = larguras[i]
    g.save()
    g.translate(x + w / 2, 0)
    if (i === atual) g.scale(1.09, 1.09)
    g.lineWidth = 19
    g.strokeStyle = '#050d22'
    g.strokeText(p.texto, 0, 0)
    g.fillStyle = i === atual ? AMBAR : '#ffffff'
    g.fillText(p.texto, 0, 0)
    g.restore()
    x += w + espaco
  })
  g.restore()
}

/* ---------- o vídeo ---------- */

function criarVideo(m) {
  const { icone, qr, logo, medidas, telas, palavras, duracoes, envelopes } = m
  const em = linhaDoTempo(duracoes)
  const fim = (id) => em[id] + duracoes[id]
  /** O instante em que a palavra "i" da fala começa. */
  const palavra = (id, i) => em[id] + palavras[id][i]
  const paginas = ORDEM.flatMap((id) => paginasDa(FALAS[id], palavras[id], em[id], fim(id)))

  const cenas = [
    [0, 'ola'],
    [em.raiox - 0.25, 'raiox'],
    [em.treino - 0.25, 'treino'],
    [em.semana - 0.25, 'semana'],
    [em.modos - 0.25, 'modos'],
    [em.tempo - 0.25, 'tempo'],
    [em.chama - 0.25, 'chama'],
  ]
  const inicioDe = Object.fromEntries(cenas.map(([de, n]) => [n, de]))
  const fimDe = Object.fromEntries(cenas.map(([, n], i) => [n, cenas[i + 1]?.[0] ?? DUR]))

  /** Quando os óculos escorregam para o nariz (e voltam): as horas engraçadas. */
  const escorregoes = [
    [palavra('gancho', 5), em.prazer + 0.15],
    [em.vixe - 0.02, fim('vixe') + 0.25],
    [palavra('pouquinho', 2), fim('pouquinho') + 0.3],
    [palavra('tempo', 6), fim('tempo') + 0.3],
  ]
  const oculosEm = (t) => Math.max(0, ...escorregoes.map(([de, ate]) => entra(t, de, 0.18) * (1 - entra(t, ate, 0.18))))

  const toques = {
    ligar: palavra('raiox', 6),
    'form-0': palavra('nota', 10) + 99,
    'form-1': palavra('treino', 6),
    'form-2': palavra('treino', 8),
    'form-3': palavra('treino', 10),
    'form-4': palavra('treino', 15),
    montar: fim('treino') - 0.12,
    hoje: em.troca - 0.12,
    trocado: palavra('troca', 7),
  }

  // O ícone do app com os cantos arredondados, como na tela inicial do celular.
  const selo = new OffscreenCanvas(256, 256)
  const s = selo.getContext('2d')
  caixa(s, 0, 0, 256, 256, 60)
  s.clip()
  s.drawImage(icone, 0, 0, 256, 256)

  const ambiente = sala()
  const lousa = quadroNegro()
  const app = fundo(W, H)
  const aparelho = Object.fromEntries(Object.entries(telas).map(([nome, img]) => [nome, celular(img, 540)]))

  const amplitude = (t) => {
    const id = ORDEM.find((i) => t >= em[i] && t < fim(i))
    return id ? (envelopes[id][Math.floor((t - em[id]) * 30)] ?? 0) : 0
  }

  /** O Professor, com a boca no ritmo da voz, piscando, olhando e mexendo a cabeça. */
  function professor(g, t, x, y, escala, estado = {}) {
    const voz = (amplitude(t) + amplitude(t - 1 / 30)) / 2
    g.save()
    g.translate(x + 5 * Math.sin(t * 1.1), y - 12 * voz + 4 * Math.sin(t * 2.1))
    g.rotate(0.012 * Math.sin(t * 1.7) + 0.006 * Math.sin(t * 3.1))
    g.scale(escala, escala)
    boneco(g, {
      boca: limitar((voz - 0.1) * 1.6),
      largura: 1 + voz * 0.5 * (acaso(Math.floor(t * 9)) - 0.5),
      piscada: t % 3.1 < 0.12 || (t + 1.2) % 4.7 < 0.11 ? 1 : 0,
      sobrancelha: voz * 0.35,
      giro: [0.1 * Math.sin(t * 0.9) + 0.05 * voz * Math.sin(t * 5.3), 0.03 * Math.sin(t * 1.3) - 0.035 * voz, 0.035 * Math.sin(t * 0.7)],
      olhar: [0.3 * Math.sin(t * 0.41), 0.12 * Math.sin(t * 0.57)],
      oculos: oculosEm(t),
      logo,
      ...estado,
    })
    g.restore()
  }

  /** A tremidinha de quem segura o celular. */
  function naMao(g, t, zoom, cx, cy, desenhar) {
    g.save()
    g.translate(cx, cy)
    g.rotate(0.005 * Math.sin(t * 1.3) + 0.003 * Math.sin(t * 3.7))
    g.scale(zoom, zoom)
    g.translate(-cx + 6 * Math.sin(t * 1.9) + 3 * Math.sin(t * 4.7), -cy + 5 * Math.sin(t * 2.3 + 1) + 2 * Math.sin(t * 5.1))
    desenhar()
    g.restore()
  }

  /** A sala com a lousa e o que já foi escrito nela. */
  function aula(g, t, pagina, desde) {
    g.drawImage(ambiente, -100, -100)
    g.drawImage(lousa, 0, 0)
    if (pagina) PAGINAS[pagina](g, (atraso, dur) => limitar((t - desde - atraso) / dur))
  }

  /** O celular com as telas do app; devolve a posição de um ponto da tela no vídeo. */
  function telefone(g, t, lista, entrada) {
    const p = entra(t, entrada, 0.3)
    const [de, nome] = lista.findLast(([d]) => t >= d) ?? lista[0]
    const peca = aparelho[nome]
    const cy = 1010 + (1 - volta(p)) * 260
    por(g, peca, 590, cy, { alfa: limitar(p * 2), giro: 0.01 * Math.sin(t * 1.4), escala: 1 + 0.018 * (1 - limitar((t - de) / 0.18)) * (de > entrada ? 1 : 0) })
    const ox = 590 - peca.canvas.width / 2 + 100 + peca.borda
    const oy = cy - peca.canvas.height / 2 + 100 + peca.borda + peca.barra
    const ponto = (fx, fy) => [ox + fx * peca.tela, oy + fy * peca.altImg]
    return { nome, ponto }
  }

  /** A marca do toque: um círculo que chega e aperta o botão (sem dedo). */
  function toque(g, t, [bx, by], quando) {
    const a = limitar((t - (quando - 0.6)) / 0.5)
    if (a <= 0 || t > quando + 0.3) return
    const chega = suave(a)
    const aperta = t > quando && t < quando + 0.16 ? 0.76 : 1
    g.save()
    g.globalAlpha = chega * (1 - limitar((t - quando - 0.16) / 0.14))
    if (t >= quando) {
      const p = limitar((t - quando) / 0.3)
      g.lineWidth = 7
      g.strokeStyle = `rgba(255,192,77,${1 - p})`
      g.beginPath()
      g.arc(bx, by, 40 + p * 70, 0, Math.PI * 2)
      g.stroke()
    }
    g.beginPath()
    g.arc(bx + (1 - chega) * 60, by + (1 - chega) * 84, 36 * aperta, 0, Math.PI * 2)
    g.fillStyle = 'rgba(255,255,255,.62)'
    g.fill()
    g.lineWidth = 7
    g.strokeStyle = AMBAR
    g.stroke()
    g.restore()
  }

  function toqueEm(g, t, tela, nome, comTela) {
    if (tela.nome === comTela) toque(g, t, tela.ponto(medidas[nome][0], medidas[nome][1]), toques[nome])
  }

  /** Contorno brilhando em volta de um pedaço da tela, entre "de" e "ate". */
  function marcar(g, t, tela, nome, de, ate, cor = AMBAR) {
    const p = entra(t, de, 0.25) * (1 - entra(t, ate, 0.2))
    if (p <= 0.002) return
    const [cx, cy, w, h] = medidas[nome]
    destaque(g, tela.ponto(cx - w / 2, cy - h / 2), tela.ponto(cx + w / 2, cy + h / 2), cor, p, t)
  }

  /** Cabeçalho da aula e o Professor pequeno no canto, explicando. */
  function moldura(g, t, titulo, cena, estado = {}) {
    adesivo(g, [titulo], 540, 226, entra(t, inicioDe[cena] + 0.05, 0.3), { tam: 40, fundo: AMBAR, cor: '#1d1303', giro: -0.012 })
    professor(g, t, 170, 1492, 0.42, { gesto: 'explica', gestoP: entra(t, inicioDe[cena] + 0.15, 0.35), aceno: t * 5, sorriso: 0.7, ...estado })
  }

  function cenaOla(g, t) {
    const apresenta = t >= em.prazer - 0.1
    const zoom = apresenta ? 1.11 : t >= palavra('gancho', 5) ? 1.1 : 1.01
    naMao(g, t, zoom, 540, 900, () => {
      aula(g, t, apresenta ? 'aulas' : 'camarao', apresenta ? em.prazer - 0.1 : 0.35)
      professor(g, t, 540, 950, 1.05, apresenta
        ? { selfie: true, gesto: 'aceno', gestoP: entra(t, em.prazer, 0.35) * (1 - entra(t, em.prazer + 2.2, 0.4)), aceno: Math.sin(t * 11) * 0.22, sobrancelha: 0.45, sorriso: 0.95 }
        : { selfie: true, sobrancelha: t < 1.6 ? 1 : 0.6, sorriso: 0.25, giro: [0.06 * Math.sin(t * 2), -0.04, t >= palavra('gancho', 6) ? 0.11 * entra(t, palavra('gancho', 6), 0.3) : 0] })
    })
    // O apito do começo.
    if (t < 0.75) adesivo(g, ['PRIIIII! 📢'], 800, 1420, entra(t, 0.02, 0.2), { tam: 54, fundo: AMBAR, cor: '#1d1303', giro: 0.08 })
    if (!apresenta) adesivo(g, ['POV: o Professor viu', 'a sua postura 🦐'], 540, 320, entra(t, 0.5, 0.35), { tam: 48, giro: -0.025 })
    else adesivo(g, ['Professor 👨‍🏫', 'do sisMobilidade'], 540, 320, entra(t, em.prazer, 0.35), { tam: 48, fundo: '#1f5fd6', cor: '#ffffff', giro: 0.025, borda: '#bcd6ff' })
  }

  function cenaRaiox(g, t) {
    g.drawImage(app, 0, 0)
    const tela = telefone(g, t, [
      [inicioDe.raiox, 'raiox-inicio'],
      [palavra('raiox', 8) - 0.1, 'raiox-frente'],
      [palavra('raiox', 11) - 0.1, 'raiox-lado'],
      [palavra('nota', 0) - 0.05, 'raiox'],
    ], inicioDe.raiox)
    toqueEm(g, t, tela, 'ligar', 'raiox-inicio')
    if (tela.nome === 'raiox') {
      marcar(g, t, tela, 'nota', palavra('nota', 4), palavra('nota', 10) - 0.2)
      marcar(g, t, tela, 'achado', palavra('nota', 10) - 0.05, fimDe.raiox, '#ff6f8f')
    }
    adesivo(g, ['🔒 a foto não vai pra nuvem'], 600, 1440, entra(t, palavra('raiox', 9), 0.3) * (1 - entra(t, palavra('nota', 0) - 0.2, 0.15)), { tam: 34, giro: -0.03 })
    adesivo(g, ['📊 a nota da postura'], 760, 690, entra(t, palavra('nota', 4) + 0.1, 0.3) * (1 - entra(t, palavra('nota', 10) - 0.25, 0.15)), { tam: 34, giro: 0.05 })
    adesivo(g, ['olha o camarão aí! 🦐'], 640, 1335, entra(t, em.vixe, 0.3), { tam: 46, fundo: '#ff6f8f', cor: '#22040c', giro: -0.05 })
    const susto = t >= em.vixe - 0.05
    moldura(g, t, '📚 AULA 1 · RAIO-X COM IA', 'raiox', susto ? { sobrancelha: 1, sorriso: 0.15, giro: [0.12, -0.04, 0.12] } : {})
  }

  function cenaTreino(g, t) {
    g.drawImage(app, 0, 0)
    const tela = telefone(g, t, [
      [inicioDe.treino, 'form-0'],
      [toques['form-1'] + 0.08, 'form-1'],
      [toques['form-2'] + 0.08, 'form-2'],
      [toques['form-3'] + 0.08, 'form-3'],
      [toques['form-4'] + 0.08, 'form-4'],
    ], inicioDe.treino)
    toqueEm(g, t, tela, 'form-1', 'form-0')
    toqueEm(g, t, tela, 'form-2', 'form-1')
    toqueEm(g, t, tela, 'form-3', 'form-2')
    toqueEm(g, t, tela, 'form-4', 'form-3')
    toqueEm(g, t, tela, 'montar', 'form-4')
    const resp = [['🎯 objetivo', palavra('treino', 6)], ['📅 dias', palavra('treino', 8)], ['⏱️ tempo', palavra('treino', 10)], ['🏠 local', palavra('treino', 15)]]
    resp.forEach(([texto, de], i) => adesivo(g, [texto], 165, 640 + i * 108, entra(t, de, 0.3), { tam: 34, giro: i % 2 ? 0.04 : -0.04 }))
    moldura(g, t, '📚 AULA 2 · MONTAR O TREINO', 'treino')
  }

  function cenaSemana(g, t) {
    g.drawImage(app, 0, 0)
    const tela = telefone(g, t, [
      [inicioDe.semana, 'semana'],
      [toques.hoje + 0.1, 'dia'],
      [toques.trocado + 0.12, 'trocado'],
    ], inicioDe.semana)
    if (tela.nome === 'semana') marcar(g, t, tela, 'ajuste', palavra('semana', 6), toques.hoje - 0.3)
    if (tela.nome === 'dia') marcar(g, t, tela, 'bloco', toques.hoje + 0.3, palavra('troca', 5) - 0.1, '#35d6a0')
    toqueEm(g, t, tela, 'hoje', 'semana')
    toqueEm(g, t, tela, 'trocado', 'dia')
    const some = 1 - entra(t, toques.hoje - 0.1, 0.15)
    adesivo(g, ['🗓️ o mês inteiro!'], 640, 1432, entra(t, palavra('semana', 3), 0.3) * some, { tam: 38, giro: 0.035 })
    adesivo(g, ['✅ ajustado pelo seu raio-X'], 590, 1338, entra(t, palavra('semana', 6), 0.3) * some, { tam: 36, fundo: AMBAR, cor: '#1d1303', giro: -0.025 })
    adesivo(g, ['✅ já com correção de postura'], 590, 690, entra(t, toques.hoje + 0.35, 0.3) * (1 - entra(t, palavra('troca', 5) - 0.15, 0.15)), { tam: 34, fundo: '#35d6a0', cor: '#04261a', giro: -0.03 })
    adesivo(g, ['✨ treino novo!'], 780, 560, entra(t, toques.trocado + 0.2, 0.3), { tam: 40, fundo: '#35d6a0', cor: '#04261a', giro: 0.06 })
    adesivo(g, ['😢'], 320, 1330, entra(t, palavra('pouquinho', 1), 0.3), { tam: 64, giro: -0.12 })
    const triste = t >= em.pouquinho - 0.6
    moldura(g, t, '📚 AULA 2 · MONTAR O TREINO', 'semana', triste ? { gesto: null, sorriso: 0, sobrancelha: 1, giro: [-0.08, -0.08, -0.14], olhar: [0.6, -0.5] } : {})
  }

  const MODOS = [['calistenia', 'Calistenia', 2], ['academia', 'Academia', 3], ['yoga', 'Yoga', 4], ['respiracao', 'Respiração', 5], ['corrida', 'Corrida', 6], ['bike', 'Bike', 8]]

  function cenaModos(g, t) {
    g.drawImage(app, 0, 0)
    const tela = telefone(g, t, [
      [inicioDe.modos, 'inicio'],
      ...MODOS.map(([nome, , i]) => [palavra('modos', i) - 0.06, nome]),
      [em.boletim - 0.05, 'evolucao'],
    ], inicioDe.modos)
    MODOS.forEach(([, texto, i], k) => adesivo(g, [`✅ ${texto}`], 172, 520 + k * 104, entra(t, palavra('modos', i) - 0.04, 0.28), { tam: 32, giro: k % 2 ? 0.035 : -0.035 }))
    if (tela.nome === 'evolucao') adesivo(g, ['📈 o seu boletim'], 760, 1010, entra(t, palavra('boletim', 2) - 0.1, 0.3), { tam: 40, fundo: '#35d6a0', cor: '#04261a', giro: 0.05 })
    moldura(g, t, '📚 AULA 3 · TUDO NUM APP', 'modos', { sorriso: 0.9 })
  }

  function cenaTempo(g, t) {
    const zoom = t >= palavra('tempo', 6) ? 1.15 : 1.03
    naMao(g, t, zoom, 540, 900, () => {
      aula(g, t, 'tempo', inicioDe.tempo + 0.15)
      professor(g, t, 540, 950, 1.05, { selfie: true, gesto: 'explica', gestoP: entra(t, inicioDe.tempo + 0.1, 0.3) * (1 - entra(t, palavra('tempo', 5), 0.3)), aceno: t * 6, sobrancelha: t >= palavra('tempo', 6) ? 0.95 : 0.45, sorriso: 0.75 })
    })
    adesivo(g, ['⏱️ 15 min de treino'], 540, 320, entra(t, palavra('tempo', 2), 0.3), { tam: 46, fundo: AMBAR, cor: '#1d1303', giro: -0.03 })
    adesivo(g, ['🍿 15 min escolhendo filme'], 540, 1300, entra(t, palavra('tempo', 7), 0.3), { tam: 46, giro: 0.03 })
  }

  /** O cartão do QR, que fica até o fim. */
  function cartao(g, p) {
    if (p <= 0.002) return
    g.save()
    g.translate(540, 560)
    const k = p < 1 ? Math.max(0.01, volta(p)) : 1
    g.scale(k, k)
    g.translate(-540, -560)
    g.shadowColor = 'rgba(0,10,30,.55)'
    g.shadowBlur = 44
    caixa(g, 170, 220, 740, 700, 44)
    g.fillStyle = 'rgba(8,18,46,.97)'
    g.fill()
    g.shadowBlur = 0
    g.lineWidth = 4
    g.strokeStyle = 'rgba(92,157,255,.95)'
    g.stroke()
    escrever(g, 'Aponte a câmera e comece', 540, 296, { tam: 46, peso: 800, cor: AMBAR, largura: 680 })
    qrcode(g, qr, 540, 536, 410, 1)
    escrever(g, ENDERECO, 540, 802, { tam: 32, peso: 800, largura: 690 })
    marca(g, selo, 540, 866, 38)
    g.restore()
  }

  function cenaChama(g, t) {
    const parada = fim('manda') + 0.15
    naMao(g, t, 1.03, 540, 1100, () => {
      aula(g, t, 'licao', inicioDe.chama + 0.1)
      const adeus = t >= em.manda - 0.1
      professor(g, t, 540, 1478, 0.8, {
        gesto: adeus ? 'aceno' : 'explica',
        aceno: adeus ? Math.sin(t * 10) * 0.25 : t * 5,
        gestoP: entra(t, adeus ? em.manda - 0.1 : inicioDe.chama + 0.1, 0.3),
        sorriso: 1,
        sobrancelha: adeus ? 0.9 : amplitude(t) * 0.35,
      })
    })
    cartao(g, entra(t, palavra('chama', 3) - 0.1, 0.4))
    adesivo(g, ['💬 Dúvida? Chama no direct'], 540, 1150, entra(t, palavra('chama', 11), 0.35), { tam: 44, giro: -0.02 })
    adesivo(g, ['🔔 Comece hoje!'], 540, 1030, entra(t, parada, 0.35), { tam: 66, fundo: AMBAR, cor: '#1d1303', giro: -0.035 })
  }

  function quadro(g, t) {
    g.globalAlpha = 1
    const [de, cena] = cenas.findLast(([d]) => t >= d) ?? cenas[0]
    // Um tranco de zoom a cada corte.
    const tranco = 1 + 0.05 * (1 - limitar((t - de) / 0.22))
    g.save()
    g.translate(540, 960)
    g.scale(tranco, tranco)
    g.translate(-540, -960)
    if (cena === 'ola') cenaOla(g, t)
    else if (cena === 'raiox') cenaRaiox(g, t)
    else if (cena === 'treino') cenaTreino(g, t)
    else if (cena === 'semana') cenaSemana(g, t)
    else if (cena === 'modos') cenaModos(g, t)
    else if (cena === 'tempo') cenaTempo(g, t)
    else cenaChama(g, t)
    g.restore()

    const pagina = paginas.find((p) => t >= p.de - 0.02 && t < p.ate)
    const selfie = cena === 'ola' || cena === 'tempo'
    if (pagina && !(cena === 'chama' && t >= fim('manda') + 0.15)) legenda(g, pagina, t, selfie ? 1480 : cena === 'chama' ? 1010 : 340)

    // Aviso de que é personagem e exemplo.
    const aviso = 'Personagem animado · corpo e dados de exemplo'
    g.save()
    g.font = '700 25px Jakarta'
    const w = g.measureText(aviso).width + 36
    caixa(g, 540 - w / 2, 128, w, 44, 22)
    g.fillStyle = 'rgba(5,13,34,.62)'
    g.fill()
    escrever(g, aviso, 540, 159, { tam: 25, peso: 700 })
    g.restore()
  }

  function capa(g) {
    naMao(g, 0, 1.08, 540, 900, () => {
      aula(g, 10, 'camarao', 0)
      professor(g, 1.4, 540, 1010, 1.02, { boca: 0.45, sobrancelha: 1, sorriso: 0.9, gesto: 'aceno', aceno: 0.12, selfie: true, piscada: 0, oculos: 0.55, giro: [0.06, 0, -0.07], olhar: [0, 0] })
    })
    adesivo(g, ['Postura de', 'camarão? 🦐'], 540, 402, 1, { tam: 76, giro: -0.035 })
    adesivo(g, ['Aula rápida com o Professor 📚'], 540, 1465, 1, { tam: 50, fundo: AMBAR, cor: '#1d1303', giro: 0.022 })
    caixa(g, 290, 1532, 500, 100, 50)
    g.fillStyle = 'rgba(5,13,34,.88)'
    g.fill()
    marca(g, selo, 540, 1582, 50)
  }

  const plano = {
    falaEm: em,
    cortes: cenas.slice(1).map(([d]) => d),
    toques: Object.entries(toques).filter(([nome]) => nome !== 'form-0').map(([, t]) => t),
    apitos: [0.02],
    sinos: [fim('manda') + 0.08],
    boings: escorregoes.map(([de]) => de),
    acertos: [palavra('nota', 4), palavra('semana', 0)],
    giz: [[0.4, 2.3], [em.prazer - 0.1, em.prazer + 1.6], [inicioDe.tempo + 0.15, inicioDe.tempo + 1.6], [inicioDe.chama + 0.1, inicioDe.chama + 0.95]],
    pops: [0.5, em.prazer, palavra('raiox', 9), palavra('nota', 4) + 0.1, em.vixe, palavra('treino', 6), palavra('treino', 8), palavra('treino', 10), palavra('treino', 15), palavra('semana', 3), palavra('semana', 6), toques.trocado + 0.2, palavra('pouquinho', 1), ...MODOS.map(([, , i]) => palavra('modos', i)), palavra('boletim', 2), palavra('tempo', 2), palavra('tempo', 7), palavra('chama', 3) - 0.1, palavra('chama', 11)],
    musicaDe: em.prazer - 0.1,
    // O fundo segue até perto do fim, fechando num compasso inteiro (2,5 s), para o QR não ficar mudo.
    fim: em.prazer - 0.1 + Math.floor((DUR - 1.2 - (em.prazer - 0.1)) / 2.5) * 2.5,
  }

  return { quadro, capa, plano, em, fim }
}

/* ---------- gravação ---------- */

const NOMES = ['inicio', 'raiox-inicio', 'raiox-frente', 'raiox-lado', 'raiox', 'form-0', 'form-1', 'form-2', 'form-3', 'form-4', 'semana', 'dia', 'trocado', 'calistenia', 'academia', 'yoga', 'respiracao', 'corrida', 'bike', 'evolucao']

const pronto = (async () => {
  await carregarFontes()
  await document.fonts.load('40px "Segoe UI Emoji"', '🦐')
  await document.fonts.load('700 40px "Segoe Print"', 'Aula')
  const contexto = new OfflineAudioContext(1, 48000, 48000)
  const marcas = await (await fetch('voz-professor/palavras.json')).json()
  const falas = {}
  const palavras = {}
  for (const id of ORDEM) {
    if (marcas[id]?.length !== FALAS[id].split(/\s+/).length) throw new Error(`A fala "${id}" mudou: gere a voz de novo.`)
    const dados = await (await fetch(`voz-professor/${id}.wav`)).arrayBuffer()
    const cortada = cortar(contexto, await contexto.decodeAudioData(dados), marcas[id])
    falas[id] = cortada.buffer
    palavras[id] = cortada.palavras
  }
  const [icone, dados, medidas, ...imagens] = await Promise.all([
    imagem('icone.png'),
    fetch('professor.json').then((r) => r.json()),
    fetch('telas-ugc/medidas.json').then((r) => r.json()),
    ...NOMES.map((n) => imagem(`telas-ugc/${n}.png`)),
  ])
  return {
    icone,
    qr: dados.qr,
    logo: new Path2D(dados.logo),
    medidas,
    telas: Object.fromEntries(NOMES.map((n, i) => [n, imagens[i]])),
    falas,
    palavras,
    duracoes: Object.fromEntries(ORDEM.map((id) => [id, falas[id].duration])),
    envelopes: Object.fromEntries(ORDEM.map((id) => [id, envelope(falas[id])])),
  }
})()

window.previa = async (tempos) => {
  const video = criarVideo(await pronto)
  const c = new OffscreenCanvas(W, H)
  const g = c.getContext('2d')
  const folha = new OffscreenCanvas((W / 3) * tempos.length, H / 3)
  const f = folha.getContext('2d')
  f.imageSmoothingQuality = 'high'
  for (const [i, t] of tempos.entries()) {
    video.quadro(g, t)
    f.drawImage(c, (i * W) / 3, 0, W / 3, H / 3)
  }
  await salvar(`professor-${String(tempos[0]).replace('.', '_')}.png`, await folha.convertToBlob({ type: 'image/png' }))
}

/** O começo e o fim de cada fala, para conferir as prévias. */
window.tempos = async () => {
  const m = await pronto
  const video = criarVideo(m)
  return Object.fromEntries(Object.entries(video.em).map(([k, v]) => [k, [+v.toFixed(2), +(v + m.duracoes[k]).toFixed(2)]]))
}

window.capa = async () => {
  const video = criarVideo(await pronto)
  const c = new OffscreenCanvas(W, H)
  video.capa(c.getContext('2d'))
  await salvar('capa-professor.png', await c.convertToBlob({ type: 'image/png' }))
}

window.gravar = async () => {
  const m = await pronto
  const video = criarVideo(m)
  return gravar({
    dur: DUR,
    W,
    H,
    quadro: video.quadro,
    trilhas: [
      { nome: 'reels-sismobilidade-professor-60s.mp4', trilha: () => trilha(DUR, m.falas, video.plano) },
      { nome: 'reels-sismobilidade-professor-60s-sem-musica.mp4', trilha: () => trilha(DUR, m.falas, video.plano, { comMusica: false }) },
    ],
  })
}
