// As outras formas de filmar: alguém segurando o celular (câmera de trás) ou um vídeo já gravado.
// O vídeo é analisado no próprio aparelho; nada é enviado para servidor.
import type { ReactNode } from 'react'
import { falar } from '../lib/voz.ts'
import type { Fonte } from '../pose/usePoseCamera.ts'
import { Icone } from './Icone.tsx'

type Props = {
  aoEscolher: (fonte: Fonte) => void
  /** Durante um treino cronometrado só faz sentido filmar ao vivo. */
  semVideo?: boolean
  children?: ReactNode
}

export function FontesDaCamera({ aoEscolher, semVideo, children }: Props) {
  return (
    <div className="fontes">
      <button className="botao" onClick={() => aoEscolher({ tipo: 'traseira' })}>
        <Icone nome="cameraswitch" tamanho={18} /> Alguém filma
      </button>
      {semVideo ? null : (
        <label className="botao">
          <Icone nome="video_file" tamanho={18} /> Analisar vídeo
          <input
            type="file"
            accept="video/*"
            // No iPhone, a primeira fala precisa sair de um toque: este abre a galeria.
            onClick={() => falar('Escolha o vídeo.')}
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              // Permite escolher o mesmo vídeo outra vez.
              e.target.value = ''
              if (arquivo) aoEscolher({ tipo: 'video', arquivo })
            }}
          />
        </label>
      )}
      {children}
    </div>
  )
}
