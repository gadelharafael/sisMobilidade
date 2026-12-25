import type { PoseLandmarker } from '@mediapipe/tasks-vision'

// Modelo oficial do Google (~9 MB). O navegador baixa no primeiro uso e guarda em cache.
const URL_MODELO =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task'

let promessa: Promise<PoseLandmarker> | null = null

/** Carrega uma única vez; o MediaPipe só entra no pacote quando a câmera é ligada. */
export function carregarModelo() {
  promessa ??= criar().catch((erro: unknown) => {
    promessa = null
    throw erro
  })
  return promessa
}

async function criar() {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const arquivos = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe/wasm`)
  const opcoes = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: URL_MODELO, delegate },
    runningMode: 'VIDEO' as const,
    numPoses: 1,
  })
  try {
    return await PoseLandmarker.createFromOptions(arquivos, opcoes('GPU'))
  } catch {
    return await PoseLandmarker.createFromOptions(arquivos, opcoes('CPU'))
  }
}
