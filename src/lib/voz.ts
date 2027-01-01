// Voz em português. No iPhone (Safari e Chrome usam o mesmo motor) há três armadilhas:
// a primeira fala só sai se vier de um toque; com o aparelho no silencioso, a voz só é ouvida
// se a página estiver tocando som; e cortar uma fala para começar outra na hora pode engolir a nova.
// Para a voz andar junto com a tela, o app mede quanto ela demora para começar neste aparelho,
// pede as falas com hora marcada esse tanto antes e não deixa explicação longa passar do prazo.
// Para as frases saírem inteiras, só um toque ou uma troca de tela corta a fala na hora: o resto
// entra na vez, espera a frase acabar e, se ficar velho na espera, não é dito.
// Com a câmera ligada o áudio mudo não toca: no iOS 27 a fala interrompe o som da página e leva
// junto a imagem da câmera (bug 218815 do WebKit).
// Treino com música não tem voz (lib/musica.ts): assim nada interrompe o som, e o canal de áudio
// fica em 'playback' para a música sair mesmo com o iPhone no silencioso.
import { atualizar, lerDados } from './armazenamento.ts'
import { anotar } from './diario.ts'

const noIphone = () => 'audioSession' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent)

/** `inicio` é quando o som começou (0 enquanto não começa). */
type Pedido = { texto: string; inicio: number; aoComecar: (() => void)[]; fala: SpeechSynthesisUtterance }
/** O que entra na vez, sem cortar a frase em andamento. */
export type Tipo = 'urgente' | 'correcao' | 'aviso' | 'contagem'

/** Quanto cada tipo espera a frase em andamento (ms) e qual passa na frente de qual. */
const REGRAS: Record<Tipo, { espera: number; peso: number }> = {
  // Contagem final, troca de lado e respiração têm hora marcada: se não der tempo, cortam.
  urgente: { espera: 600, peso: 4 },
  correcao: { espera: 3000, peso: 3 },
  aviso: { espera: 2500, peso: 2 },
  contagem: { espera: 800, peso: 1 },
}

let silencio: HTMLAudioElement | null = null
let camera = false
let musica = false
let soltura: ReturnType<typeof setTimeout> | undefined
let agendada: ReturnType<typeof setTimeout> | undefined
// A referência guardada também impede que o navegador descarte a fala no meio.
let atual: Pedido | null = null
// A fala que espera a frase em andamento acabar, e até quando ela ainda vale.
let naVez: { texto: string; tipo: Tipo; ate: number } | null = null
let bomba: ReturnType<typeof setTimeout> | undefined
let limite = 0
let cortadoEm = -Infinity
// Cada fala nova encerra a explicação em andamento; `resto` são as frases dela ainda por dizer.
let vez = 0
let explicacao: { vez: number; resto: string[] } | null = null
// Aprendidos com o próprio aparelho: demora para começar e ritmo da voz (ms).
let demora = 0
let porLetra = 90

/** Dez segundos de silêncio em WAV (8 kHz, 8 bits): longo, para o aparelho reiniciar pouco. */
export function wavSilencioso(): Uint8Array<ArrayBuffer> {
  const amostras = 80_000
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
 * Nem todo aparelho obedece, e com a câmera ligada ele não toca: por isso a tela também avisa
 * (AvisoSilencioso). */
function manterSom() {
  if (!noIphone() || camera) return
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
  // Com música tocando, o canal é dela.
  if (!musica) sessaoDeAudio('auto')
}

/** A música do treino começou ou parou: enquanto toca, o app não fala. */
export function calarParaMusica(tocando: boolean) {
  if (musica === tocando) return
  musica = tocando
  if (!tocando) return sessaoDeAudio('auto')
  calar()
  soltarSom()
  sessaoDeAudio('playback')
}

/** A câmera entrou ou saiu de uso: enquanto estiver ligada, o app não toca o áudio mudo. */
export function cameraEmUso(ligada: boolean) {
  camera = ligada
  if (ligada) soltarSom()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') soltarSom()
  })
}

export const vozLigada = () => !musica && lerDados().voz && 'speechSynthesis' in window

/** Quanto a voz demora para começar neste aparelho (ms): as falas com hora marcada saem esse tanto antes. */
export const atrasoDaVoz = () => demora

