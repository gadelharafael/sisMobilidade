// Os instrumentos das músicas, feitos só com o Web Audio do navegador.
import type { Evento, Faixa, Natureza } from '../dados/musicas.ts'

const hz = (nota: number) => 440 * 2 ** ((nota - 69) / 12)

/** Por onde uma faixa toca. Cada faixa tem a sua, para uma sair enquanto a outra entra. */
export type Mesa = {
  saida: GainNode
  bateria: GainNode
  /** Baixo, acordes e melodia: abaixam um instante a cada batida do bumbo. */
  harmonia: GainNode
  eco: GainNode
  sala: GainNode
  /** Sons que não param sozinhos (mar, chuva, vento). */
  continuos: AudioScheduledSourceNode[]
}

/** O que é comum a todas as faixas: a saída e a reverberação. */
export function criarSala(ctx: BaseAudioContext, saida: AudioNode): ConvolverNode {
  const sala = ctx.createConvolver()
  // Curta o bastante para não pesar no celular junto com a câmera.
  const amostras = Math.floor(ctx.sampleRate * 1.8)
  const resposta = ctx.createBuffer(2, amostras, ctx.sampleRate)
  for (let canal = 0; canal < 2; canal++) {
    const dados = resposta.getChannelData(canal)
    for (let i = 0; i < amostras; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / amostras) ** 3
  }
  sala.buffer = resposta
  sala.connect(saida)
  return sala
}

const ruidos = new WeakMap<BaseAudioContext, AudioBuffer>()

/** Dois segundos de chiado, a base da percussão e dos sons da natureza. */
function ruido(ctx: BaseAudioContext) {
  let pronto = ruidos.get(ctx)
  if (!pronto) {
    pronto = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const dados = pronto.getChannelData(0)
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1
    ruidos.set(ctx, pronto)
  }
  const fonte = ctx.createBufferSource()
  fonte.buffer = pronto
  fonte.loop = true
  return fonte
}

/** Um controle de volume até `destino`, que também pode ser um parâmetro a fazer oscilar. */
function ganho(ctx: BaseAudioContext, valor: number, destino: AudioNode | AudioParam) {
  const g = ctx.createGain()
  g.gain.value = valor
  g.connect(destino as AudioNode)
  return g
}

function filtro(ctx: BaseAudioContext, tipo: BiquadFilterType, frequencia: number, destino: AudioNode, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = tipo
  f.frequency.value = frequencia
  f.Q.value = q
  f.connect(destino)
  return f
}

/** Sobe até `pico` em `ataque` segundos, segura por `sustento` e some em `queda`. */
function envelope(ctx: BaseAudioContext, destino: AudioNode, t: number, pico: number, ataque: number, sustento: number, queda: number) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(pico, t + ataque)
  g.gain.setValueAtTime(pico, t + ataque + sustento)
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + sustento + queda)
  g.connect(destino)
  return g
}

function tom(ctx: BaseAudioContext, tipo: OscillatorType, frequencia: number, destino: AudioNode, t: number, dura: number, desvio = 0) {
  const o = ctx.createOscillator()
  o.type = tipo
  o.frequency.value = frequencia
  o.detune.value = desvio
  o.connect(destino)
  o.start(t)
  o.stop(t + dura)
  return o
}

function chiado(ctx: BaseAudioContext, destino: AudioNode, t: number, dura: number) {
  const fonte = ruido(ctx)
  fonte.connect(destino)
  fonte.start(t, Math.random())
  fonte.stop(t + dura)
}

/** Som contínuo com o volume ondulando devagar. */
function onda(ctx: BaseAudioContext, mesa: Mesa, destino: AudioNode, ritmo: number, meio: number, balanco: number, t: number) {
  const volume = ganho(ctx, meio, destino)
  const lento = ctx.createOscillator()
  lento.frequency.value = ritmo
  lento.connect(ganho(ctx, balanco, volume.gain))
  lento.start(t)
  mesa.continuos.push(lento)
  return volume
}

