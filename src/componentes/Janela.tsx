// Janela simples sobre a tela, com título e botão de fechar.
import { useEffect, useRef, type ReactNode } from 'react'
import { calar } from '../lib/voz.ts'
import { Icone } from './Icone.tsx'

type Props = { titulo: string; subtitulo?: string; className?: string; aoFechar: () => void; children: ReactNode }

export function Janela({ titulo, subtitulo, className = '', aoFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
    return calar
  }, [])

  return (
    <dialog ref={ref} className={`modal player ${className}`} aria-label={titulo} onClose={(e) => e.target === e.currentTarget && aoFechar()}>
      <header>
        <div>
          <h2>{titulo}</h2>
          {subtitulo ? <small>{subtitulo}</small> : null}
        </div>
        <button className="botao-icone" onClick={aoFechar} aria-label="Fechar">
          <Icone nome="close" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
