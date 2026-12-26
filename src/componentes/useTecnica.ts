// Câmera (ou vídeo) de corrida e pedalada: desenha o esqueleto, junta os quadros, mostra o que
// está medindo e, de vez em quando, corrige ou incentiva por voz.
import { useRef, useState } from 'react'
import { avaliarTecnica, coletar, novaColeta, oQueFalta, type Tecnica } from '../analise/cardio.ts'
import type { Modalidade } from '../dados/cardio.ts'
import { falarSeLivre } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro } from '../pose/usePoseCamera.ts'
import type { Faixa } from './Palco.tsx'

type AoVivo = { tecnica: Tecnica | null; falta: string; progresso: number }

const INICIO: AoVivo = { tecnica: null, falta: 'Mostre o corpo inteiro', progresso: 0 }
/** Ao vivo, a avaliação é do que foi feito há pouco. */
const JANELA = 15_000
const ENTRE_FALAS = 20_000
const relogios = () => ({ avaliado: 0, falado: -Infinity, ultimo: 0 })

export function useTecnica(modalidade: Modalidade, aoTerminar?: () => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const coletaRef = useRef(novaColeta())
  const relogiosRef = useRef(relogios())
  const [aoVivo, setAoVivo] = useState(INICIO)

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, camera.fonte === 'frontal')
    coletar(coletaRef.current, corpo, q.agora)
    const r = relogiosRef.current
    r.ultimo = q.agora
    if (q.agora - r.avaliado < 1000) return
    r.avaliado = q.agora
    const tecnica = avaliarTecnica(coletaRef.current, modalidade, q.agora - JANELA)
    const falta = oQueFalta(coletaRef.current)
    setAoVivo({ tecnica, falta: falta.startsWith('Pouco') ? 'Medindo o movimento…' : falta, progresso: q.progresso ?? 0 })
    if (tecnica && q.agora - r.falado > ENTRE_FALAS) {
      r.falado = q.agora
      // A voz também conta o ritmo: passos ou pedaladas por minuto.
      const ritmo = `${tecnica.cadencia} ${modalidade === 'corrida' ? 'passos' : 'pedaladas'} por minuto`
      falarSeLivre(tecnica.itens.find((i) => i.conselho)?.conselho ?? `Boa técnica: ${ritmo}.`)
    }
  }

  const camera = usePoseCamera(aoReceber, { aoTerminar })

  const reiniciar = () => {
    coletaRef.current = novaColeta()
    relogiosRef.current = relogios()
    setAoVivo(INICIO)
  }

  /** O vídeo gravado vale inteiro; ao vivo, o último minuto. */
  const avaliar = () =>
    avaliarTecnica(coletaRef.current, modalidade, camera.fonte === 'video' ? 0 : relogiosRef.current.ultimo - 60_000)

  const ligada = camera.status === 'ligada'
  const conselho = aoVivo.tecnica?.itens.find((i) => i.conselho)?.conselho
  const faixa: Faixa = !ligada
    ? { tom: 'guia', icone: 'videocam', texto: modalidade === 'corrida' ? 'Celular de lado, a 3 m' : 'Celular de lado, a 2 m' }
    : !aoVivo.tecnica
      ? { tom: 'guia', icone: 'accessibility_new', texto: aoVivo.falta }
      : conselho
        ? { tom: 'alerta', icone: 'warning', texto: conselho }
        : { tom: 'ok', icone: 'check_circle', texto: 'Boa técnica' }
  const passo =
    camera.fonte === 'video'
      ? aoVivo.progresso
        ? `${Math.round(aoVivo.progresso * 100)}%`
        : undefined
      : aoVivo.tecnica
        ? `${aoVivo.tecnica.cadencia} ${modalidade === 'corrida' ? 'ppm' : 'rpm'}`
        : undefined

  return { camera, canvasRef, faixa, passo, ligada, reiniciar, avaliar, oQueFalta: () => oQueFalta(coletaRef.current) }
}
