// Roda o modelo fora da tela principal: recebe um quadro da câmera por vez e devolve os pontos do corpo.
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Marco } from './geometria.ts'

export type Pedido =
  | { id: number; tipo: 'carregar'; modelo: string; wasm: string }
  | { id: number; tipo: 'quadro'; quadro: ImageBitmap; agora: number }
export type Resposta = { id: number; erro?: string; marcos?: Marco[] | null; custo?: number }

// Numa worker de módulo (o servidor de desenvolvimento) não há importScripts: o MediaPipe usa esta função.
Object.assign(self, {
  import: async (url: string) => {
    const codigo = await (await fetch(url)).text()
    // Chamada indireta: o carregador precisa declarar as suas variáveis no escopo global.
    const executar = eval
    executar(codigo)
  },
})

let modelo: PoseLandmarker | null = null

async function carregar(caminho: string, wasm: string) {
  // Já carregado: só troca o arquivo do modelo (pelo mais leve).
  if (modelo) return modelo.setOptions({ baseOptions: { modelAssetPath: caminho } })
  const arquivos = await FilesetResolver.forVisionTasks(wasm)
  const criar = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: caminho, delegate },
      // Aqui não há tela: sem este quadro de desenho, o MediaPipe falha no Chrome do iPhone.
      canvas: new OffscreenCanvas(1, 1),
      runningMode: 'VIDEO',
      numPoses: 1,
    })
  try {
    modelo = await criar('GPU')
  } catch {
    modelo = await criar('CPU')
  }
}

self.onmessage = async ({ data }: MessageEvent<Pedido>) => {
  const responder = (resposta: Omit<Resposta, 'id'>) => self.postMessage({ id: data.id, ...resposta })
  try {
    if (data.tipo === 'carregar') {
      await carregar(data.modelo, data.wasm)
      responder({})
    } else {
      const antes = performance.now()
      const saida = modelo!.detectForVideo(data.quadro, data.agora)
      responder({ marcos: saida.landmarks[0] ?? null, custo: performance.now() - antes })
    }
  } catch (erro) {
    responder({ erro: String(erro) })
  } finally {
    if (data.tipo === 'quadro') data.quadro.close()
  }
}
