// Voz em português. No iPhone (Safari e Chrome usam o mesmo motor) há três armadilhas:
// a primeira fala só sai se vier de um toque; com o aparelho no silencioso, a voz só é ouvida
// se a página estiver tocando som; e cortar uma fala para começar outra na hora pode engolir a nova.
import { atualizar, lerDados } from './armazenamento.ts'

const noIphone = () => 'audioSession' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent)

let silencio: HTMLAudioElement | null = null
let soltura: ReturnType<typeof setTimeout> | undefined
let agendada: ReturnType<typeof setTimeout> | undefined
// Sem uma referência, alguns navegadores descartam a fala no meio.
let atual: SpeechSynthesisUtterance | null = null
let limite = 0
let cortadoEm = -Infinity

/** Meio segundo de silêncio em WAV (8 kHz, 8 bits). */
export function wavSilencioso(): Uint8Array<ArrayBuffer> {
  const amostras = 4000
  const bytes = new Uint8Array(44 + amostras).fill(128)
  const campo = new DataView(bytes.buffer)
  const escrever = (posicao: number, texto: string) => [...texto].forEach((c, i) => (bytes[posicao + i] = c.charCodeAt(0)))
  escrever(0, 'RIFF')
  campo.setUint32(4, 36 + amostras, true)
  escrever(8, 'WAVEfmt ')
  campo.setUint32(16, 16, true)
  campo.setUint16(20, 1, true) // PCM
  campo.setUint16(22, 1, true) // um canal
  campo.setUint32(24, 8000, true)
  campo.setUint32(28, 8000, true)
  campo.setUint16(32, 1, true)
  campo.setUint16(34, 8, true)
  escrever(36, 'data')
  campo.setUint32(40, amostras, true)
  return bytes
}

function sessaoDeAudio(tipo: 'playback' | 'auto') {
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (sessao) sessao.type = tipo
}

/** Enquanto há voz, um áudio mudo toca junto: é o que faz ela sair com o iPhone no silencioso. */
function manterSom() {
  if (!noIphone()) return
  sessaoDeAudio('playback')
  if (!silencio) {
    silencio = new Audio(URL.createObjectURL(new Blob([wavSilencioso()], { type: 'audio/wav' })))
    silencio.loop = true
  }
  silencio.play().catch(() => {})
  clearTimeout(soltura)
  soltura = setTimeout(soltarSom, 60_000)
}

/** Um minuto sem falar, ou fora da tela, e o som do aparelho é devolvido. */
export function soltarSom() {
  clearTimeout(soltura)
  if (!silencio) return
  silencio.pause()
  sessaoDeAudio('auto')
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') soltarSom()
  })
}

function cortar(sintese: SpeechSynthesis) {
  if (sintese.speaking || sintese.pending) cortadoEm = performance.now()
  sintese.cancel()
}

/** Orientação falada: durante o exercício não dá para ficar olhando a tela. */
export function falar(texto: string) {
  if (!lerDados().voz || !('speechSynthesis' in window)) return
  manterSom()
  const sintese = window.speechSynthesis
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  // No iPhone vale só o idioma: o aparelho usa a voz em português escolhida nos ajustes.
  if (!noIphone()) {
    const voz = sintese.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase() === 'pt-br')
    if (voz) fala.voice = voz
  }
  atual = fala
  limite = performance.now() + 5000 + texto.length * 100
  fala.onend = fala.onerror = () => {
    if (atual === fala) atual = null
  }
  const dizer = () => {
    agendada = undefined
    sintese.speak(fala)
    sintese.resume()
  }
  // Cortar e falar na mesma hora pode engolir a nova fala: espera um instante depois do corte.
  if (sintese.speaking || sintese.pending || agendada !== undefined || performance.now() - cortadoEm < 100) {
    clearTimeout(agendada)
    cortar(sintese)
    agendada = setTimeout(dizer, 100)
  } else {
    dizer()
  }
}

/** Fala só se não houver outra frase em andamento, para não cortar a anterior. */
export function falarSeLivre(texto: string) {
  if (!('speechSynthesis' in window) || agendada !== undefined) return
  const sintese = window.speechSynthesis
  // Uma fala que nunca avisa que acabou não pode calar as próximas: vale o limite de tempo.
  if ((sintese.speaking || sintese.pending) && performance.now() < limite) return
  falar(texto)
}

export function calar() {
  clearTimeout(agendada)
  agendada = undefined
  atual = null
  if ('speechSynthesis' in window) cortar(window.speechSynthesis)
}

/** O botão de volume: ao ligar já fala, para a pessoa saber que está saindo som. */
export function alternarVoz() {
  calar()
  atualizar((d) => ({ ...d, voz: !d.voz }))
  if (lerDados().voz) falar('Voz ligada.')
  else soltarSom()
}
