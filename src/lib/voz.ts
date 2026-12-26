// Voz em português. No iPhone (Safari e Chrome usam o mesmo motor) há três armadilhas:
// a primeira fala só sai se vier de um toque; com o aparelho no silencioso, a voz só é ouvida
// se a página estiver tocando som; e cortar uma fala para começar outra na hora pode engolir a nova.
// Para a voz andar junto com a tela, o app mede quanto ela demora para começar neste aparelho,
// pede as falas com hora marcada esse tanto antes e não deixa explicação longa passar do prazo.
import { atualizar, lerDados } from './armazenamento.ts'

const noIphone = () => 'audioSession' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent)

type Pedido = { texto: string; comecou: boolean; aoComecar: (() => void)[]; fala: SpeechSynthesisUtterance }

let silencio: HTMLAudioElement | null = null
let soltura: ReturnType<typeof setTimeout> | undefined
let agendada: ReturnType<typeof setTimeout> | undefined
// A referência guardada também impede que o navegador descarte a fala no meio.
let atual: Pedido | null = null
let limite = 0
let cortadoEm = -Infinity
// Cada fala nova encerra a explicação em andamento; `resto` são as frases dela ainda por dizer.
let vez = 0
let explicacao: { vez: number; resto: string[] } | null = null
// Aprendidos com o próprio aparelho: demora para começar e ritmo da voz (ms).
let demora = 0
let porLetra = 90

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
  if (sessao && sessao.type !== tipo) sessao.type = tipo
}

/** Enquanto há voz, um áudio mudo toca junto, para ela sair com o iPhone no silencioso.
 * Nem todo aparelho obedece, por isso a tela também avisa (AvisoSilencioso). */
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

export const vozLigada = () => lerDados().voz && 'speechSynthesis' in window

/** Quanto a voz demora para começar neste aparelho (ms): as falas com hora marcada saem esse tanto antes. */
export const atrasoDaVoz = () => demora

/** Há fala saindo ou para sair? Uma fala que nunca avisa que acabou só vale até o limite de tempo. */
export function vozOcupada() {
  if (!('speechSynthesis' in window)) return false
  if (agendada !== undefined) return true
  const sintese = window.speechSynthesis
  return (sintese.speaking || sintese.pending) && performance.now() < limite
}

function cortar(sintese: SpeechSynthesis) {
  if (sintese.speaking || sintese.pending) cortadoEm = performance.now()
  sintese.cancel()
}

function dizer(texto: string, aoComecar?: () => void) {
  manterSom()
  const sintese = window.speechSynthesis
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  // Os números da contagem vão um pouco mais rápidos: cada um precisa caber em um segundo.
  if (/^\d+$/.test(texto)) fala.rate = 1.25
  // No iPhone vale só o idioma: o aparelho usa a voz em português escolhida nos ajustes.
  if (!noIphone()) {
    const voz = sintese.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase() === 'pt-br')
    if (voz) fala.voice = voz
  }
  const pedido: Pedido = { texto, comecou: false, aoComecar: aoComecar ? [aoComecar] : [], fala }
  atual = pedido
  const pedidoEm = performance.now()
  limite = pedidoEm + 5000 + texto.length * 100
  let inicio = 0
  fala.onstart = () => {
    inicio = performance.now()
    const medida = inicio - pedidoEm
    // Uma demora enorme é tela apagada ou travada, não o ritmo do aparelho.
    if (medida < 2000) demora = Math.min(800, demora ? demora * 0.7 + medida * 0.3 : medida)
    pedido.comecou = true
    pedido.aoComecar.splice(0).forEach((avisar) => avisar())
  }
  fala.onend = () => {
    const ritmo = (performance.now() - inicio) / texto.length
    // Frases curtas quase não dizem o ritmo.
    if (inicio && texto.length >= 12 && ritmo > 40 && ritmo < 200) porLetra = porLetra * 0.7 + ritmo * 0.3
    if (atual === pedido) atual = null
  }
  fala.onerror = () => {
    if (atual === pedido) atual = null
  }
  const soar = () => {
    agendada = undefined
    sintese.speak(fala)
    sintese.resume()
  }
  // Cortar e falar na mesma hora pode engolir a nova fala: espera um instante depois do corte.
  if (sintese.speaking || sintese.pending || agendada !== undefined || performance.now() - cortadoEm < 100) {
    clearTimeout(agendada)
    cortar(sintese)
    agendada = setTimeout(soar, 100)
  } else {
    soar()
  }
}

/** Orientação falada: corta o que estiver sendo dito. `aoComecar` avisa quando o som começa. */
export function falar(texto: string, aoComecar?: () => void) {
  if (!vozLigada()) return
  // A mesma frase já saindo não recomeça (o toque fala e a tela que abre fala de novo).
  if (atual?.texto === texto && vozOcupada()) {
    if (aoComecar) atual.comecou ? aoComecar() : atual.aoComecar.push(aoComecar)
    return
  }
  vez++
  dizer(texto, aoComecar)
}

/**
 * Explicação em frases: a primeira sai já; cada uma das seguintes só começa se couber até `ate`
 * (relógio de performance.now), para não atrasar o que tem hora marcada. Qualquer outra fala
 * encerra a explicação. Devolve a lista das frases ainda não ditas, que vai se esvaziando.
 */
export function narrar(frases: string[], ate = Infinity): string[] {
  const resto = [...frases]
  const primeira = resto.shift()
  if (!primeira || !vozLigada()) return resto
  falar(primeira)
  const minha = (explicacao = { vez: ++vez, resto })
  const seguir = () => {
    if (minha.vez !== vez || !resto.length) return
    if (!vozOcupada()) {
      if (performance.now() + demora + resto[0].length * porLetra > ate) {
        explicacao = null
        return
      }
      dizer(resto.shift()!)
    }
    setTimeout(seguir, 100)
  }
  if (resto.length) setTimeout(seguir, 100)
  return resto
}

/** Fala só se não houver outra frase ou explicação em andamento, para não cortar a anterior. */
export function falarSeLivre(texto: string) {
  if (vozOcupada() || (explicacao?.vez === vez && explicacao.resto.length)) return
  falar(texto)
}

export function calar() {
  vez++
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
