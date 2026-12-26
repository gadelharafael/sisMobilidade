// Pede para guardar o histórico no e-mail. Como não há senha, é a própria pessoa que decide.
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

type Props = { email: string; aoResponder: (guardar: boolean) => void }

export function GuardarNoEmail({ email, aoResponder }: Props) {
  return (
    <Janela titulo="Guardar no e-mail?" subtitulo="Para ver em outros aparelhos" className="conta" aoFechar={() => aoResponder(false)}>
      <div className="conta-pessoa">
        <p>
          <b>{email}</b>
        </p>
        <p className="nota">Quem souber este e-mail vê e altera</p>
        <button type="button" className="botao botao--principal botao--largo" onClick={() => aoResponder(true)}>
          <Icone nome="check_circle" /> Guardar
        </button>
        <button type="button" className="botao botao--largo" onClick={() => aoResponder(false)}>
          Agora não
        </button>
      </div>
    </Janela>
  )
}
