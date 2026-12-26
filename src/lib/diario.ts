// Diário da câmera: o que aconteceu com a imagem, a voz e a IA neste aparelho. Como o app não é
// testado num iPhone de verdade, é o que mostra por que algo travou: aparece em #diagnostico.
// Fica só no aparelho: nada é enviado.
const CHAVE = 'sismobilidade:diario'
const MAXIMO = 160

const guardado = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as string[]
  } catch {
    return []
  }
}

let linhas = guardado()

export function anotar(texto: string) {
  linhas.push(`${new Date().toTimeString().slice(0, 8)} ${texto}`)
  if (linhas.length > MAXIMO) linhas = linhas.slice(-MAXIMO)
  try {
    localStorage.setItem(CHAVE, JSON.stringify(linhas))
  } catch {
    // Sem armazenamento, o diário vale até a página fechar.
  }
}

export function lerDiario() {
  const versao = import.meta.url.split('/').pop()
  return [`versão ${versao}`, navigator.userAgent, `tela ${innerWidth}x${innerHeight}`, ...linhas].join('\n')
}

if (typeof window !== 'undefined' && window.addEventListener) {
  anotar('app aberto')
  window.addEventListener('error', (e) => anotar(`erro: ${e.message}`))
  window.addEventListener('unhandledrejection', (e) => anotar(`erro: ${String(e.reason).slice(0, 120)}`))
}
