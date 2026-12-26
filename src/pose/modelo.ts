// Carrega o modelo que encontra o corpo. No Android e no computador ele roda numa "worker", fora da
// tela principal, para a câmera, os botões e a voz não engasgarem enquanto a imagem é analisada. No
// iPhone, e onde a worker não for aceita, roda na própria tela.
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Pedido, Resposta } from './analisador.worker.ts'
import Analisador from './analisador.worker.ts?worker'
import { anotar } from '../lib/diario.ts'
import type { Marco } from './geometria.ts'

// Modelos oficiais do Google. O navegador baixa no primeiro uso e guarda em cache.
// "full" é o mais preciso (~9 MB); "lite" (~6 MB) é a saída para aparelhos lentos.
export type Variante = 'full' | 'lite'

export type Analise = { marcos: Marco[] | null; custo: number }
export type Modelo = {
  /** Encontra o corpo no quadro que o vídeo mostra; null se o quadro não pôde ser lido. */
  analisar(video: HTMLVideoElement, agora: number): Promise<Analise | null>
  /** A análise corre fora da tela principal. `custo` é o tempo dela em ms. */
  separado: boolean
}

const url = (v: Variante) =>
  `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${v}/float16/latest/pose_landmarker_${v}.task`

/** A worker resolve endereços a partir dela mesma: vai o endereço completo. */
const pastaDoWasm = () => new URL(`${import.meta.env.BASE_URL}mediapipe/wasm`, location.href).href

/* ---------------- fora da tela principal ---------------- */

/** Sem resposta neste tempo, a análise separada é dada como perdida (ms). */
const ESPERA_DA_CARGA = 60_000
const ESPERA_DO_QUADRO = 10_000

type SemId<T> = T extends unknown ? Omit<T, 'id'> : never

function abrirCanal() {
  const worker = new Analisador()
  const esperando = new Map<number, { responder: (r: Resposta) => void; falhar: (e: Error) => void }>()
  let ultimo = 0
  let encerrada = false

  const encerrar = () => {
    encerrada = true
    worker.terminate()
    for (const p of [...esperando.values()]) p.falhar(new Error('A análise separada parou'))
  }
  worker.onmessage = ({ data }: MessageEvent<Resposta>) => esperando.get(data.id)?.responder(data)
  worker.onerror = encerrar

  const pedir = (pedido: SemId<Pedido>, prazo: number, transferir: Transferable[] = []) =>
    new Promise<Resposta>((ok, no) => {
      if (encerrada) return no(new Error('A análise separada parou'))
      const id = ++ultimo
      let relogio = 0
      const fim = () => {
        clearTimeout(relogio)
        esperando.delete(id)
      }
      const vencer = () => {
        // Com o app em segundo plano o celular congela tudo: o prazo recomeça.
        if (document.visibilityState === 'hidden') relogio = window.setTimeout(vencer, prazo)
        else {
          fim()
          no(new Error('A análise separada não respondeu'))
        }
      }
      relogio = window.setTimeout(vencer, prazo)
      esperando.set(id, {
        responder: (r) => {
          fim()
          if (r.erro) no(new Error(r.erro))
          else ok(r)
        },
        falhar: (e) => {
          fim()
          no(e)
        },
      })
      worker.postMessage({ ...pedido, id }, transferir)
    })

  return { pedir, encerrar }
}

/**
 * No iPhone (motor WebKit), copiar cada quadro do vídeo para a worker é lento (bug 234920 do WebKit):
 * lá a análise lê o vídeo direto, na própria tela.
 */
const noWebKit = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.vendor.startsWith('Apple')

const suportaSeparar = () =>
  !noWebKit() && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function'

/** Depois de falhar duas vezes neste aparelho, a análise fica na tela principal. */
let falhas = 0
let separado: { pronto: Promise<Modelo>; canal: ReturnType<typeof abrirCanal>; variante: Variante } | null = null

function descartarSeparado() {
  falhas++
  separado?.canal.encerrar()
  separado = null
}

