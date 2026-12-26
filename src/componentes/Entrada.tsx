// Primeira tela de quem vai testar: nome e e-mail, com o aceite, e idade, peso e altura. Quem aceitar
// guardar o histórico no e-mail o vê em outros aparelhos. Não mostra ninguém nem os totais.
import { useState, type FormEvent } from 'react'
import { lerPerfil } from '../dados/perfil.ts'
import { ligarConta } from '../lib/armazenamento.ts'
import { emailValido, limparEmail, limparNome, nomeValido, type Pessoa } from '../lib/cadastro.ts'
import { CamposDoCorpo, camposDe, salvarPerfil } from './DadosDoCorpo.tsx'
import { Icone } from './Icone.tsx'

type Props = { aoEntrar: (pessoa: Pessoa) => void; aoAbrirLogin: () => void }

export function Entrada({ aoEntrar, aoAbrirLogin }: Props) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [campos, setCampos] = useState(() => camposDe(null))
  const [aceito, setAceito] = useState(false)
  const [guardar, setGuardar] = useState(false)
  const perfil = lerPerfil(campos.idade, campos.peso, campos.altura)
  const pronto = nomeValido(nome) && emailValido(email) && perfil !== null && aceito

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!pronto) return
    const pessoa: Pessoa = { nome: limparNome(nome), email: limparEmail(email), ultimoAcesso: 0 }
    // Sem marcar, fica sem resposta: se este e-mail já tem histórico guardado, ele aparece mesmo assim.
    if (guardar) pessoa.guardar = true
    // Antes dos dados do corpo: se o aparelho era de outro e-mail, o que é dele fica à parte.
    ligarConta(pessoa.email)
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
        <label className="aceite">
          <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} />
          <span>Guardar histórico no e-mail</span>
        </label>
        <p className="nota">Quem souber o e-mail vê e altera</p>
        <button className="botao botao--principal botao--largo" disabled={!pronto}>
          <Icone nome="play_arrow" /> Entrar
        </button>
        <button type="button" className="ligacao" onClick={aoAbrirLogin}>
          Administrador
        </button>
      </form>
    </main>
  )
}
