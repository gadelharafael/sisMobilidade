// Endereço escondido (#diagnostico): o diário da câmera, para copiar e mandar quando algo travar.
import { useState } from 'react'
import { Icone } from '../componentes/Icone.tsx'
import { lerDiario } from '../lib/diario.ts'

export function Diagnostico() {
  const [texto, setTexto] = useState(lerDiario)
  const [copiado, setCopiado] = useState(false)
  const copiar = () => {
    const atual = lerDiario()
    setTexto(atual)
    navigator.clipboard?.writeText(atual).then(
      () => setCopiado(true),
      () => setCopiado(false),
    )
  }
  return (
    <div className="tela-diagnostico">
      <header className="topo-area">
        <a className="botao-icone" href="#inicio" aria-label="Voltar ao início">
          <Icone nome="arrow_back" />
        </a>
        <h2>Diagnóstico</h2>
      </header>
      <button className="botao botao--principal botao--largo" onClick={copiar}>
        <Icone nome={copiado ? 'check_circle' : 'share'} /> {copiado ? 'Copiado' : 'Copiar tudo'}
      </button>
      <pre>{texto}</pre>
    </div>
  )
}