function natureza(ctx: BaseAudioContext, mesa: Mesa, tipo: Natureza, t: number) {
  const fonte = (destino: AudioNode) => {
    const s = ruido(ctx)
    s.connect(destino)
    s.start(t, Math.random())
    mesa.continuos.push(s)
  }
  if (tipo === 'mar') {
    // As ondas chegam a cada nove segundos; a espuma, um pouco fora do compasso delas.
    fonte(filtro(ctx, 'lowpass', 500, onda(ctx, mesa, mesa.saida, 0.11, 0.14, 0.12, t)))
    fonte(filtro(ctx, 'highpass', 2500, onda(ctx, mesa, mesa.saida, 0.09, 0.025, 0.022, t)))
  } else if (tipo === 'chuva') {
    fonte(filtro(ctx, 'highpass', 1200, filtro(ctx, 'lowpass', 6000, onda(ctx, mesa, mesa.saida, 0.07, 0.09, 0.015, t))))
  } else {
    const banda = filtro(ctx, 'bandpass', 520, onda(ctx, mesa, mesa.saida, 0.08, 0.12, 0.06, t), 1.4)
    const sopro = ctx.createOscillator()
    sopro.frequency.value = 0.06
    sopro.connect(ganho(ctx, 260, banda.frequency))
    sopro.start(t)
    mesa.continuos.push(sopro)
    fonte(banda)
  }
}

export function montarMesa(ctx: BaseAudioContext, destino: AudioNode, sala: AudioNode, faixa: Faixa, t: number): Mesa {
  const saida = ctx.createGain()
  saida.gain.setValueAtTime(0.0001, t)
  // As calmas têm menos som somado: ganham um pouco de volume.
  saida.gain.exponentialRampToValueAtTime(faixa.calma ? 1.4 : 1, t + 1.2)
  saida.connect(destino)

  // Eco de três passos, cada repetição mais abafada.
  const atraso = ctx.createDelay(2)
  atraso.delayTime.value = (60 / faixa.bpm / 4) * 3
  const volta = ganho(ctx, faixa.calma ? 0.45 : 0.3, atraso)
  atraso.connect(filtro(ctx, 'lowpass', 2500, volta))
  atraso.connect(saida)

  const mesa: Mesa = {
    saida,
    bateria: ganho(ctx, 1, saida),
    harmonia: ganho(ctx, 1, saida),
    eco: ganho(ctx, faixa.calma ? 0.35 : 0.22, atraso),
    sala: ganho(ctx, faixa.calma ? 0.6 : 0.16, sala),
    continuos: [],
  }
  if (faixa.natureza) natureza(ctx, mesa, faixa.natureza, t)
  return mesa
}

/** A faixa sai de cena em pouco mais de um segundo. */
export function desmontarMesa(ctx: BaseAudioContext, mesa: Mesa) {
  const t = ctx.currentTime
  mesa.saida.gain.cancelScheduledValues(t)
  mesa.saida.gain.setTargetAtTime(0, t, 0.3)
  for (const fonte of mesa.continuos) fonte.stop(t + 1.5)
  setTimeout(() => {
    mesa.saida.disconnect()
    mesa.sala.disconnect()
  }, 1800)
}

