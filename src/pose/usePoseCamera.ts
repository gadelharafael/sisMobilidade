import { useCallback, useEffect, useRef, useState } from 'react'
import { abrirCamera, desligarCamera as fecharCamera } from './camera.ts'
import type { Marco } from './geometria.ts'
import { carregarModelo, variantePadrao, type Analise, type Modelo, type Variante } from './modelo.ts'

export type Quadro = {
  /** Relógio do movimento em ms: o da tela, ou o tempo do vídeo quando é um arquivo. */
  agora: number
  largura: number
  altura: number
  marcos: Marco[] | null
  /** Quanto do vídeo gravado já passou (0 a 1). */
  progresso?: number
}
export type StatusCamera = 'desligada' | 'carregando' | 'ligada' | 'erro'
/** De onde vem a imagem: a própria pessoa, alguém filmando, ou um vídeo já gravado. */
export type Fonte = { tipo: 'frontal' } | { tipo: 'traseira' } | { tipo: 'video'; arquivo: File }
type Opcoes = {
  /** Quantas análises por segundo; lido a cada quadro. */
  quadrosPorSegundo?: () => number
  /** O vídeo gravado chegou ao fim. */
  aoTerminar?: () => void
}

const noCelular = () => window.matchMedia('(pointer: coarse)').matches

/**
 * No celular, 640×480: o modelo reduz a imagem de qualquer forma, e menos pixels esquentam
 * menos o aparelho. O formato 4:3 também enquadra mais do corpo que o 16:9.
 */
const restricoes = (traseira: boolean): MediaTrackConstraints => ({
  facingMode: traseira ? 'environment' : 'user',
  width: { ideal: noCelular() ? 640 : 1280 },
  height: { ideal: noCelular() ? 480 : 720 },
  frameRate: { ideal: 30, max: 30 },
})

function mensagemDaCamera(erro: unknown) {
  const nome = erro instanceof DOMException ? erro.name : ''
  if (nome === 'NotAllowedError') return 'Câmera bloqueada: libere-a'
  if (nome === 'NotFoundError') return 'Nenhuma câmera encontrada'
  if (nome === 'NotReadableError') return 'Câmera em uso por outro app'
  return 'Não abriu. Tente de novo'
}

/**
 * Liga a câmera, roda o modelo e entrega os marcos. Para não travar no celular, analisa fora da
 * tela principal (um quadro por vez), limita as análises por segundo, troca para o modelo leve se
 * estiver lento e religa se o vídeo congelar.
 * O elemento de vídeo nunca deve ser escondido com a câmera ligada (bug do Safari no iPhone).
 */
