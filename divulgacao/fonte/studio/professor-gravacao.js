// Gravação do Reels do Professor no próprio navegador: H.264 + AAC num MP4, enviado ao gerador local.
// A imagem é codificada uma vez e junta com cada trilha (com e sem música), um MP4 por trilha.
import { montarMp4 } from './mp4.js'

export const salvar = async (nome, corpo) => {
  const r = await fetch(`/salvar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: corpo })
  if (!r.ok) throw new Error('não salvou ' + nome)
}

/** Força da voz em cada quadro (30 por segundo), de 0 a 1. */
export function envelope(b) {
  const d = b.getChannelData(0)
  const passo = Math.round(b.sampleRate / 30)
  const v = []
  for (let o = 0; o < d.length; o += passo) {
    let soma = 0
    const fim = Math.min(d.length, o + passo)
    for (let i = o; i < fim; i++) soma += d[i] * d[i]
    v.push(Math.sqrt(soma / (fim - o)))
  }
  const maior = Math.max(...v)
  return v.map((x) => x / (maior || 1))
}

async function codificarImagem({ dur, W, H, quadro, bitrate }) {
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
  enc.configure({ codec: 'avc1.640028', width: W, height: H, framerate: 30, bitrate, latencyMode: 'quality', avc: { format: 'avc' } })
  for (let i = 0; i < Math.round(dur * 30); i++) {
    if (falha) throw falha
    quadro(g, i / 30)
    const imagem = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / 30), duration: Math.round(1e6 / 30) })
    enc.encode(imagem, { keyFrame: i % 60 === 0 })
    imagem.close()
    while (enc.encodeQueueSize > 6) await new Promise((ok) => enc.addEventListener('dequeue', ok, { once: true }))
  }
  await enc.flush()
  if (falha) throw falha
  return { amostras: quadros, avcC, largura: W, altura: H }
}

async function codificarSom(som) {
  const pacotes = []
  let asc
  let falha
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) asc = new Uint8Array(meta.decoderConfig.description.slice(0))
      const dados = new Uint8Array(chunk.byteLength)
      chunk.copyTo(dados)
      pacotes.push({ dados })
    },
    error: (e) => (falha = e),
  })
  enc.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })
  let pico = 0
  for (const canal of [0, 1]) for (const v of som.getChannelData(canal)) pico = Math.max(pico, Math.abs(v))
  const ganho = 0.92 / (pico || 1)
  for (let o = 0; o < som.length; o += 4800) {
    const n = Math.min(4800, som.length - o)
    const data = new Float32Array(n * 2)
    for (const canal of [0, 1]) {
      const origem = som.getChannelData(canal)
      for (let i = 0; i < n; i++) data[canal * n + i] = origem[o + i] * ganho
    }
    enc.encode(new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((o / 48000) * 1e6), data }))
  }
  await enc.flush()
  if (falha) throw falha
  return { audio: { amostras: pacotes, asc, sr: 48000, canais: 2, taxa: 192000 }, pico }
}

/** quadro(g, t) desenha cada imagem; cada item de "trilhas" é { nome, trilha() } e vira um MP4. */
export async function gravar({ dur, W, H, quadro, trilhas, bitrate = 4.5e6 }) {
  const imagem = await codificarImagem({ dur, W, H, quadro, bitrate })
  const feitos = []
  for (const { nome, trilha } of trilhas) {
    const { audio, pico } = await codificarSom(await trilha())
    const mp4 = montarMp4(imagem, audio)
    await salvar(nome, mp4)
    feitos.push({ nome, quadros: imagem.amostras.length, audio: audio.amostras.length, mb: +(mp4.size / 1e6).toFixed(1), pico: +pico.toFixed(2) })
  }
  return feitos
}
