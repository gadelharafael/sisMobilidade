// A câmera é aberta uma vez e reaproveitada pelas telas: no iPhone, cada pedido novo ao navegador
// pode abrir outra vez a pergunta de permissão, além de demorar para religar. Sem uso, desliga sozinha.

/** Quanto a câmera fica aberta depois da última tela que a usou (ms). */
const GUARDAR = 5 * 60_000

type Aberta = { traseira: boolean; pedido: Promise<MediaStream>; fluxo?: MediaStream }

let aberta: Aberta | null = null
let relogio = 0
/** Conta quem pediu a câmera: só o último, ao soltar, começa a contar o tempo sem uso. */
let vez = 0

const trilhasParadas = (fluxo: MediaStream) => fluxo.getVideoTracks().every((t) => t.readyState !== 'live')
const parar = (fluxo: MediaStream) => fluxo.getTracks().forEach((t) => t.stop())

function pedirAoNavegador(traseira: boolean, video: MediaTrackConstraints): Aberta {
  const nova: Aberta = { traseira, pedido: navigator.mediaDevices.getUserMedia({ video, audio: false }) }
  nova.pedido.then(
    (fluxo) => {
      nova.fluxo = fluxo
      // Desligada enquanto a pergunta ainda estava na tela.
      if (aberta !== nova) parar(fluxo)
    },
    () => {
      if (aberta === nova) aberta = null
    },
  )
  return nova
}

/** Entrega a câmera já aberta, ou pede ao navegador. `soltar` avisa que a tela não usa mais. */
export async function abrirCamera(traseira: boolean, video: MediaTrackConstraints) {
  clearTimeout(relogio)
  const minha = ++vez
  const serve = aberta && aberta.traseira === traseira && !(aberta.fluxo && trilhasParadas(aberta.fluxo))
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
