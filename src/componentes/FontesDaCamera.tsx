// Em vez de filmar ao vivo: um vídeo já gravado, escolhido na galeria.
// O vídeo é analisado no próprio aparelho; nada é enviado para servidor.
import type { ReactNode } from 'react'
import { falar } from '../lib/voz.ts'
import type { Fonte } from '../pose/usePoseCamera.ts'
import { Icone } from './Icone.tsx'

type Props = {
  aoEscolher: (fonte: Fonte) => void
  children?: ReactNode
}

export function FontesDaCamera({ aoEscolher, children }: Props) {
  return (
    <>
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
      {children}
    </>
  )
}