function carregarSeparado(variante: Variante): Promise<Modelo> {
  if (separado) {
    const atual = separado
    if (variante !== 'lite' || atual.variante === 'lite') return atual.pronto
    atual.variante = 'lite'
    // Se a troca falhar, o modelo que já estava segue valendo.
    return atual.pronto.then((m) =>
      atual.canal.pedir({ tipo: 'carregar', modelo: url('lite'), wasm: pastaDoWasm() }, ESPERA_DA_CARGA).then(
        () => m,
        () => m,
      ),
    )
  }

  const canal = abrirCanal()
  // Quadros seguidos que o navegador não deixou copiar.
  let semCopia = 0
  // Vezes em que o corpo apareceu. No começo a placa de vídeo ainda prepara o modelo, e uma
  // análise pode levar muitos segundos (a imagem segue livre): o prazo é o da carga.
  let vistas = 0
  const modelo: Modelo = {
    separado: true,
    async analisar(video, agora) {
      let quadro: ImageBitmap
      try {
        quadro = await createImageBitmap(video)
        semCopia = 0
      } catch (erro) {
        if (++semCopia < 30) return null
        descartarSeparado()
        throw erro
      }
      try {
        const prazo = vistas < 3 ? ESPERA_DA_CARGA : ESPERA_DO_QUADRO
        const r = await canal.pedir({ tipo: 'quadro', quadro, agora }, prazo, [quadro])
        if (r.marcos) vistas++
        return { marcos: r.marcos ?? null, custo: r.custo ?? 0 }
      } catch (erro) {
        if (separado?.canal === canal) descartarSeparado()
        throw erro
      }
    },
  }
  const pronto = canal.pedir({ tipo: 'carregar', modelo: url(variante), wasm: pastaDoWasm() }, ESPERA_DA_CARGA).then(
    () => modelo,
    (erro: unknown) => {
      if (separado?.canal === canal) descartarSeparado()
      throw erro
    },
  )
  separado = { pronto, canal, variante }
  return pronto
}

/* ---------------- na própria tela ---------------- */

const promessas: Partial<Record<Variante, Promise<PoseLandmarker>>> = {}

async function criarNaTela(variante: Variante) {
  const inicio = performance.now()
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const arquivos = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe/wasm`)
  const opcoes = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: url(variante), delegate },
    runningMode: 'VIDEO' as const,
    numPoses: 1,
  })
  const pronta = (onde: string) => anotar(`IA carregada (${variante}, ${onde}) em ${((performance.now() - inicio) / 1000).toFixed(1)} s`)
  try {
    const marcador = await PoseLandmarker.createFromOptions(arquivos, opcoes('GPU'))
    pronta('GPU')
    return marcador
  } catch (erro) {
    anotar(`IA sem GPU: ${String(erro).slice(0, 120)}`)
    const marcador = await PoseLandmarker.createFromOptions(arquivos, opcoes('CPU'))
    pronta('CPU')
    return marcador
  }
}

async function carregarNaTela(variante: Variante): Promise<Modelo> {
  const marcador = await (promessas[variante] ??= criarNaTela(variante).catch((erro: unknown) => {
    delete promessas[variante]
    throw erro
  }))
  return {
    separado: false,
    async analisar(video, agora) {
      const antes = performance.now()
      const saida = marcador.detectForVideo(video, agora)
      return { marcos: saida.landmarks[0] ?? null, custo: performance.now() - antes }
    },
  }
}

/** Carrega uma vez só; o MediaPipe só é baixado quando a câmera é usada. */
export async function carregarModelo(variante: Variante = 'full'): Promise<Modelo> {
  if (falhas < 2 && suportaSeparar()) {
    try {
      return await carregarSeparado(variante)
    } catch (erro) {
      // Este aparelho não aceitou a análise separada: segue na tela, como antes.
      console.warn('Análise separada indisponível:', erro)
    }
  }
  return carregarNaTela(variante)
}
