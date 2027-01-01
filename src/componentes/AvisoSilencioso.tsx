import { useDados } from '../lib/armazenamento.ts'
import { Icone } from './Icone.tsx'

/**
 * No modo silencioso o celular não solta a voz do app: avisa onde ela começa.
 * Some com a voz desligada.
 */
export function AvisoSilencioso() {
  const { voz } = useDados()
  if (!voz) return null
  return (
    <p className="aviso-silencioso">
      <Icone nome="volume_off" tamanho={16} />
      <span>Tire o celular do silencioso para ouvir a voz</span>
    </p>
  )
}
