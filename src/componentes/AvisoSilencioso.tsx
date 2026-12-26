import { useDados } from '../lib/armazenamento.ts'
import { Icone } from './Icone.tsx'

/**
 * No modo silencioso o celular pode não soltar a voz do app: avisa onde ela começa.
 * Some com a voz desligada, a não ser que `sempre` (treino e yoga ligam a voz ao começar).
 */
export function AvisoSilencioso({ sempre = false }: { sempre?: boolean }) {
  const { voz } = useDados()
  if (!voz && !sempre) return null
  return (
    <p className="aviso-silencioso">
      <Icone nome="volume_off" tamanho={16} />
      <span>Tire o celular do silencioso para ter som</span>
    </p>
  )
}
