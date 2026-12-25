import { useCallback, useEffect, useRef, useState } from 'react'
import type { Marco } from './geometria.ts'
import { carregarModelo } from './modelo.ts'

export type Quadro = { agora: number; largura: number; altura: number; marcos: Marco[] | null }
export type StatusCamera = 'desligada' | 'carregando' | 'ligada' | 'erro'

function mensagemDaCamera(erro: unknown) {
  const nome = erro instanceof DOMException ? erro.name : ''
  if (nome === 'NotAllowedError') return 'Câmera bloqueada: libere-a'
  if (nome === 'NotFoundError') return 'Nenhuma câmera encontrada'
  if (nome === 'NotReadableError') return 'Câmera em uso por outro app'
  return 'Não abriu. Tente de novo'
}

/** Liga a câmera, roda o modelo a cada quadro novo e entrega os marcos ao chamador. */
export function usePoseCamera(aoReceber: (quadro: Quadro) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<StatusCamera>('desligada')
  const [erro, setErro] = useState('')
  const aoReceberRef = useRef(aoReceber)
  const sessaoRef = useRef(0)
  const encerrarRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    aoReceberRef.current = aoReceber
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

  const ligar = useCallback(async () => {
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
      fluxo = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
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

    let pedido = 0
    let ultimoTempo = -1
    let vivo = true
    let trava: WakeLockSentinel | null = null

    encerrarRef.current = () => {
      vivo = false
      cancelAnimationFrame(pedido)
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

    const passo = () => {
      if (!vivo) return
      if (video.readyState >= 2 && video.videoWidth && video.currentTime !== ultimoTempo) {
        ultimoTempo = video.currentTime
        const agora = performance.now()
        let saida: ReturnType<typeof modelo.detectForVideo>
        try {
          saida = modelo.detectForVideo(video, agora)
        } catch {
          encerrarRef.current?.()
          falhar('Análise parou. Religue')
          return
        }
        aoReceberRef.current({
          agora,
          largura: video.videoWidth,
          altura: video.videoHeight,
          marcos: saida.landmarks[0] ?? null,
        })
      }
      pedido = requestAnimationFrame(passo)
    }
    pedido = requestAnimationFrame(passo)
  }, [soltar])

  return { videoRef, status, erro, ligar, parar }
}
