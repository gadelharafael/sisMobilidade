import { lerDados } from './armazenamento.ts'

/** Orientação falada: durante o exercício não dá para ficar olhando a tela. */
export function falar(texto: string) {
  if (!lerDados().voz || !('speechSynthesis' in window)) return
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  const voz = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase() === 'pt-br')
  if (voz) fala.voice = voz
  speechSynthesis.cancel()
  speechSynthesis.speak(fala)
}

/** Fala só se não houver outra frase em andamento, para não cortar a anterior. */
export function falarSeLivre(texto: string) {
  if ('speechSynthesis' in window && !speechSynthesis.speaking && !speechSynthesis.pending) falar(texto)
}

export function calar() {
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}
