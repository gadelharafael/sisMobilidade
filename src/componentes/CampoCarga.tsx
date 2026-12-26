// O peso da série, informado pela pessoa (a câmera não vê a carga).
import type { Equipamento } from '../dados/academia.ts'
import { decimal, lerPeso } from '../lib/formato.ts'
import { Icone } from './Icone.tsx'

const ROTULO: Record<Equipamento, string> = {
  barra: 'Carga na barra',
  halteres: 'Carga por halter',
  maquina: 'Carga na máquina',
  corpo: '',
}

type Props = { equipamento: Equipamento; passo: number; valor: string; aoMudar: (valor: string) => void }

export function CampoCarga({ equipamento, passo, valor, aoMudar }: Props) {
  const mudar = (delta: number) => {
    const nova = Math.max(0, Math.round((lerPeso(valor) + delta) * 10) / 10)
    aoMudar(nova ? decimal(nova) : '')
  }
  return (
    <div className="campo-carga">
      <label htmlFor="carga">{ROTULO[equipamento]}</label>
      <button className="botao-icone" onClick={() => mudar(-passo)} aria-label="Menos carga">
        <Icone nome="remove" />
      </button>
      <input id="carga" inputMode="decimal" placeholder="0" value={valor} onChange={(e) => aoMudar(e.target.value)} />
      <span>kg</span>
      <button className="botao-icone" onClick={() => mudar(passo)} aria-label="Mais carga">
        <Icone nome="add" />
      </button>
    </div>
  )
}
