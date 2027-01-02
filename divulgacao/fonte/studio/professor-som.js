// Trilha do Reels do Professor: a voz na frente, um fundo leve próprio (sem música de terceiros) e os
// efeitos da aula: apito, giz na lousa, toques, estalos dos adesivos, o "boing" dos óculos e o sino.
const SR = 48000
const hz = (nota) => 440 * 2 ** ((nota - 69) / 12)

/** plano: falaEm, cortes, toques, pops, acertos, boings, giz [[de, até]], apitos, sinos, musicaDe, fim. */
export async function trilha(dur, falas, plano, { comMusica = true } = {}) {
  const a = new OfflineAudioContext(2, SR * dur, SR)
  const saida = a.createGain()
  const comp = a.createDynamicsCompressor()
  comp.threshold.value = -14
  comp.ratio.value = 3.5
  comp.attack.value = 0.005
  comp.release.value = 0.25
  saida.connect(comp).connect(a.destination)
  saida.gain.setValueAtTime(0.9, 0)
  saida.gain.setValueAtTime(0.9, dur - 1.2)
  saida.gain.linearRampToValueAtTime(0.0001, dur)

  const voz = a.createGain()
  voz.gain.value = 1.45
  voz.connect(saida)
  for (const [id, de] of Object.entries(plano.falaEm)) {
    const s = a.createBufferSource()
    s.buffer = falas[id]
    s.connect(voz)
    s.start(de)
  }

  const branco = a.createBuffer(1, SR * 2, SR)
  let x = 13579
  const b = branco.getChannelData(0)
  for (let i = 0; i < b.length; i++) b[i] = ((x = (x * 16807) % 2147483647) / 2147483647) * 2 - 1

  const pulso = (destino, t, pico, ataque, queda) => {
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda)
    g.connect(destino)
    return g
  }
  const onda = (tipo, freq, t, d, destino) => {
    const o = a.createOscillator()
    o.type = tipo
    o.frequency.value = freq
    o.connect(destino)
    o.start(t)
    o.stop(t + d)
    return o
  }
  const chiado = (t, d, tipo, freq, destino, q = 1) => {
    const s = a.createBufferSource()
    s.buffer = branco
    s.loop = true
    const f = a.createBiquadFilter()
    f.type = tipo
    f.frequency.value = freq
    f.Q.value = q
    s.connect(f).connect(destino)
    s.start(t, (t * 0.37) % 1.5)
    s.stop(t + d)
    return f
  }
  const sino = (t, nota, forca, d = 0.8) => {
    onda('sine', hz(nota), t, d + 0.05, pulso(saida, t, forca, 0.004, d))
    onda('sine', hz(nota + 19), t, d * 0.6, pulso(saida, t, forca * 0.3, 0.004, d * 0.5))
  }

  // Fundo leve: acordes macios, grave e chocalho, baixinho e abaixando enquanto o Professor fala.
  if (comMusica) {
    const musica = a.createGain()
    musica.gain.setValueAtTime(0.9, 0)
    const intervalos = Object.entries(plano.falaEm)
      .map(([id, de]) => [de, de + falas[id].duration])
      .sort(([p], [q]) => p - q)
    for (const [de, ate] of intervalos) {
      musica.gain.setTargetAtTime(0.45, Math.max(0, de - 0.15), 0.06)
      musica.gain.setTargetAtTime(0.9, ate - 0.15, 0.2)
    }
    const filtro = a.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.value = 2600
    musica.connect(filtro).connect(saida)

    const batida = 60 / 96
    const compasso = batida * 4
    const acordes = [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [55, 59, 62, 65]]
    for (let i = 0; plano.musicaDe + i * compasso < plano.fim; i++) {
      const t = plano.musicaDe + i * compasso
      const g = a.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.022, t + 0.5)
      g.gain.setValueAtTime(0.022, t + compasso - 0.3)
      g.gain.linearRampToValueAtTime(0.0001, t + compasso + 0.2)
      g.connect(musica)
      for (const n of acordes[i % 4]) onda('sine', hz(n), t, compasso + 0.3, g)
      for (const k of [0, 2]) {
        const grave = t + k * batida
        if (grave < plano.fim) onda('sine', hz(acordes[i % 4][0] - 24), grave, 0.6, pulso(musica, grave, 0.16, 0.01, 0.5))
      }
      for (let k = 0; k < 8; k++) {
        const q = t + (k * batida) / 2
        if (q < plano.fim) chiado(q, 0.05, 'highpass', 7800, pulso(musica, q, k % 2 ? 0.035 : 0.015, 0.003, 0.035))
      }
    }
    for (const n of [60, 67, 72, 76]) onda('sine', hz(n), plano.fim, dur - plano.fim, pulso(musica, plano.fim, 0.035, 0.05, dur - plano.fim - 0.1))
  }

  // Apito de professor de educação física.
  for (const t of plano.apitos) {
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02)
    g.gain.setValueAtTime(0.11, t + 0.3)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38)
    const tremor = a.createOscillator()
    const fundo = a.createGain()
    tremor.frequency.value = 36
    fundo.gain.value = 0.06
    tremor.connect(fundo).connect(g.gain)
    tremor.start(t)
    tremor.stop(t + 0.38)
    g.connect(saida)
    onda('sine', 2350, t, 0.4, g)
    onda('sine', 2520, t, 0.4, g)
    chiado(t, 0.36, 'bandpass', 2400, pulso(saida, t, 0.05, 0.02, 0.32), 4)
  }

  // Sopro a cada troca de cena.
  for (const c of plano.cortes) {
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, c - 0.25)
    g.gain.exponentialRampToValueAtTime(0.11, c)
    g.gain.exponentialRampToValueAtTime(0.0001, c + 0.35)
    g.connect(saida)
    const f = chiado(c - 0.25, 0.65, 'bandpass', 500, g, 0.8)
    f.frequency.setValueAtTime(500, c - 0.25)
    f.frequency.exponentialRampToValueAtTime(3000, c)
    f.frequency.exponentialRampToValueAtTime(700, c + 0.35)
  }

  // Giz riscando: rajadinhas irregulares.
  for (const [de, ate] of plano.giz) {
    for (let t = de, i = 0; t < ate; t += 0.085, i++) {
      const forca = 0.02 + 0.025 * Math.abs(Math.sin(i * 12.9898))
      chiado(t, 0.06, 'bandpass', 3200 + 1400 * Math.abs(Math.sin(i * 4.1)), pulso(saida, t, forca, 0.006, 0.05), 2.5)
    }
  }

  for (const t of plano.toques) {
    chiado(t, 0.03, 'highpass', 3000, pulso(saida, t, 0.3, 0.001, 0.025))
    sino(t + 0.03, 91, 0.05, 0.25)
  }
  for (const t of plano.pops) onda('sine', 520, t, 0.09, pulso(saida, t, 0.07, 0.002, 0.07)).frequency.exponentialRampToValueAtTime(920, t + 0.05)
  for (const t of plano.acertos) {
    sino(t, 84, 0.1)
    sino(t + 0.13, 91, 0.08)
  }
  // Óculos escorregando.
  for (const t of plano.boings) {
    const o = onda('triangle', 380, t, 0.45, pulso(saida, t, 0.13, 0.01, 0.4))
    o.frequency.exponentialRampToValueAtTime(150, t + 0.4)
    const vibra = a.createOscillator()
    const fundo = a.createGain()
    vibra.frequency.value = 13
    fundo.gain.value = 22
    vibra.connect(fundo).connect(o.frequency)
    vibra.start(t)
    vibra.stop(t + 0.45)
  }
  // Sino do fim da aula.
  for (const t of plano.sinos) {
    for (let k = 0; k < 16; k++) {
      const q = t + k * 0.072
      for (const [f, forca] of [[2093, 0.05], [2637, 0.035], [3136, 0.022]]) onda('sine', f, q, 0.2, pulso(saida, q, forca, 0.002, k === 15 ? 0.6 : 0.09))
    }
  }

  return a.startRendering()
}
