// A aba Simetria reúne as duas avaliações do corpo: os dois lados em movimento e o raio-X parado.
import { useState } from 'react'
import type { Aba } from '../App.tsx'
import { Icone } from '../componentes/Icone.tsx'
import { RaioX } from './RaioX.tsx'
import { Simetria } from './Simetria.tsx'

export function Avaliacao({ irPara }: { irPara: (aba: Aba) => void }) {
  const [modo, setModo] = useState<'lados' | 'raiox'>('lados')
  return (
    <div className="tela-avaliacao">
      <div className="tipos tipos--dois" role="group" aria-label="Tipo de avaliação">
        <button className="chip" aria-pressed={modo === 'lados'} onClick={() => setModo('lados')}>
          <Icone nome="balance" tamanho={17} /> Dois lados
        </button>
        <button className="chip" aria-pressed={modo === 'raiox'} onClick={() => setModo('raiox')}>
          <Icone nome="accessibility_new" tamanho={17} /> Raio-X da postura
        </button>
      </div>
      {modo === 'lados' ? <Simetria irPara={irPara} /> : <RaioX />}
    </div>
  )
}