export function usePoseCamera(aoReceber: (quadro: Quadro) => void, opcoes?: Opcoes) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<StatusCamera>('desligada')
  const [erro, setErro] = useState('')
  const [fonte, setFonte] = useState<Fonte['tipo']>('frontal')
  // Falso até a primeira análise: a imagem já aparece, mas a IA ainda está se preparando.
  const [analisou, setAnalisou] = useState(false)
  const aoReceberRef = useRef(aoReceber)
  const ritmoRef = useRef(opcoes?.quadrosPorSegundo)
  const aoTerminarRef = useRef(opcoes?.aoTerminar)
  const sessaoRef = useRef(0)
  const encerrarRef = useRef<(() => void) | null>(null)
  const religarRef = useRef<(tentativa: number, origem: Fonte) => void>(() => {})

  useEffect(() => {
    aoReceberRef.current = aoReceber
    ritmoRef.current = opcoes?.quadrosPorSegundo
    aoTerminarRef.current = opcoes?.aoTerminar
  })

  const soltar = useCallback(() => {
    sessaoRef.current++
    encerrarRef.current?.()
    encerrarRef.current = null
  }, [])

  /** Para a análise. A câmera fica aberta por um tempo, para a próxima tela não pedir de novo. */
  const parar = useCallback(() => {
    soltar()
    setStatus('desligada')
  }, [soltar])

  /** A pessoa mandou desligar: a câmera fecha na hora. */
  const desligarCamera = useCallback(() => {
    parar()
    fecharCamera()
  }, [parar])

  useEffect(() => soltar, [soltar])

  const abrir = useCallback(
    async (tentativa: number, origem: Fonte) => {
      const arquivo = origem.tipo === 'video' ? origem.arquivo : null
      soltar()
      const sessao = sessaoRef.current
      const falhar = (mensagem: string) => {
        if (sessao !== sessaoRef.current) return
        setErro(mensagem)
        setStatus('erro')
      }
      setErro('')
      setFonte(origem.tipo)
      if (!arquivo && !navigator.mediaDevices?.getUserMedia) {
        falhar('Use o endereço https')
        return
      }
      setAnalisou(false)
      setStatus('carregando')

      // O modelo começa a carregar enquanto o navegador pede a permissão da câmera.
      const modeloPromessa = carregarModelo()
      modeloPromessa.catch(() => {})

      let camera: Awaited<ReturnType<typeof abrirCamera>> | null = null
      if (!arquivo) {
        try {
          camera = await abrirCamera(origem.tipo === 'traseira', restricoes(origem.tipo === 'traseira'))
        } catch (e) {
          falhar(mensagemDaCamera(e))
          return
        }
      }
      const fluxo = camera?.fluxo ?? null
      const soltarFluxo = () => camera?.soltar()

      let modelo: Modelo
      try {
        modelo = await modeloPromessa
      } catch {
        soltarFluxo()
        falhar('Sem internet? Tente de novo')
        return
      }

      const video = videoRef.current
      if (sessao !== sessaoRef.current || !video) {
        soltarFluxo()
        return
      }

      const porQuadroDoVideo = 'requestVideoFrameCallback' in HTMLVideoElement.prototype
      let pedido = 0
      let vivo = true
      let trava: WakeLockSentinel | null = null
      let vigia = 0
      let ultimoSinal = performance.now()
      let ultimaAnalise = 0
      let ultimoTempo = -1
      let variante: Variante = variantePadrao()
      let custoTotal = 0
      // As primeiras análises preparam o aparelho e são bem mais lentas: não entram na média.
      let analises = -3
      // Analisando na própria tela do celular, 12 por segundo bastam para contar e sobram para os botões.
      let teto = !modelo.separado && noCelular() ? 12 : Infinity
      let ocupado = false
      let respondeu = false
      let acabou = false
      // No vídeo gravado, o relógio do movimento é o tempo do próprio vídeo.
      const partida = performance.now()
      const endereco = arquivo ? URL.createObjectURL(arquivo) : null

      const aoVoltar = () => {
        if (document.visibilityState !== 'visible') return
        ultimoSinal = performance.now()
        video.play().catch(() => {})
      }

      encerrarRef.current = () => {
        vivo = false
        if (porQuadroDoVideo) video.cancelVideoFrameCallback(pedido)
        else cancelAnimationFrame(pedido)
        clearInterval(vigia)
        document.removeEventListener('visibilitychange', aoVoltar)
        soltarFluxo()
        video.srcObject = null
        if (endereco) {
          video.onended = null
          video.removeAttribute('src')
          video.load()
          URL.revokeObjectURL(endereco)
        }
        trava?.release().catch(() => {})
      }

      video.srcObject = fluxo
      if (endereco) {
        video.src = endereco
        video.onended = () => {
          // Com um quadro ainda em análise, o fim espera por ele.
          if (ocupado) acabou = true
          else if (vivo) aoTerminarRef.current?.()
        }
      }
      try {
        await video.play()
      } catch {
        if (!arquivo) fecharCamera()
        falhar(arquivo ? 'Não abri este vídeo' : 'O vídeo não abriu')
        return
      }
      if (!vivo) return
      setStatus('ligada')
      // Mantém a tela do celular acesa durante o exercício.
      navigator.wakeLock?.request('screen').then(
        (t) => {
          if (vivo) trava = t
          else void t.release()
        },
        () => {},
      )

      /** A cada 30 análises, vê se o aparelho está dando conta. */
      const medir = (custo: number) => {
        if (++analises <= 0) return
        custoTotal += custo
        if (analises < 30) return
        const medio = custoTotal / analises
        custoTotal = 0
        analises = 0
        // Fora da tela principal a análise não trava nada: só troca de modelo se o desenho atrasar muito.
        if (medio > (modelo.separado ? 80 : 45) && variante === 'full') {
          variante = 'lite'
          carregarModelo('lite').then(
            (leve) => {
              if (vivo) modelo = leve
            },
            () => {},
          )
        } else if (!modelo.separado && medio > 60) teto = 12
      }

      const analisar = async (agora: number) => {
        ocupado = true
        // O que vale é o instante do quadro, não o de quando a resposta chega.
        const quadro = {
          agora: arquivo ? partida + video.currentTime * 1000 : agora,
          largura: video.videoWidth,
          altura: video.videoHeight,
          progresso: arquivo && video.duration ? video.currentTime / video.duration : undefined,
        }
        let saida: Analise | null
        try {
          saida = await modelo.analisar(video, agora)
        } catch {
          // A análise separada falhou: tenta outra vez, e por último na própria tela.
          const outro = modelo.separado && vivo ? await carregarModelo(variante).catch(() => null) : null
          if (outro) modelo = outro
          else if (vivo) {
            encerrarRef.current?.()
            falhar('Análise parou. Religue')
          }
          ocupado = false
          return
        }
        ocupado = false
        if (!vivo) return
        if (saida) {
          if (!respondeu) {
            respondeu = true
            setAnalisou(true)
          }
          medir(saida.custo)
          aoReceberRef.current({ ...quadro, marcos: saida.marcos })
        }
        if (acabou && vivo) {
          acabou = false
          aoTerminarRef.current?.()
        }
      }

      const agendar = () => {
        pedido = porQuadroDoVideo ? video.requestVideoFrameCallback(passo) : requestAnimationFrame(passo)
      }
      const passo = () => {
        if (!vivo) return
        const agora = performance.now()
        ultimoSinal = agora
        const porSegundo = Math.min(ritmoRef.current?.() ?? (noCelular() ? 20 : 30), teto)
        const novo = (porQuadroDoVideo && !arquivo) || video.currentTime !== ultimoTempo
        // Enquanto um quadro é analisado, os outros passam direto: a imagem não espera a análise.
        if (!ocupado && video.videoWidth && novo && agora - ultimaAnalise >= 1000 / porSegundo - 4) {
          ultimaAnalise = agora
          ultimoTempo = video.currentTime
          void analisar(agora)
        }
        agendar()
      }
      agendar()

      // Se o iPhone congelar o vídeo (ligação, troca de app), tenta retomar e depois religa.
      document.addEventListener('visibilitychange', aoVoltar)
      if (!fluxo) return
      let ronda = performance.now()
      vigia = window.setInterval(() => {
        const agora = performance.now()
        // Se a própria ronda atrasou, quem parou foi a tela (a análise no primeiro uso), não a câmera.
        const telaPresa = agora - ronda > 4000
        ronda = agora
        if (telaPresa || document.visibilityState !== 'visible') {
          ultimoSinal = agora
          return
        }
        const parado = agora - ultimoSinal
        if (fluxo.getVideoTracks()[0]?.readyState === 'ended' || parado > 7000) {
          // A imagem travada não é reaproveitada: religar pede a câmera de novo.
          fecharCamera()
          if (tentativa < 2) religarRef.current(tentativa + 1, origem)
          else {
            encerrarRef.current?.()
            falhar('A câmera travou. Religue')
          }
        } else if (parado > 3000) video.play().catch(() => {})
      }, 1500)
    },
    [soltar],
  )

  useEffect(() => {
    religarRef.current = (tentativa, origem) => void abrir(tentativa, origem)
  }, [abrir])

  const ligar = useCallback((origem: Fonte = { tipo: 'frontal' }) => abrir(0, origem), [abrir])

  return { videoRef, status, erro, fonte, preparando: status === 'ligada' && !analisou, ligar, parar, desligarCamera }
}