/** Há som saindo ou para sair? Uma fala que nunca avisa que acabou só vale até o limite de tempo. */
function soando() {
  if (!('speechSynthesis' in window)) return false
  if (agendada !== undefined) return true
  // Frase que já avisou o fim não conta: há Android que segue dizendo que fala por um tempo.
  if (!atual) return false
  const sintese = window.speechSynthesis
  return (sintese.speaking || sintese.pending) && performance.now() < limite
}

/** Há fala saindo, para sair ou esperando a vez? */
export const vozOcupada = () => naVez !== null || soando()

/** Quanto falta para a frase em andamento acabar, pelo ritmo aprendido (ms). */
function falta() {
  if (!soando() || !atual) return 0
  // Um número curto ainda leva meio segundo para ser dito.
  const total = Math.max(500, atual.texto.length * porLetra) / (atual.fala.rate || 1)
  return atual.inicio ? Math.max(0, atual.inicio + total - performance.now()) : demora + total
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
  const pedido: Pedido = { texto, inicio: 0, aoComecar: aoComecar ? [aoComecar] : [], fala }
  atual = pedido
  const pedidoEm = performance.now()
  limite = pedidoEm + 5000 + texto.length * 100
  fala.onstart = () => {
    pedido.inicio = performance.now()
    const medida = pedido.inicio - pedidoEm
    // Uma demora enorme é tela apagada ou travada, não o ritmo do aparelho.
    if (medida < 2000) demora = Math.min(800, demora ? demora * 0.7 + medida * 0.3 : medida)
    anotar(`fala: ${texto.slice(0, 40)}`)
    pedido.aoComecar.splice(0).forEach((avisar) => avisar())
  }
  const acabou = () => {
    if (atual === pedido) atual = null
    // Quem estava esperando a vez sai em seguida.
    if (naVez) setTimeout(bombear, 0)
  }
  fala.onend = () => {
    const ritmo = (performance.now() - pedido.inicio) / texto.length
    // Frases curtas quase não dizem o ritmo.
    if (pedido.inicio && texto.length >= 12 && ritmo > 40 && ritmo < 200) porLetra = porLetra * 0.7 + ritmo * 0.3
    acabou()
  }
  fala.onerror = (e) => {
    anotar(`fala interrompida: ${e?.error}`)
    acabou()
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

/** Diz já, cortando o que estiver sendo dito: para toques e trocas de tela. `aoComecar` avisa quando o som começa. */
export function falar(texto: string, aoComecar?: () => void) {
  if (!vozLigada()) return
  naVez = null
  // A mesma frase já saindo não recomeça (o toque fala e a tela que abre fala de novo).
  if (atual?.texto === texto && soando()) {
    if (aoComecar) atual.inicio ? aoComecar() : atual.aoComecar.push(aoComecar)
    return
  }
  vez++
  dizer(texto, aoComecar)
}

/**
 * Fala sem cortar a frase em andamento: entra na vez. Só o urgente corta, e apenas quando a frase
 * em andamento não vai acabar a tempo.
 */
export function falarNaVez(texto: string, tipo: Tipo) {
  if (!vozLigada()) return
  if (!vozOcupada()) return falar(texto)
  if (atual?.texto === texto && soando()) return
  const { espera, peso } = REGRAS[tipo]
  // Na vez cabe uma fala só: a mais importante; entre iguais, a mais nova.
  if (naVez && REGRAS[naVez.tipo].peso > peso) return
  if (tipo === 'urgente' && falta() > espera) return falar(texto)
  // A explicação em andamento termina na frase atual.
  vez++
  naVez = { texto, tipo, ate: performance.now() + espera }
  bombear()
}

/** Entrega a fala que está esperando, assim que a voz ficar livre. */
function bombear() {
  clearTimeout(bomba)
  if (!naVez) return
  const { texto, tipo, ate } = naVez
  const tarde = performance.now() > ate
  if (soando() && !tarde) {
    bomba = setTimeout(bombear, 50)
    return
  }
  naVez = null
  // Contagem, correção ou aviso atrasado já não fazem sentido.
  if (!tarde || tipo === 'urgente') dizer(texto)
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
  falarNaVez(primeira, 'urgente')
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

/** Fala só se não houver outra frase ou explicação em andamento; senão, deixa passar. */
export function falarSeLivre(texto: string) {
  if (vozOcupada() || (explicacao?.vez === vez && explicacao.resto.length)) return
  falar(texto)
}

export function calar() {
  vez++
  naVez = null
  clearTimeout(bomba)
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
