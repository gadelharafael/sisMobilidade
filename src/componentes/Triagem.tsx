// Checagem de sinais de alerta antes de treinar.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { atualizar, useDados } from '../lib/armazenamento.ts'
import { Icone } from './Icone.tsx'

const SINAIS = [
  { id: 'urina', texto: 'Sem controle de urina ou fezes', urgente: true },
  { id: 'sela', texto: 'Dormência na virilha', urgente: true },
  { id: 'fraqueza', texto: 'Perna cada vez mais fraca', urgente: true },
  { id: 'irradia', texto: 'Dor ou formigamento na perna', urgente: false },
  { id: 'febre', texto: 'Febre junto com a dor', urgente: false },
  { id: 'peso', texto: 'Perda de peso sem explicação', urgente: false },
  { id: 'trauma', texto: 'Dor após queda ou batida', urgente: false },
  { id: 'noite', texto: 'Dor à noite ou em repouso', urgente: false },
]

export function alertaDe(sinais: string[]) {
  if (SINAIS.some((s) => s.urgente && sinais.includes(s.id))) {
    return { urgente: true, texto: 'Urgência: vá ao pronto-socorro' }
  }
  if (sinais.length) {
    return { urgente: false, texto: 'Procure avaliação antes de treinar' }
  }
  return null
}

export function Triagem({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { triagem } = useDados()
  const [marcados, setMarcados] = useState<string[]>(triagem?.sinais ?? [])

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (aberta && !dialogo.open) dialogo.showModal()
    if (!aberta && dialogo.open) dialogo.close()
  }, [aberta])

  const salvar = (e: FormEvent) => {
    e.preventDefault()
    atualizar((d) => ({ ...d, triagem: { data: new Date().toISOString(), sinais: marcados } }))
    aoFechar()
  }

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="triagem-titulo"
      onCancel={(e) => (triagem ? undefined : e.preventDefault())}
      onClose={aoFechar}
    >
      <form onSubmit={salvar}>
        <span className="selo selo--grande">
          <Icone nome="health_and_safety" tamanho={30} />
        </span>
        <h2 id="triagem-titulo">Antes de começar</h2>
        <p>O app não substitui o médico</p>
        <p>Marque o que você tem hoje:</p>
        <ul className="sinais">
          {SINAIS.map((s) => (
            <li key={s.id}>
              <label>
                <input
                  type="checkbox"
                  checked={marcados.includes(s.id)}
                  onChange={(e) =>
                    setMarcados((atual) => (e.target.checked ? [...atual, s.id] : atual.filter((id) => id !== s.id)))
                  }
                />
                <span>{s.texto}</span>
              </label>
            </li>
          ))}
        </ul>
        <button type="submit" className="botao botao--principal botao--largo">
          <Icone nome="check_circle" />
          {marcados.length ? 'Salvar o que marquei' : 'Não tenho nenhum destes'}
        </button>
      </form>
    </dialog>
  )
}
