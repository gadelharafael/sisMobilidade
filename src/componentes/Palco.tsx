import type { CSSProperties, RefObject } from 'react'
import type { StatusCamera } from '../pose/usePoseCamera.ts'
import { Icone, type NomeIcone } from './Icone.tsx'

export type Faixa = { texto: string; tom: 'guia' | 'alerta' | 'ok'; icone: NomeIcone }

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  status: StatusCamera
  erro: string
  proporcao: number
  convite: string
  faixa: Faixa
  aoLigar: () => void
}

/** Câmera espelhada com a grade do simetrógrafo por cima. */
export function Palco({ videoRef, canvasRef, status, erro, proporcao, convite, faixa, aoLigar }: Props) {
  const ligada = status === 'ligada'
  return (
    <section className="palco cartao" aria-label="Câmera">
      <div className="quadro" style={{ '--proporcao': ligada ? proporcao : undefined } as CSSProperties}>
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} hidden={!ligada} />
        <div className="simetrografo" aria-hidden="true" />
        {ligada ? null : (
          <div className="quadro-vazio">
            <span className="selo selo--grande">
              <Icone nome="videocam" tamanho={30} />
            </span>
            <p>{convite}</p>
            {status === 'erro' ? (
              <p className="erro" role="alert">
                {erro}
              </p>
            ) : null}
            <button className="botao botao--principal" onClick={aoLigar} disabled={status === 'carregando'}>
              <Icone nome={status === 'carregando' ? 'timer' : 'play_arrow'} />
              {status === 'carregando' ? 'Preparando a câmera…' : 'Ligar câmera'}
            </button>
          </div>
        )}
      </div>
      <p className={`faixa faixa--${faixa.tom}`} role="status" aria-live="polite">
        <Icone nome={faixa.icone} tamanho={24} />
        <span>{faixa.texto}</span>
      </p>
    </section>
  )
}
