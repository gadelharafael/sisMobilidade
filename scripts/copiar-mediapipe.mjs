// Copia o WebAssembly do MediaPipe para public/, para o app não depender de CDN.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const origem = join(raiz, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm')
const destino = join(raiz, 'public', 'mediapipe', 'wasm')

if (existsSync(origem)) {
  rmSync(destino, { recursive: true, force: true })
  mkdirSync(destino, { recursive: true })
  // Só o par que o app carrega; as outras variantes dobrariam o tamanho do site.
  for (const nome of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
    cpSync(join(origem, nome), join(destino, nome))
  }
  console.log('MediaPipe: wasm copiado para public/mediapipe/wasm')
} else {
  console.warn('MediaPipe: pasta wasm não encontrada em node_modules')
}
