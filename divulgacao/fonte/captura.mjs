// Fotografa as telas do app (cópia de captura) em resolução de iPhone: 440 × 880 em 3x.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { abrirEdge, servir } from './navegador.mjs'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const telas = path.join(aqui, 'telas')
await mkdir(telas, { recursive: true })
await build({ configFile: path.join(aqui, 'vite.captura.mjs') })

// Roda antes do app: câmera simulada com uma silhueta que acompanha a pose.
const preparo = `
const exemplo = location.search.includes('exemplo')
const ha = (dias) => ({ id: 'ex' + Math.random().toString(36).slice(2), data: new Date(Date.now() - dias * 86400000).toISOString() })
localStorage.setItem('sismobilidade:v1', JSON.stringify({
  testes: exemplo ? [[9, 31, 26], [6, 29, 27], [3, 32, 26], [1, 30, 27]].map(([d, e, r]) => ({ ...ha(d), esquerda: e, direita: r, ombros: 1, quadris: 0 })) : [],
  treinos: exemplo
    ? [[5.2, 'Yoga suave', '30 min de yoga'], [4.1, 'Ficha A · Peito e tríceps', '20 séries · 46 min · nota 9'], [3.2, 'Corrida · Caminhada e corrida', '25 min · 3,10 km · 8:04/km · nota 9'], [2.1, 'Treino peito e tríceps', '44 min · 37 reps · simetria 94%'], [1.1, 'Treino do dia', '45 min · 104 reps · simetria 93%']].map(([d, exercicio, detalhe]) => ({ ...ha(d), exercicio, detalhe }))
    : [{ ...ha(3), exercicio: 'Supino reto', detalhe: '10 reps · 40 kg · nota 9', peso: 40 }],
  dores: exemplo ? [[5.2, 3], [4.1, 4], [2.1, 3], [1.1, 3]].map(([d, nota]) => ({ ...ha(d), nota })) : [],
  triagem: { data: '2026-12-01T10:00:00.000Z', sinais: [] }, voz: true, personal: true,
}))
const I = { nariz: 0, orelhaE: 7, orelhaD: 8, ombroE: 11, ombroD: 12, cotoveloE: 13, cotoveloD: 14, punhoE: 15, punhoD: 16, quadrilE: 23, quadrilD: 24, joelhoE: 25, joelhoD: 26, tornozeloE: 27, tornozeloD: 28, calcanharE: 29, calcanharD: 30, peE: 31, peD: 32 }
window.__base = { nariz: [240, 150], orelhaE: [262, 146], orelhaD: [218, 146], ombroE: [290, 208], ombroD: [190, 208], cotoveloE: [304, 280], cotoveloD: [176, 280], punhoE: [312, 348], punhoD: [168, 348], quadrilE: [268, 340], quadrilD: [212, 340], joelhoE: [272, 458], joelhoD: [208, 458], tornozeloE: [275, 572], tornozeloD: [205, 572], calcanharE: [275, 588], calcanharD: [205, 588], peE: [288, 596], peD: [192, 596] }
window.__aplicar = (p) => {
  window.__pontos = p
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }))
  for (const [n, [x, y]] of Object.entries(p)) lm[I[n]] = { x: x / 480, y: y / 640, z: 0, visibility: 0.99 }
  window.__pose = lm
}
window.__aplicar(window.__base)
let fluxo
function camera() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 640
  const g = c.getContext('2d')
  const pintar = () => {
    const p = window.__pontos
    const fundo = g.createLinearGradient(0, 0, 0, 640)
    fundo.addColorStop(0, '#0a1531'); fundo.addColorStop(1, '#050a18')
    g.fillStyle = fundo; g.fillRect(0, 0, 480, 640)
    g.strokeStyle = 'rgba(80,140,255,.16)'; g.lineWidth = 1
    for (let x = -240; x <= 720; x += 60) { g.beginPath(); g.moveTo(240 + (x - 240) * 0.35, 470); g.lineTo(x, 640); g.stroke() }
    for (const y of [470, 490, 518, 556, 610]) { g.beginPath(); g.moveTo(0, y); g.lineTo(480, y); g.stroke() }
    g.lineCap = 'round'; g.lineJoin = 'round'
    cenario(g, window.__cena)
    const cor = '#22365f'
    g.strokeStyle = cor; g.fillStyle = cor
    const linha = (a, b, l) => { g.lineWidth = l; g.beginPath(); g.moveTo(...p[a]); g.lineTo(...p[b]); g.stroke() }
    g.lineWidth = 34; g.beginPath(); g.moveTo(...p.ombroE); g.lineTo(...p.ombroD); g.lineTo(...p.quadrilD); g.lineTo(...p.quadrilE); g.closePath(); g.stroke(); g.fill()
    for (const l of ['E', 'D']) {
      linha('ombro' + l, 'cotovelo' + l, 30); linha('cotovelo' + l, 'punho' + l, 23)
      linha('quadril' + l, 'joelho' + l, 40); linha('joelho' + l, 'tornozelo' + l, 30); linha('tornozelo' + l, 'pe' + l, 20)
    }
    const meio = [(p.ombroE[0] + p.ombroD[0]) / 2, (p.ombroE[1] + p.ombroD[1]) / 2]
    g.lineWidth = 22; g.beginPath(); g.moveTo(...meio); g.lineTo(...p.nariz); g.stroke()
    g.beginPath(); g.arc(p.nariz[0], p.nariz[1] - 4, 34, 0, 7); g.fill()
    // A barra do supino: a anilha aparece de lado, na altura das mãos.
    if (window.__cena === 'banco') {
      g.strokeStyle = 'rgba(96,132,205,.8)'; g.lineWidth = 12
      g.beginPath(); g.arc(p.punhoE[0], p.punhoE[1], 42, 0, 7); g.stroke()
      g.fillStyle = '#8aa6da'; g.beginPath(); g.arc(p.punhoE[0], p.punhoE[1], 7, 0, 7); g.fill()
    }
  }
  pintar(); setInterval(pintar, 40)
  return c.captureStream(25)
}
navigator.mediaDevices.getUserMedia = async () => (fluxo ??= camera()).clone()
// Banco, esteira e bicicleta ergométrica atrás da silhueta.
function cenario(g, qual) {
  const traco = (largura, ...pontos) => { g.lineWidth = largura; g.beginPath(); g.moveTo(...pontos[0]); for (const p of pontos.slice(1)) g.lineTo(...p); g.stroke() }
  const roda = (x, y, r) => { g.lineWidth = 12; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 3; for (let a = 0; a < 6.2; a += 1.05) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); g.stroke() } }
  g.strokeStyle = '#3a5386'
  if (qual === 'banco') { traco(22, [40, 488], [345, 488]); traco(12, [80, 498], [70, 592]); traco(12, [310, 498], [322, 592]) }
  if (qual === 'esteira') { traco(20, [80, 618], [420, 618]); traco(10, [405, 612], [440, 330]); traco(16, [412, 322], [458, 322]) }
  if (qual === 'bike') {
    roda(398, 505, 68)
    traco(14, [130, 590], [430, 590]); traco(12, [260, 474], [190, 300]); traco(12, [260, 474], [398, 505]); traco(12, [150, 588], [260, 474])
    traco(12, [398, 505], [420, 270], [450, 258]); traco(14, [164, 300], [222, 300]); g.lineWidth = 8; g.beginPath(); g.arc(260, 474, 60, 0, 7); g.stroke()
  }
}
// Movimentos vistos de lado: os dois lados do corpo coincidem.
const lado = (p) => {
  const t = (p.tornozelos ?? [p.tornozelo, p.tornozelo])
  const j = (p.joelhos ?? [p.joelho, p.joelho])
  const s = { nariz: p.nariz }
  for (const [i, l] of ['E', 'D'].entries()) {
    Object.assign(s, { ['ombro' + l]: p.ombro, ['cotovelo' + l]: p.cotovelo, ['punho' + l]: p.punho, ['quadril' + l]: p.quadril, ['joelho' + l]: j[i], ['tornozelo' + l]: t[i], ['calcanhar' + l]: [t[i][0] - 6, t[i][1] + 10], ['pe' + l]: [t[i][0] + 24, t[i][1] + 10] })
  }
  return s
}
const rad = (g) => (g * Math.PI) / 180
window.__supino = (p) => {
  const dobra = rad(10 + 95 * p)
  const ombro = [120, 450]
  const cotovelo = [ombro[0] + 110 * Math.sin(dobra), ombro[1] - 110 * Math.cos(dobra)]
  return lado({ nariz: [52, 430], ombro, cotovelo, punho: [cotovelo[0], cotovelo[1] - 100], quadril: [320, 455], joelho: [438, 428], tornozelo: [456, 578] })
}
/** Uma repetição a cada 3 s: desce, segura, sobe, segura. */
window.__ciclo = (t) => { const u = t % 3; return u < 1.2 ? u / 1.2 : u < 1.5 ? 1 : u < 2.7 ? 1 - (u - 1.5) / 1.2 : 0 }
window.__corredor = (t, cadencia = 150) => {
  const passo = (cadencia / 60) * t
  const quadril = [240, 320 - 10 * Math.cos(2 * Math.PI * passo)]
  const ombro = [quadril[0] + 160 * Math.sin(rad(7)), quadril[1] - 160 * Math.cos(rad(7))]
  const tornozelos = [0, Math.PI].map((fase) => { const a = (Math.PI * passo + fase) % (2 * Math.PI); return [quadril[0] + 70 * Math.cos(a), 596 - (a > Math.PI ? 90 * Math.sin(a - Math.PI) : 0)] })
  const joelhos = tornozelos.map(([x, y]) => [(quadril[0] + x) / 2 + 20, (quadril[1] + y) / 2])
  const cotovelo = [ombro[0], ombro[1] + 80]
  return lado({ nariz: [ombro[0] + 30, ombro[1] - 50], ombro, cotovelo, punho: [cotovelo[0] + 70, cotovelo[1]], quadril, joelhos, tornozelos })
}
/** Pedalada com o selim baixo: o joelho não passa do ângulo "alto" embaixo. */
window.__ciclista = (t, rpm = 80, alto = 125) => {
  const c = 150, raio = 60, quadril = [190, 280]
  const longe = c * Math.sqrt(2 - 2 * Math.cos(rad(alto)))
  const centro = [quadril[0] + (longe - raio) * Math.cos(rad(70)), quadril[1] + (longe - raio) * Math.sin(rad(70))]
  const pernas = [0, Math.PI].map((fase) => {
    const a = 2 * Math.PI * (rpm / 60) * t + fase
    const pe = [centro[0] + raio * Math.cos(a), centro[1] + raio * Math.sin(a)]
    const d = Math.hypot(pe[0] - quadril[0], pe[1] - quadril[1])
    const h = Math.sqrt(Math.max(0, c * c - (d / 2) ** 2))
    const n = [(pe[1] - quadril[1]) / d, -(pe[0] - quadril[0]) / d]
    return { pe, joelho: [(quadril[0] + pe[0]) / 2 + n[0] * h, (quadril[1] + pe[1]) / 2 + n[1] * h] }
  })
  const ombro = [quadril[0] + 113, quadril[1] - 113]
  return lado({ nariz: [ombro[0] + 40, ombro[1] - 30], ombro, cotovelo: [ombro[0] + 70, ombro[1] + 60], punho: [ombro[0] + 140, ombro[1] + 90], quadril, joelhos: pernas.map((p) => p.joelho), tornozelos: pernas.map((p) => p.pe) })
}
window.__mover = (f) => {
  clearInterval(window.__motor)
  const de = performance.now()
  const passo = () => window.__aplicar(f((performance.now() - de) / 1000))
  passo()
  window.__motor = setInterval(passo, 33)
}
// Relógio adiantável e GPS simulado, para o treino na rua.
const relogioReal = Date.now.bind(Date)
let avanco = 0
Date.now = () => relogioReal() + avanco
window.__avancar = (s) => { avanco += s * 1000 }
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition: (ok) => { window.__gps = ok; return 1 }, clearWatch: () => {} } })
window.__espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
window.__botao = (t, raiz = document) => [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim().includes(t))
`

