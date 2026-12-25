import type { PoseLandmarker } from '@mediapipe/tasks-vision'

// Modelos oficiais do Google. O navegador baixa no primeiro uso e guarda em cache.
// "full" é o mais preciso (~9 MB); "lite" (~6 MB) é a saída para aparelhos lentos.
export type Variante = 'full' | 'lite'

const url = (v: Variante) =>
  `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${v}/float16/latest/pose_landmarker_${v}.task`

const promessas: Partial<Record<Variante, Promise<PoseLandmarker>>> = {}

/** Carrega uma vez só; o MediaPipe só entra no pacote quando a câmera é usada. */
export function carregarModelo(variante: Variante = 'full') {
  return (promessas[variante] ??= criar(variante).catch((erro: unknown) => {
    delete promessas[variante]
    throw erro
  }))
}

async function criar(variante: Variante) {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const arquivos = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe/wasm`)
  const opcoes = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: url(variante), delegate },
    runningMode: 'VIDEO' as const,
    numPoses: 1,
  })
  try {
    return await PoseLandmarker.createFromOptions(arquivos, opcoes('GPU'))
  } catch {
    return await PoseLandmarker.createFromOptions(arquivos, opcoes('CPU'))
  }
}
