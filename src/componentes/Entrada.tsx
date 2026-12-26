// Primeira tela de quem vai testar: nome e e-mail, com o aceite, e idade, peso e altura (que ficam
// só no aparelho). Quem já tem senha entra por ela. Não mostra ninguém nem os totais.
import { useState, type FormEvent } from 'react'
import { lerPerfil } from '../dados/perfil.ts'
import { emailValido, limparEmail, limparNome, nomeValido, type Pessoa } from '../lib/cadastro.ts'
import { CamposDoCorpo, camposDe, salvarPerfil } from './DadosDoCorpo.tsx'
import { Icone } from './Icone.tsx'

type Props = { aoEntrar: (pessoa: Pessoa) => void; aoAbrirLogin: () => void }

export function Entrada({ aoEntrar, aoAbrirLogin }: Props) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [campos, setCampos] = useState(() => camposDe(null))
  const [aceito, setAceito] = useState(false)
  const perfil = lerPerfil(campos.idade, campos.peso, campos.altura)
  const pronto = nomeValido(nome) && emailValido(email) && perfil !== null && aceito

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!pronto) return
    const pessoa = { nome: limparNome(nome), email: limparEmail(email), ultimoAcesso: 0 }
    salvarPerfil(perfil, pessoa.email)
    aoEntrar(pessoa)
  }

  return (
    <main className="entrada">
      <form onSubmit={enviar}>
        <span className="selo selo--grande">
          <Icone nome="accessibility_new" tamanho={28} />
        </span>
        <h2>sisMobilidade</h2>
        <button type="button" className="botao botao--largo" onClick={aoAbrirLogin}>
          <Icone nome="account_circle" /> Tenho senha: ver meu histórico
        </button>
        <label>
          Nome
          <input type="text" autoComplete="name" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} required />
        </label>
        <label>
          E-mail
          <input type="email" autoComplete="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmail(limparEmail(email))} required />
        </label>
        <CamposDoCorpo valor={campos} aoMudar={setCampos} />
        <label className="aceite">
          <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
          <span>Aceito enviar nome e e-mail</span>
        </label>
        <button className="botao botao--principal botao--largo" disabled={!pronto}>
          <Icone nome="play_arrow" /> Entrar
        </button>
        <p className="nota">Idade, peso e altura não são enviados</p>
      </form>
    </main>
  )
}