const pedidas = process.argv.slice(2)
const quer = (nome) => !pedidas.length || pedidas.includes(nome)
const servidor = await servir(path.join(aqui, 'dist'), 5199)
const edge = await abrirEdge(9333, path.join(aqui, 'perfil-captura'))
const { enviar, avaliar } = edge

try {
  await enviar('Emulation.setDeviceMetricsOverride', { width: 440, height: 880, deviceScaleFactor: 3, mobile: true })
  await enviar('Page.addScriptToEvaluateOnNewDocument', { source: preparo })

  let visita = 0
  const abrir = async (aba, extra = '') => {
    await enviar('Page.navigate', { url: `http://127.0.0.1:5199/?v=${++visita}${extra}#${aba}` })
    await new Promise((ok) => setTimeout(ok, 1600))
    await avaliar('document.fonts.ready.then(() => true)')
  }
  const foto = async (nome) => {
    const { data } = await enviar('Page.captureScreenshot', { format: 'png' })
    await writeFile(path.join(telas, `${nome}.png`), Buffer.from(data, 'base64'))
    console.log('tela:', nome)
  }
  const modo = (nome) => avaliar(`__botao('${nome}', document.querySelector('.modos')).click(); __espera(500)`)

  if (quer('base')) {
  await abrir('treino')
    await foto('treino')
    await modo('Músculo')
    await foto('musculo')
    await modo('Yoga')
    await foto('yoga')
    await modo('Respiração')
    await foto('respiracao-lista')
    await avaliar(`document.querySelector('.botao--comecar').click(); __espera(11800)`)
    await foto('respiracao')
  
    // Vídeo de um exercício de calistenia: a flexão inclinada.
    await abrir('treino')
    await modo('Músculo')
    await avaliar(`(async () => { __botao('Ver os vídeos').click(); await __espera(2400) })()`)
    await foto('video')
  
    // Alongamento: a volta à calma do treino do dia.
    await abrir('treino')
    await avaliar(`(async () => { __botao('Volta à calma', document.querySelector('.blocos')).click(); await __espera(2600) })()`)
    await foto('alongamento')
  }

  if (quer('dor')) {
    await abrir('treino')
    await avaliar(`(async () => { __botao('Começar treino').click(); await __espera(400); [...document.querySelectorAll('dialog[open] .escala button')].find((b) => b.textContent.trim() === '7').click(); await __espera(500) })()`)
    await foto('dor')
  }
  if (quer('triagem')) {
    await abrir('treino')
    await avaliar(`document.querySelector('[aria-label="Sinais de alerta"]').click(); __espera(700)`)
    await foto('triagem')
  }
  if (quer('evolucao')) {
    await abrir('evolucao', '&exemplo')
    await foto('evolucao')
    await avaliar(`__botao('Histórico').click(); __espera(500)`)
    await foto('historico')
  }
  if (quer('exercicios')) {
    await abrir('exercicios')
    await avaliar('__espera(900)')
    await foto('exercicios')
  }

  // O personal em ação: elevação lateral, com repetições contadas pelo próprio app.
  if (quer('personal')) {
  await abrir('treino')
  const personal = await avaliar(`(async () => {
    const titulo = () => document.querySelector('dialog[open] .player-titulo')?.textContent
    __botao('Músculo', document.querySelector('.modos')).click(); await __espera(300)
    __botao('Ombros e braços').click(); await __espera(200)
    __botao('Começar treino').click(); await __espera(300)
    ;[...document.querySelectorAll('dialog[open] .escala button')][2].click(); await __espera(150)
    ;[...document.querySelectorAll('dialog[open] button')].find((b) => b.textContent.trim() === 'Começar').click(); await __espera(900)
    for (let n = 0; titulo() !== 'Elevação lateral' && n < 30; n++) { __botao('Pular', document.querySelector('dialog[open]')).click(); await __espera(200) }
    const levantar = (p) => {
      const b = structuredClone(__base)
      for (const [lado, sinal, grau] of [['E', 1, 90], ['D', -1, 87]]) {
        const a = (8 + (grau - 8) * p) * Math.PI / 180
        const [x, y] = b['ombro' + lado]
        b['cotovelo' + lado] = [x + sinal * 74 * Math.sin(a), y + 74 * Math.cos(a)]
        b['punho' + lado] = [x + sinal * 144 * Math.sin(a), y + 144 * Math.cos(a)]
      }
      __aplicar(b)
    }
    levantar(0); await __espera(3200)
    for (let r = 0; r < 7; r++) {
      for (let i = 0; i <= 12; i++) { levantar(i / 12); await __espera(50) }
      await __espera(250)
      for (let i = 12; i >= 0; i--) { levantar(i / 12); await __espera(50) }
      await __espera(200)
    }
    for (let i = 0; i <= 12; i++) { levantar(i / 12); await __espera(50) }
    await __espera(700)
    return { titulo: titulo(), aviso: document.querySelector('.aviso-personal span:not(.icone)')?.textContent, placar: document.querySelector('.placar-personal')?.innerText }
  })()`)
  console.log('personal:', JSON.stringify(personal))
  await foto('personal')
  const correcao = await avaliar(`(async () => {
    const torto = (p) => {
      const b = structuredClone(__base)
      for (const [lado, sinal, grau] of [['E', 1, 90], ['D', -1, 48]]) {
        const a = (8 + (grau - 8) * p) * Math.PI / 180
        const [x, y] = b['ombro' + lado]
        b['cotovelo' + lado] = [x + sinal * 74 * Math.sin(a), y + 74 * Math.cos(a)]
        b['punho' + lado] = [x + sinal * 144 * Math.sin(a), y + 144 * Math.cos(a)]
      }
      __aplicar(b)
    }
    for (let i = 12; i >= 0; i--) { torto(i / 12); await __espera(50) }
    await __espera(900)
    for (let i = 0; i <= 12; i++) { torto(i / 12); await __espera(60) }
    await __espera(1700)
    return document.querySelector('.aviso-personal span:not(.icone)')?.textContent
  })()`)
  console.log('correção:', correcao)
  await foto('correcao')
  const acerto = await avaliar(`(async () => {
    const junto = (p) => {
      const b = structuredClone(__base)
      for (const [lado, sinal, grau] of [['E', 1, 90], ['D', -1, 87]]) {
        const a = (8 + (grau - 8) * p) * Math.PI / 180
        const [x, y] = b['ombro' + lado]
        b['cotovelo' + lado] = [x + sinal * 74 * Math.sin(a), y + 74 * Math.cos(a)]
        b['punho' + lado] = [x + sinal * 144 * Math.sin(a), y + 144 * Math.cos(a)]
      }
      __aplicar(b)
    }
    for (let r = 0; r < 2; r++) {
      for (let i = 12; i >= 0; i--) { junto(i / 12); await __espera(50) }
      await __espera(250)
      for (let i = 0; i <= 12; i++) { junto(i / 12); await __espera(50) }
      await __espera(500)
    }
    return { aviso: document.querySelector('.aviso-personal span:not(.icone)')?.textContent, placar: document.querySelector('.placar-personal')?.innerText }
  })()`)
  console.log('acerto:', JSON.stringify(acerto))
  await foto('acerto')
  }

  // Teste de simetria completo, com o lado direito inclinando um pouco menos.
  if (quer('simetria')) {
  await abrir('simetria')
  const simetria = await avaliar(`(async () => {
    const girar = (graus) => {
      const t = graus * Math.PI / 180, b = structuredClone(__base), [cx, cy] = [240, 340]
      for (const n of ['nariz', 'ombroE', 'ombroD', 'cotoveloE', 'cotoveloD', 'punhoE', 'punhoD']) {
        const [x, y] = b[n], dx = x - cx, dy = y - cy
        b[n] = [cx + dx * Math.cos(t) - dy * Math.sin(t), cy + dx * Math.sin(t) + dy * Math.cos(t)]
      }
      __aplicar(b)
    }
    const segurar = async (ms) => { const fim = performance.now() + ms; while (performance.now() < fim) await __espera(60) }
    __botao('Ligar câmera').click(); await __espera(1800)
    await segurar(1800)
    const mao = structuredClone(__base); mao.cotoveloD = [152, 170]; mao.punhoD = [166, 112]
    __aplicar(mao); await segurar(1600)
    __aplicar(__base); await segurar(3800)
    for (const [sinal, max] of [[1, 32], [-1, 26]]) {
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i <= 14; i++) { girar(sinal * max * i / 14); await __espera(60) }
        await segurar(700)
        for (let i = 14; i >= 0; i--) { girar(sinal * max * i / 14); await __espera(60) }
        await segurar(700)
      }
    }
    await __espera(900)
    return document.querySelector('main').innerText.replace(/\\n+/g, ' | ').slice(0, 260)
  })()`)
  console.log('simetria:', simetria)
  await foto('simetria')
  }
  // Personal online: fichas, lista de pernas e uma série de supino com o descanso.
  const tela = () => avaliar(`document.querySelector('main').innerText.replace(/\\n+/g, ' | ').slice(0, 220)`)
  const modoPersonal = (nome) => avaliar(`__botao('${nome}', document.querySelector('.tipos')).click(); __espera(500)`)
  if (quer('academia')) {
    await abrir('academia')
    await foto('fichas')
    await avaliar(`__botao('Pernas').click(); __espera(500)`)
    await foto('pernas')
  }
  if (quer('supino')) {
    await abrir('academia')
    await avaliar(`(async () => { __botao('A · Peito').click(); await __espera(300); __botao('Começar treino').click(); await __espera(500) })()`)
    await avaliar(`(async () => {
      window.__cena = 'banco'
      __mover((t) => __supino(t < 3 || t > 39 ? 0 : __ciclo(t - 3)))
      __botao('Ligar câmera').click()
      await __espera(13350)
    })()`)
    await foto('supino')
    console.log('supino:', await tela())
    await avaliar(`(async () => { await __espera(27500); __botao('Encerrar série').click(); await __espera(1500) })()`)
    console.log('descanso:', await tela())
    await foto('descanso')
  }

  // Corrida na rua: 5 min e 40 s de GPS simulado.
  if (quer('corrida')) {
    await abrir('academia')
    await modoPersonal('Corrida')
    await foto('corrida-lista')
    await avaliar(`(async () => {
      __botao('Caminhada e corrida').click(); await __espera(300)
      __botao('Na rua').click(); await __espera(200)
      __botao('Começar').click(); await __espera(400)
      let latitude = 0
      const ponto = () => __gps({ coords: { latitude, longitude: 0, accuracy: 5 }, timestamp: Date.now() })
      ponto()
      for (let i = 0; i < 68; i++) { __avancar(5); latitude += 15.5 / 111195; ponto(); await __espera(60) }
      await __espera(600)
    })()`)
    console.log('corrida:', await tela())
    await foto('corrida')
  }

  // Técnica de corrida: quem filma, a passada ao vivo e o resultado.
  if (quer('passada')) {
    await abrir('academia')
    await modoPersonal('Corrida')
    await avaliar(`(async () => { __botao('Avaliar minha passada').click(); await __espera(600) })()`)
    await foto('filmar')
    await avaliar(`(async () => { window.__cena = 'esteira'; __mover((t) => __corredor(t)); __botao('Ligar câmera').click(); await __espera(11000) })()`)
    console.log('passada:', await tela())
    await foto('passada')
    await avaliar(`(async () => { __botao('Ver avaliação').click(); await __espera(1200) })()`)
    console.log('técnica:', await tela())
    await foto('tecnica')
  }

  // Raio-X da postura: ombro direito um pouco alto de frente; de lado, cabeça e quadril à frente.
  if (quer('raiox')) {
    await abrir('simetria')
    await avaliar(`__botao('Raio-X').click(); __espera(600)`)
    await foto('raiox-inicio')
    await avaliar(`(async () => {
      __aplicar({ ...__base, ombroD: [190, 202] })
      __botao('Ligar câmera').click()
      await __espera(2500)
    })()`)
    await foto('raiox-camera')
    await avaliar(`(async () => {
      await __espera(2600)
      const de = { nariz: [294, 152], orelha: [268, 148], ombro: [240, 208], cotovelo: [238, 282], punho: [246, 350], quadril: [258, 340], joelho: [244, 458], tornozelo: [240, 572] }
      const s = { nariz: de.nariz }
      for (const l of ['E', 'D']) {
        for (const parte of ['orelha', 'ombro', 'cotovelo', 'punho', 'quadril', 'joelho', 'tornozelo']) s[parte + l] = de[parte]
        s['calcanhar' + l] = [232, 588]
        s['pe' + l] = [272, 590]
      }
      __aplicar(s)
      await __espera(5200)
    })()`)
    console.log('raio-x:', await tela())
    await foto('raiox')
  }

  if (quer('bike')) {
    await abrir('academia')
    await modoPersonal('Bike')
    await avaliar(`(async () => {
      __botao('Giro leve').click(); await __espera(300)
      __botao('Começar').click(); await __espera(500)
      window.__cena = 'bike'; __mover((t) => __ciclista(t))
      __botao('Câmera').click(); await __espera(500)
      __botao('Ligar câmera').click(); await __espera(9500)
    })()`)
    console.log('bike:', await tela())
    await foto('bike')
  }
  console.log('erros:', edge.erros.length ? edge.erros.slice(0, 5) : 'nenhum')
} finally {
  await edge.fechar()
  servidor.close()
}