/** Agenda um som para o instante `t`; `passo` é a duração de um dezesseis avos, em segundos. */
export function tocarEvento(ctx: BaseAudioContext, mesa: Mesa, ev: Evento, t: number, passo: number) {
  const forca = ev.forca ?? 1
  const dura = (ev.passos ?? 1) * passo
  const notas = ev.notas ?? []

  switch (ev.som) {
    case 'bumbo': {
      const o = tom(ctx, 'sine', 160, envelope(ctx, mesa.bateria, t, 0.95 * forca, 0.002, 0.02, 0.34), t, 0.4)
      o.frequency.setValueAtTime(160, t)
      o.frequency.exponentialRampToValueAtTime(46, t + 0.11)
      chiado(ctx, filtro(ctx, 'highpass', 3000, envelope(ctx, mesa.bateria, t, 0.18 * forca, 0.001, 0, 0.012)), t, 0.03)
      // O "bombeado" das academias: o resto abaixa na batida e volta até a próxima.
      if (forca >= 1) {
        mesa.harmonia.gain.setValueAtTime(0.32, t)
        mesa.harmonia.gain.linearRampToValueAtTime(1, t + passo * 3)
      }
      break
    }
    case 'palma': {
      const saida = filtro(ctx, 'bandpass', 1400, mesa.bateria, 0.9)
      for (const depois of [0, 0.011, 0.023]) chiado(ctx, envelope(ctx, saida, t + depois, 0.55 * forca, 0.001, 0, 0.016), t + depois, 0.03)
      chiado(ctx, envelope(ctx, saida, t + 0.032, 0.5 * forca, 0.001, 0.01, 0.16), t + 0.032, 0.25)
      break
    }
    case 'caixa':
      chiado(ctx, filtro(ctx, 'highpass', 1800, envelope(ctx, mesa.bateria, t, 0.34 * forca, 0.001, 0.01, 0.14)), t, 0.2)
      tom(ctx, 'triangle', 190, envelope(ctx, mesa.bateria, t, 0.3 * forca, 0.001, 0, 0.09), t, 0.12)
      break
    case 'chimbal':
    case 'aberto': {
      const aberto = ev.som === 'aberto'
      chiado(ctx, filtro(ctx, 'highpass', 7500, envelope(ctx, mesa.bateria, t, (aberto ? 0.18 : 0.22) * forca, 0.001, 0, aberto ? 0.2 : 0.04)), t, aberto ? 0.26 : 0.07)
      break
    }
    case 'subida': {
      const passa = filtro(ctx, 'highpass', 300, envelope(ctx, mesa.bateria, t, 0.22, dura * 0.92, 0, 0.06), 1.2)
      passa.frequency.setValueAtTime(300, t)
      passa.frequency.exponentialRampToValueAtTime(6000, t + dura)
      chiado(ctx, passa, t, dura + 0.1)
      break
    }
    case 'prato':
      chiado(ctx, filtro(ctx, 'highpass', 4500, envelope(ctx, mesa.bateria, t, 0.22, 0.002, 0, 1.3)), t, 1.5)
      break
    case 'baixo': {
      const volume = envelope(ctx, mesa.harmonia, t, 0.3 * forca, 0.008, Math.max(0, dura * 0.75 - 0.01), 0.07)
      const abafa = filtro(ctx, 'lowpass', 900, volume, 4)
      abafa.frequency.setValueAtTime(900, t)
      abafa.frequency.exponentialRampToValueAtTime(220, t + Math.max(0.08, dura))
      for (const n of notas) {
        tom(ctx, 'sawtooth', hz(n), abafa, t, dura + 0.1)
        tom(ctx, 'sine', hz(n), volume, t, dura + 0.1)
      }
      break
    }
    case 'acorde': {
      const volume = envelope(ctx, mesa.harmonia, t, 0.085 * forca, 0.006, dura * 0.5, 0.16)
      volume.connect(mesa.sala)
      const abafa = filtro(ctx, 'lowpass', 2800, volume)
      for (const n of notas) for (const desvio of [-9, 9]) tom(ctx, 'sawtooth', hz(n + 12), abafa, t, dura + 0.3, desvio)
      break
    }
    case 'piano': {
      const volume = envelope(ctx, mesa.harmonia, t, 0.12 * forca, 0.006, 0.05, Math.max(0.6, dura))
      volume.connect(mesa.sala)
      for (const n of notas) {
        tom(ctx, 'triangle', hz(n), volume, t, dura + 0.8)
        tom(ctx, 'sine', hz(n + 12), ganho(ctx, 0.25, volume), t, dura + 0.8)
      }
      break
    }
    case 'pad': {
      // Entra e sai devagar, emendando um compasso no outro.
      const ataque = Math.min(1.4, dura * 0.35)
      const volume = envelope(ctx, mesa.harmonia, t, 0.05, ataque, dura - ataque, 1.2)
      volume.connect(mesa.sala)
      const abafa = filtro(ctx, 'lowpass', 1100, volume)
      for (const n of notas) {
        tom(ctx, 'sawtooth', hz(n), abafa, t, dura + 1.3, -7)
        tom(ctx, 'sawtooth', hz(n), abafa, t, dura + 1.3, 7)
        tom(ctx, 'sine', hz(n - 12), volume, t, dura + 1.3)
      }
      break
    }
    case 'lead': {
      const volume = envelope(ctx, mesa.harmonia, t, 0.11 * forca, 0.004, dura * 0.35, 0.16)
      volume.connect(mesa.eco)
      const abafa = filtro(ctx, 'lowpass', 4200, volume, 3)
      abafa.frequency.setValueAtTime(4200, t)
      abafa.frequency.exponentialRampToValueAtTime(900, t + dura + 0.1)
      for (const n of notas) {
        tom(ctx, 'square', hz(n + 12), abafa, t, dura + 0.25, -6)
        tom(ctx, 'sawtooth', hz(n + 12), abafa, t, dura + 0.25, 6)
      }
      break
    }
    case 'sino':
      for (const n of notas) {
        const f = hz(n + 12)
        const volume = envelope(ctx, mesa.harmonia, t, 0.12, 0.005, 0, 3)
        volume.connect(mesa.sala)
        const portadora = tom(ctx, 'sine', f, volume, t, 3.1)
        const brilho = ctx.createGain()
        brilho.gain.setValueAtTime(f * 1.4, t)
        brilho.gain.exponentialRampToValueAtTime(1, t + 1.6)
        brilho.connect(portadora.frequency)
        tom(ctx, 'sine', f * 3.01, brilho, t, 3.1)
      }
      break
    case 'flauta':
      for (const n of notas) {
        const f = hz(n + 12)
        const volume = envelope(ctx, mesa.harmonia, t, 0.1, 0.25, Math.max(0.2, dura - 0.25), 0.7)
        volume.connect(mesa.sala)
        volume.connect(mesa.eco)
        const nota = tom(ctx, 'sine', f, volume, t, dura + 1)
        const balanco = ganho(ctx, f * 0.006, nota.frequency)
        tom(ctx, 'sine', 5, balanco, t + 0.3, dura + 0.7)
        chiado(ctx, filtro(ctx, 'bandpass', f * 2, ganho(ctx, 0.12, volume), 8), t, dura + 1)
      }
      break
    case 'tigela':
      // Parciais fora da série, em pares quase iguais: o batimento de uma tigela tibetana.
      for (const n of notas) {
        for (const [vezes, pico, queda] of [[1, 0.13, 8], [2.76, 0.05, 5], [5.4, 0.018, 3]]) {
          const volume = envelope(ctx, mesa.harmonia, t, pico, 0.04, 0, queda)
          volume.connect(mesa.sala)
          tom(ctx, 'sine', hz(n) * vezes, volume, t, queda + 0.2)
          tom(ctx, 'sine', hz(n) * vezes + 1.6, volume, t, queda + 0.2)
        }
      }
      break
    case 'passaro': {
      const volume = ganho(ctx, 0.035, mesa.saida)
      volume.connect(mesa.sala)
      const base = 2600 + Math.random() * 1400
      for (let i = 0; i < 3; i++) {
        const de = t + i * 0.13
        const o = tom(ctx, 'sine', base, envelope(ctx, volume, de, 1, 0.015, 0.01, 0.06), de, 0.1)
        o.frequency.setValueAtTime(base, de)
        o.frequency.exponentialRampToValueAtTime(base * 1.35, de + 0.08)
      }
      break
    }
  }
}
