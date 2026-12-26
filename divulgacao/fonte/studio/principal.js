import { carregarFontes, imagem } from './comum.js'
import { criarVideo, W, H, DUR } from './video.js'
import { criarFolder } from './folder.js'
import { trilha } from './som.js'
import { montarMp4 } from './mp4.js'

const NOMES = ['inicio', 'dados', 'monta15', 'monta30', 'monta45', 'video', 'yoga', 'respiracao', 'alertas', 'historico', 'percurso', 'personal', 'correcao', 'acerto', 'simetria', 'lista', 'supino', 'descanso', 'mapa1', 'mapa2', 'mapa3', 'mapa-bike', 'filmar', 'passada', 'tecnica', 'raiox', 'raiox-camera', 'bike']

const pronto = (async () => {
  await carregarFontes()
  const telas = Object.fromEntries(await Promise.all(NOMES.map(async (n) => [n, await imagem(`telas/${n}.png`)])))
  const icone = await imagem('icone.png')
  const qr = await (await fetch('qr.json')).json()
  return { telas, icone, qr }
})()

const salvar = async (nome, corpo) => {
  const r = await fetch(`/salvar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: corpo })
  if (!r.ok) throw new Error('não salvou ' + nome)
}

/** Quadros avulsos do vídeo, em meia resolução, para conferir o desenho antes de gravar. */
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
  await salvar(`quadros-${String(tempos[0]).replace('.', '_')}.png`, await folha.convertToBlob({ type: 'image/png' }))
}

window.imagens = async () => {
  const paginas = criarFolder(await pronto)
  for (const [nome, desenhar] of Object.entries(paginas)) await salvar(`${nome}.png`, await desenhar().convertToBlob({ type: 'image/png' }))
  return Object.keys(paginas).length
}

window.gravar = async () => {
  const video = criarVideo(await pronto)
  const inicio = performance.now()
  const c = new OffscreenCanvas(W, H)
  const g = c.getContext('2d', { alpha: false })
  const quadros = []
  let avcC
  let falha
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) avcC = new Uint8Array(meta.decoderConfig.description.slice(0))
      const dados = new Uint8Array(chunk.byteLength)
      chunk.copyTo(dados)
      quadros.push({ dados, chave: chunk.type === 'key', ordem: Math.round((chunk.timestamp * 30) / 1e6) })
    },
    error: (e) => (falha = e),
  })
  enc.configure({ codec: 'avc1.640028', width: W, height: H, framerate: 30, bitrate: 6e6, latencyMode: 'quality', avc: { format: 'avc' } })
  for (let i = 0; i < DUR * 30; i++) {
    if (falha) throw falha
    video.quadro(g, i / 30)
    const quadro = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / 30), duration: Math.round(1e6 / 30) })
    enc.encode(quadro, { keyFrame: i % 60 === 0 })
    quadro.close()
    while (enc.encodeQueueSize > 6) await new Promise((ok) => enc.addEventListener('dequeue', ok, { once: true }))
  }
  await enc.flush()

  const som = await trilha()
  const pacotes = []
  let asc
  const aenc = new AudioEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) asc = new Uint8Array(meta.decoderConfig.description.slice(0))
      const dados = new Uint8Array(chunk.byteLength)
      chunk.copyTo(dados)
      pacotes.push({ dados })
    },
    error: (e) => (falha = e),
  })
  aenc.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })
  let pico = 0
  for (const canal of [0, 1]) for (const v of som.getChannelData(canal)) pico = Math.max(pico, Math.abs(v))
  const ganho = 0.89 / (pico || 1)
  for (let o = 0; o < som.length; o += 4800) {
    const n = Math.min(4800, som.length - o)
    const data = new Float32Array(n * 2)
    for (const canal of [0, 1]) {
      const origem = som.getChannelData(canal)
      for (let i = 0; i < n; i++) data[canal * n + i] = origem[o + i] * ganho
    }
    aenc.encode(new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((o / 48000) * 1e6), data }))
  }
  await aenc.flush()
  if (falha) throw falha

  const mp4 = montarMp4({ amostras: quadros, avcC, largura: W, altura: H }, { amostras: pacotes, asc, sr: 48000, canais: 2, taxa: 192000 })
  await salvar('reels-sismobilidade-60s-v3.mp4', mp4)
  return { quadros: quadros.length, audio: pacotes.length, mb: +(mp4.size / 1e6).toFixed(1), pico: +pico.toFixed(2), reordenado: quadros.some((q, i) => q.ordem !== i), segundos: Math.round((performance.now() - inicio) / 1000) }
}
