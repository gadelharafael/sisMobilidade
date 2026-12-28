import type { ReactNode, RefObject } from 'react'
import type { StatusCamera } from '../pose/usePoseCamera.ts'
import { AvisoSilencioso } from './AvisoSilencioso.tsx'
import { EscolhaDaCamera, TrocarCamera } from './EscolhaDaCamera.tsx'
import { Icone, type NomeIcone } from './Icone.tsx'

export type Faixa = { texto: string; tom: 'guia' | 'alerta' | 'ok'; icone: NomeIcone }

type Props = {
  /** Encaixa aqui o vídeo da câmera. */
  hospedar: (no: HTMLElement | null) => void
  canvasRef: RefObject<HTMLCanvasElement | null>
  status: StatusCamera
  erro: string
  convite: string
  faixa: Faixa
  /** A imagem já aparece, mas a IA ainda não analisou nenhum quadro. */
  preparando?: boolean
  passo?: string
  /** Demonstração do movimento, mostrada antes de ligar a câmera. */
  demo?: ReactNode
  aoLigar: () => void
  /** Outras formas de começar, ao lado da escolha da câmera. */
  opcoes?: ReactNode
  /** Está analisando um vídeo da galeria: não há câmera para trocar. */
  gravado?: boolean
  /** Avisa que a pessoa trocou de câmera com a imagem ligada. */
  aoTrocar?: () => void
  /** Informações desenhadas sobre a imagem. */
  children?: ReactNode
}

/** A imagem sempre inteira (sem corte), com a instrução e a grade do simetrógrafo por cima. */
export function Palco({ hospedar, canvasRef, status, erro, convite, faixa, preparando, passo, demo, aoLigar, opcoes, gravado, aoTrocar, children }: Props) {
  const ligada = status === 'ligada'
  const aviso: Faixa = preparando ? { tom: 'guia', icone: 'timer', texto: 'Preparando a IA…' } : faixa
  return (
    <section className="palco" aria-label="Câmera">
      <div className="hospedeiro" ref={hospedar} />
      <canvas ref={canvasRef} hidden={!ligada} />
      <div className="simetrografo" aria-hidden="true" />
      <p className={`faixa faixa--${aviso.tom}`} role="status" aria-live="polite">
        <Icone nome={aviso.icone} tamanho={24} />
        <span>{aviso.texto}</span>
        {ligada && passo ? <b>{passo}</b> : null}
      </p>
      {ligada ? null : (
        <div className="palco-vazio">
          {demo ?? (
            <span className="selo selo--grande">
              <Icone nome="videocam" tamanho={28} />
            </span>
          )}
          <p>{convite}</p>
          <AvisoSilencioso />
          {status === 'erro' ? (
            <p className="erro" role="alert">
              {erro}
            </p>
          ) : null}
          <button className="botao botao--principal" onClick={aoLigar} disabled={status === 'carregando'}>
            <Icone nome={status === 'carregando' ? 'timer' : 'play_arrow'} />
            {status === 'carregando' ? 'Preparando a câmera…' : 'Ligar câmera'}
          </button>
          <div className="fontes">
            <EscolhaDaCamera />
            {opcoes}
          </div>
        </div>
      )}
      {ligada && !gravado ? <TrocarCamera aoTrocar={aoTrocar} /> : null}
      {children}
    </section>
  )
}
