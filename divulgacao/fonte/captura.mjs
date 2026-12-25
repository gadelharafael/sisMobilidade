// Fotografa as telas do app (cópia de captura) em resolução de iPhone: 440 × 880 em 3x.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrirEdge, servir } from './navegador.mjs'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const telas = path.join(aqui, 'telas')
await mkdir(telas, { recursive: true })

// Roda antes do app: câmera simulada com uma silhueta que acompanha a pose.
const preparo = `
const exemplo = location.search.includes('exemplo')
const ha = (dias) => ({ id: 'ex' + Math.random().toString(36).slice(2), data: new Date(Date.now() - dias * 86400000).toISOString() })
localStorage.setItem('sismobilidade:v1', JSON.stringify({
  testes: exemplo ? [[9, 31, 26], [6, 29, 27], [3, 32, 26], [1, 30, 27]].map(([d, e, r]) => ({ ...ha(d), esquerda: e, direita: r, ombros: 1, quadris: 0 })) : [],
  treinos: exemplo ? [[5.2, 'Yoga suave', '30 min de yoga'], [4.1, 'Treino do dia', '45 min · 96 reps · simetria 91%'], [3.2, 'Suspiro cíclico', '5 min de respiração'], [2.1, 'Treino peito e tríceps', '44 min · 37 reps · simetria 94%'], [1.1, 'Treino do dia', '45 min · 104 reps · simetria 93%']].map(([d, exercicio, detalhe]) => ({ ...ha(d), exercicio, detalhe })) : [],
  dores: exemplo ? [[5.2, 3], [4.1, 4], [2.1, 3], [1.1, 3]].map(([d, nota]) => ({ ...ha(d), nota })) : [],
  triagem: { data: '2026-12-01T10:00:00.000Z', sinais: [] }, voz: true, personal: true,
}))
const I = { nariz: 0, ombroE: 11, ombroD: 12, cotoveloE: 13, cotoveloD: 14, punhoE: 15, punhoD: 16, quadrilE: 23, quadrilD: 24, joelhoE: 25, joelhoD: 26, tornozeloE: 27, tornozeloD: 28, calcanharE: 29, calcanharD: 30, peE: 31, peD: 32 }
window.__base = { nariz: [240, 150], ombroE: [290, 208], ombroD: [190, 208], cotoveloE: [304, 280], cotoveloD: [176, 280], punhoE: [312, 348], punhoD: [168, 348], quadrilE: [268, 340], quadrilD: [212, 340], joelhoE: [272, 458], joelhoD: [208, 458], tornozeloE: [275, 572], tornozeloD: [205, 572], calcanharE: [275, 588], calcanharD: [205, 588], peE: [288, 596], peD: [192, 596] }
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
    const cor = '#22365f'
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = cor; g.fillStyle = cor
    const linha = (a, b, l) => { g.lineWidth = l; g.beginPath(); g.moveTo(...p[a]); g.lineTo(...p[b]); g.stroke() }
    g.lineWidth = 34; g.beginPath(); g.moveTo(...p.ombroE); g.lineTo(...p.ombroD); g.lineTo(...p.quadrilD); g.lineTo(...p.quadrilE); g.closePath(); g.stroke(); g.fill()
    for (const l of ['E', 'D']) {
      linha('ombro' + l, 'cotovelo' + l, 30); linha('cotovelo' + l, 'punho' + l, 23)
      linha('quadril' + l, 'joelho' + l, 40); linha('joelho' + l, 'tornozelo' + l, 30); linha('tornozelo' + l, 'pe' + l, 20)
    }
    const meio = [(p.ombroE[0] + p.ombroD[0]) / 2, (p.ombroE[1] + p.ombroD[1]) / 2]
    g.lineWidth = 22; g.beginPath(); g.moveTo(...meio); g.lineTo(...p.nariz); g.stroke()
    g.beginPath(); g.arc(p.nariz[0], p.nariz[1] - 4, 34, 0, 7); g.fill()
  }
  pintar(); setInterval(pintar, 40)
  return c.captureStream(25)
}
navigator.mediaDevices.getUserMedia = async () => (fluxo ??= camera()).clone()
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
  console.log('erros:', edge.erros.length ? edge.erros.slice(0, 5) : 'nenhum')
} finally {
  await edge.fechar()
  servidor.close()
}
