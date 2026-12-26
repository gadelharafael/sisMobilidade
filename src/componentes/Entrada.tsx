// Primeira tela de quem vai testar: nome e e-mail, com o aceite. Não mostra ninguém nem os totais.
import { useState, type FormEvent } from 'react'
import { emailValido, limparEmail, limparNome, nomeValido, type Pessoa } from '../lib/cadastro.ts'
import { Icone } from './Icone.tsx'

type Props = { aoEntrar: (pessoa: Pessoa) => void; aoAbrirAdm: () => void }

export function Entrada({ aoEntrar, aoAbrirAdm }: Props) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [aceito, setAceito] = useState(false)
  const pronto = nomeValido(nome) && emailValido(email) && aceito

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (pronto) aoEntrar({ nome: limparNome(nome), email: limparEmail(email), ultimoAcesso: 0 })
  }

  return (
    <main className="entrada">
      <form onSubmit={enviar}>
        <span className="selo selo--grande">
          <Icone nome="accessibility_new" tamanho={28} />
        </span>
        <h2>sisMobilidade</h2>
        <label>
          Nome
          <input type="text" autoComplete="name" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} required />
        </label>
        <label>
          E-mail
          <input type="email" autoComplete="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmail(limparEmail(email))} required />
        </label>
        <label className="aceite">
          <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
          <span>Aceito enviar nome e e-mail</span>
        </label>
        <button className="botao botao--principal botao--largo" disabled={!pronto}>
          <Icone nome="play_arrow" /> Entrar
        </button>
        <p className="nota">Só o criador vê. Saúde não é enviada.</p>
        <button type="button" className="ligacao" onClick={aoAbrirAdm}>
          Administrador
        </button>
      </form>
    </main>
  )
}
