// Trilha original, sintetizada aqui: nada de música de terceiros, sem risco de bloqueio por direitos autorais.
import { CORTES, DUR, ITENS_LOMBAR, quando } from './video.js'

const SR = 48000
const hz = (nota) => 440 * 2 ** ((nota - 69) / 12)
// Lá menor, Fá, Dó, Sol: um acorde a cada 4 segundos (2 compassos a 120 bpm).
const ACORDES = [[57, 60, 64, 71], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]

export async function trilha() {
  const a = new OfflineAudioContext(2, SR * DUR, SR)
  const saida = a.createGain()
  const comp = a.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.ratio.value = 3.5
  comp.attack.value = 0.006
  comp.release.value = 0.22
  saida.connect(comp).connect(a.destination)
  saida.gain.setValueAtTime(0.0001, 0)
  saida.gain.exponentialRampToValueAtTime(0.85, 0.35)
  saida.gain.setValueAtTime(0.85, DUR - 1.8)
  saida.gain.linearRampToValueAtTime(0.0001, DUR)

  const eco = a.createDelay(1)
  eco.delayTime.value = 0.375
  const volta = a.createGain()
  volta.gain.value = 0.34
  const molhado = a.createGain()
  molhado.gain.value = 0.4
  eco.connect(volta).connect(eco)
  eco.connect(molhado).connect(saida)

  const ruido = a.createBuffer(1, SR * 2, SR)
  const dados = ruido.getChannelData(0)
  let x = 12345
  for (let i = 0; i < dados.length; i++) {
    x = (x * 16807) % 2147483647
    dados[i] = (x / 2147483647) * 2 - 1
  }

  const envelope = (destino, t, pico, ataque, queda) => {
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda)
    g.connect(destino)
    return g
  }
  const onda = (tipo, freq, t, dur, destino, desafino = 0) => {
    const o = a.createOscillator()
    o.type = tipo
    o.frequency.value = freq
    o.detune.value = desafino
    o.connect(destino)
    o.start(t)
    o.stop(t + dur)
    return o
  }
  const chiado = (t, dur, tipo, freq, destino, q = 1) => {
    const s = a.createBufferSource()
    s.buffer = ruido
    s.loop = true
    const f = a.createBiquadFilter()
    f.type = tipo
    f.frequency.value = freq
    f.Q.value = q
    s.connect(f).connect(destino)
    s.start(t, (t * 0.37) % 1.5)
    s.stop(t + dur)
    return f
  }

  const calma = (t) => t >= quando('emCasa', 39) && t < quando('emCasa', 44)

  // Colchão de acordes.
  for (let i = 0; i * 4 < DUR; i++) {
    const t = i * 4
    const filtro = a.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.setValueAtTime(520, t)
    filtro.frequency.linearRampToValueAtTime(calma(t) ? 900 : 1500, t + 2)
    filtro.frequency.linearRampToValueAtTime(620, t + 4)
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(calma(t) ? 0.05 : 0.032, t + 0.7)
    g.gain.setValueAtTime(calma(t) ? 0.05 : 0.032, t + 3.4)
    g.gain.linearRampToValueAtTime(0.0001, t + 4.6)
    filtro.connect(g).connect(saida)
    for (const n of ACORDES[i % 4]) for (const d of [-9, 9]) onda('sawtooth', hz(n), t, 4.7, filtro, d)
  }

  for (let t = 0; t < DUR - 0.4; t += 0.5) {
    const acorde = ACORDES[Math.floor(t / 4) % 4]
    const batida = t >= 4 && !calma(t)
    if (batida) {
      // Bumbo
      const g = envelope(saida, t, 0.75, 0.004, 0.24)
      const o = onda('sine', 130, t, 0.3, g)
      o.frequency.exponentialRampToValueAtTime(44, t + 0.14)
      // Baixo no contratempo
      onda('triangle', hz(acorde[0] - 24), t + 0.25, 0.26, envelope(saida, t + 0.25, 0.3, 0.01, 0.2))
      onda('sine', hz(acorde[0] - 24), t + 0.25, 0.26, envelope(saida, t + 0.25, 0.25, 0.01, 0.2))
    }
    if (batida && t >= quando('personal', 9)) chiado(t + 0.25, 0.08, 'highpass', 7600, envelope(saida, t + 0.25, 0.13, 0.002, 0.05))
    if (batida && t >= quando('academia', 16) && t % 2 === 1) chiado(t, 0.2, 'bandpass', 1900, envelope(saida, t, 0.2, 0.002, 0.14), 0.8)
    // Arpejo com eco
    if (t >= quando('monta', 0) || t < CORTES[1]) {
      const passos = calma(t) ? [0] : [0, 0.25]
      for (const d of passos) {
        const n = acorde[Math.floor((t + d) * 4) % 4] + 12
        const g = envelope(saida, t + d, calma(t) ? 0.05 : 0.06, 0.006, calma(t) ? 0.45 : 0.17)
        g.connect(eco)
        onda(calma(t) ? 'sine' : 'triangle', hz(n), t + d, 0.55, g)
      }
    }
  }

  // Varredura a cada troca de cena.
  for (const c of CORTES.slice(1)) {
    const t = c - 0.45
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.45)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
    g.connect(saida)
    const f = chiado(t, 0.95, 'bandpass', 350, g, 1.6)
    f.frequency.setValueAtTime(350, t)
    f.frequency.exponentialRampToValueAtTime(5200, t + 0.5)
    f.frequency.exponentialRampToValueAtTime(900, t + 0.9)
    onda('sine', 55, c, 0.6, envelope(saida, c, 0.45, 0.01, 0.5))
  }

  // Bipes: contagem de repetição, correção, acerto e itens da lombar.
  const bipe = (t, freq, forca = 0.16, queda = 0.13) => {
    const g = envelope(saida, t, forca, 0.004, queda)
    g.connect(eco)
    onda('sine', freq, t, queda + 0.05, g)
  }
  // Repetições contadas, correção e acerto no personal; série e carga na academia.
  for (const t of [9.85, 10.3, 10.75]) bipe(quando('personal', t), 1568)
  for (const t of [19.75, 20.35, 20.95]) bipe(quando('academia', t), 1568)
  const alerta = (t) => {
    bipe(t, 330, 0.22, 0.2)
    bipe(t + 0.22, 262, 0.22, 0.25)
  }
  const acerto = (t) => {
    bipe(t, 988)
    bipe(t + 0.17, 1319)
  }
  alerta(quando('personal', 12.5))
  acerto(quando('personal', 14.3))
  acerto(quando('academia', 22.65))
  // Os temas aparecendo e a escolha do tempo no treino montado.
  bipe(quando('temas', 0.35), 1319)
  for (const t of [2, 3.3, 4.6]) bipe(quando('monta', t), 1175)
  // Os quilômetros no mapa e o percurso salvo; depois o "gravando", a nota e a correção da técnica.
  for (const t of [1.4, 2.8]) bipe(quando('corrida', t), 1175)
  acerto(quando('corrida', 4.45))
  bipe(quando('filmar', 33.75), 1568, 0.18, 0.08)
  acerto(quando('filmar', 36.1))
  alerta(quando('filmar', 36.95))
  ITENS_LOMBAR.forEach((t, i) => bipe(quando('lombar', t + 0.1), hz(76 + i * 2)))
  // Raio-X: a contagem, o clique da foto e a nota.
  for (const t of [0.8, 1.35, 1.9]) bipe(quando('raiox', t), 880, 0.18, 0.09)
  const clique = quando('raiox', 2.4)
  for (const [atraso, freq] of [[0, 3200], [0.09, 2100]]) chiado(clique + atraso, 0.07, 'bandpass', freq, envelope(saida, clique + atraso, 0.5, 0.002, 0.05), 1.2)
  acerto(quando('raiox', 3.1))
  // Respiração: um sopro que cresce e diminui.
  for (const t of [quando('emCasa', 39.3)]) {
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.055, t + 2)
    g.gain.linearRampToValueAtTime(0.0001, t + 3.9)
    g.connect(saida)
    chiado(t, 4, 'bandpass', 620, g, 0.7)
  }
  // Acorde final.
  const fim = quando('chamada', 53)
  for (const n of [69, 72, 76, 81]) onda('sine', hz(n), fim, 4, envelope(saida, fim, 0.07, 0.02, 3.6))

  return a.startRendering()
}
