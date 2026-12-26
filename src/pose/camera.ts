// A câmera é aberta uma vez e reaproveitada pelas telas: no iPhone, cada pedido novo ao navegador
// pode abrir outra vez a pergunta de permissão, além de demorar para religar. Sem uso, desliga sozinha.
// O elemento de vídeo também é um só, encaixado na tela que estiver usando a câmera.
import { anotar } from '../lib/diario.ts'

/** Quanto a câmera fica aberta depois da última tela que a usou (ms). */
const GUARDAR = 5 * 60_000

type Aberta = { traseira: boolean; pedido: Promise<MediaStream>; fluxo?: MediaStream }

let aberta: Aberta | null = null
let relogio = 0
/** Conta quem pediu a câmera: só o último, ao soltar, começa a contar o tempo sem uso. */
let vez = 0

/** Trilha encerrada, ou muda (o iPhone não volta sozinho dela): não serve mais. */
const semImagem = (fluxo: MediaStream) => fluxo.getVideoTracks().every((t) => t.readyState !== 'live' || t.muted)
const parar = (fluxo: MediaStream) => fluxo.getTracks().forEach((t) => t.stop())

/* ---------------- o vídeo ---------------- */

let elemento: HTMLVideoElement | null = null

export function videoDaCamera() {
  if (!elemento) {
    elemento = document.createElement('video')
    elemento.muted = true
    elemento.playsInline = true
    elemento.autoplay = true
    elemento.setAttribute('muted', '')
    elemento.setAttribute('playsinline', '')
  }
  return elemento
}

/**
 * No iPhone, cada fala do app pausa o vídeo da câmera (bug 218815 do WebKit), menos o que já foi
 * iniciado num toque da pessoa. Por isso o vídeo é um só e todo toque na tela passa por ele.
 */
function liberarVideo() {
  const video = videoDaCamera()
  // Um vídeo gravado, escolhido na galeria, não recomeça com um toque.
  if (!video.getAttribute('src')) video.play().catch(() => {})
}

if (typeof document !== 'undefined') {
  for (const toque of ['touchend', 'click']) document.addEventListener(toque, liberarVideo, true)
}

/* ---------------- a câmera ---------------- */

function pedirAoNavegador(traseira: boolean, video: MediaTrackConstraints): Aberta {
  anotar(`câmera: pedindo ao navegador (${traseira ? 'de trás' : 'da frente'})`)
  const nova: Aberta = { traseira, pedido: navigator.mediaDevices.getUserMedia({ video, audio: false }) }
  nova.pedido.then(
    (fluxo) => {
      nova.fluxo = fluxo
      const trilha = fluxo.getVideoTracks()[0]
      const { width, height } = trilha?.getSettings() ?? {}
      anotar(`câmera aberta ${width}x${height}${trilha?.muted ? ' muda' : ''}`)
      // Desligada enquanto a pergunta ainda estava na tela.
      if (aberta !== nova) parar(fluxo)
    },
    (erro: unknown) => {
      anotar(`câmera recusada: ${(erro as Error)?.name}`)
      if (aberta === nova) aberta = null
    },
  )
  return nova
}

/** Entrega a câmera já aberta, ou pede ao navegador. `soltar` avisa que a tela não usa mais. */
export async function abrirCamera(traseira: boolean, video: MediaTrackConstraints) {
  clearTimeout(relogio)
  const minha = ++vez
  const serve = aberta && aberta.traseira === traseira && !(aberta.fluxo && semImagem(aberta.fluxo))
  if (!serve) {
    desligarCamera()
    aberta = pedirAoNavegador(traseira, video)
  }
  const fluxo = await aberta!.pedido
  const soltar = () => {
    if (minha !== vez || !aberta) return
    clearTimeout(relogio)
    relogio = window.setTimeout(desligarCamera, GUARDAR)
  }
  return { fluxo, soltar }
}

/** Desliga agora: a pessoa pediu, ou a imagem travou. */
export function desligarCamera() {
  clearTimeout(relogio)
  const antiga = aberta
  aberta = null
  if (antiga?.fluxo) parar(antiga.fluxo)
}
