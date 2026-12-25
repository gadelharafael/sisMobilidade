import { useCallback, useEffect, useRef, useState } from 'react'
import type { Marco } from './geometria.ts'
import { carregarModelo, type Variante } from './modelo.ts'

export type Quadro = { agora: number; largura: number; altura: number; marcos: Marco[] | null }
export type StatusCamera = 'desligada' | 'carregando' | 'ligada' | 'erro'
type Opcoes = {
  /** Quantas análises por segundo; lido a cada quadro. */
  quadrosPorSegundo?: () => number
}

const noCelular = () => window.matchMedia('(pointer: coarse)').matches

/**
 * No celular, 640×480: o modelo reduz a imagem de qualquer forma, e menos pixels esquentam
 * menos o aparelho. O formato 4:3 também enquadra mais do corpo que o 16:9.
 */
const restricoes = (): MediaTrackConstraints => ({
  facingMode: 'user',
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
 * Liga a câmera, roda o modelo e entrega os marcos. Para não travar no celular, limita as
 * análises por segundo, troca para o modelo leve se estiver lento e religa se o vídeo congelar.
 * O elemento de vídeo nunca deve ser escondido com a câmera ligada (bug do Safari no iPhone).
 */
export function usePoseCamera(aoReceber: (quadro: Quadro) => void, opcoes?: Opcoes) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<StatusCamera>('desligada')
  const [erro, setErro] = useState('')
  const aoReceberRef = useRef(aoReceber)
  const ritmoRef = useRef(opcoes?.quadrosPorSegundo)
  const sessaoRef = useRef(0)
  const encerrarRef = useRef<(() => void) | null>(null)
  const religarRef = useRef<(tentativa: number) => void>(() => {})

  useEffect(() => {
    aoReceberRef.current = aoReceber
    ritmoRef.current = opcoes?.quadrosPorSegundo
  })

  const soltar = useCallback(() => {
    sessaoRef.current++
    encerrarRef.current?.()
    encerrarRef.current = null
  }, [])

  const parar = useCallback(() => {
    soltar()
    setStatus('desligada')
  }, [soltar])

  useEffect(() => soltar, [soltar])

  const abrir = useCallback(
    async (tentativa: number) => {
      soltar()
      const sessao = sessaoRef.current
      const falhar = (mensagem: string) => {
        if (sessao !== sessaoRef.current) return
        setErro(mensagem)
        setStatus('erro')
      }
      setErro('')
      if (!navigator.mediaDevices?.getUserMedia) {
        falhar('Use o endereço https')
        return
      }
      setStatus('carregando')

      // O modelo começa a carregar enquanto o navegador pede a permissão da câmera.
      const modeloPromessa = carregarModelo()
      modeloPromessa.catch(() => {})

      let fluxo: MediaStream
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({ video: restricoes(), audio: false })
      } catch (e) {
        falhar(mensagemDaCamera(e))
        return
      }
      const soltarFluxo = () => fluxo.getTracks().forEach((t) => t.stop())

      let modelo: Awaited<typeof modeloPromessa>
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
      let variante: Variante = 'full'
      let trocando = false
      let custoTotal = 0
      let analises = 0
      let teto = Infinity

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
        trava?.release().catch(() => {})
      }

      video.srcObject = fluxo
      try {
        await video.play()
      } catch {
        falhar('O vídeo não abriu')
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

      const agendar = () => {
        pedido = porQuadroDoVideo ? video.requestVideoFrameCallback(passo) : requestAnimationFrame(passo)
      }
      const passo = () => {
        if (!vivo) return
        const agora = performance.now()
        ultimoSinal = agora
        const porSegundo = Math.min(ritmoRef.current?.() ?? (noCelular() ? 20 : 30), teto)
        const novo = porQuadroDoVideo || video.currentTime !== ultimoTempo
        if (video.videoWidth && novo && agora - ultimaAnalise >= 1000 / porSegundo - 4) {
          ultimaAnalise = agora
          ultimoTempo = video.currentTime
          let saida: ReturnType<typeof modelo.detectForVideo>
          try {
            saida = modelo.detectForVideo(video, agora)
          } catch {
            encerrarRef.current?.()
            falhar('Análise parou. Religue')
            return
          }
          // A cada 30 análises, vê se o aparelho está dando conta.
          custoTotal += performance.now() - agora
          if (++analises === 30) {
            const medio = custoTotal / analises
            custoTotal = 0
            analises = 0
            if (medio > 45 && variante === 'full' && !trocando) {
              trocando = true
              carregarModelo('lite').then(
                (leve) => {
                  if (vivo) {
                    modelo = leve
                    variante = 'lite'
                  }
                },
                () => {},
              )
            } else if (medio > 60) teto = 12
          }
          aoReceberRef.current({
            agora,
            largura: video.videoWidth,
            altura: video.videoHeight,
            marcos: saida.landmarks[0] ?? null,
          })
        }
        agendar()
      }
      agendar()

      // Se o iPhone congelar o vídeo (ligação, troca de app), tenta retomar e depois religa.
      document.addEventListener('visibilitychange', aoVoltar)
      vigia = window.setInterval(() => {
        if (document.visibilityState !== 'visible') {
          ultimoSinal = performance.now()
          return
        }
        const parado = performance.now() - ultimoSinal
        if (fluxo.getVideoTracks()[0]?.readyState === 'ended' || parado > 7000) {
          if (tentativa < 2) religarRef.current(tentativa + 1)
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
    religarRef.current = (tentativa) => void abrir(tentativa)
  }, [abrir])

  const ligar = useCallback(() => abrir(0), [abrir])

  return { videoRef, status, erro, ligar, parar }
}
