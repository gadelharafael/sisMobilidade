// Janela da conta: quem está neste aparelho, o botão Sair e a área do administrador (com login).
import { useState, type FormEvent } from 'react'
import { BANCO } from '../dados/cadastro.ts'
import { entrarComoAdm, limparEmail, type Painel, type Pessoa, type SessaoAdm } from '../lib/cadastro.ts'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

type Props = {
  pessoa: Pessoa | null
  adm: SessaoAdm | null
  painel: Painel | null
  /** Motivo de o painel não ter vindo. */
  aviso: string
  aoEntrarAdm: (sessao: SessaoAdm) => void
  aoAtualizar: () => void
  aoSair: () => void
  aoFechar: () => void
}

const quando = (data: string) =>
  new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function Conta({ pessoa, adm, painel, aviso, aoEntrarAdm, aoAtualizar, aoSair, aoFechar }: Props) {
  // Sem cadastro neste aparelho, só se chega aqui pelo link do administrador.
  const [pedindoLogin, setPedindoLogin] = useState(!pessoa)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)

  const entrar = async (evento: FormEvent) => {
    evento.preventDefault()
    setErro('')
    setEntrando(true)
    try {
      aoEntrarAdm(await entrarComoAdm(BANCO, email, senha))
      setSenha('')
    } catch (falha) {
      setErro(falha instanceof TypeError ? 'Sem conexão' : (falha as Error).message)
    } finally {
      setEntrando(false)
    }
  }

  return (
    <Janela titulo={adm || pedindoLogin ? 'Administrador' : 'Sua conta'} className="conta" aoFechar={aoFechar}>
      {adm ? (
        <>
          {painel ? (
            <>
              <ul className="kpis">
                {(
                  [
                    [painel.pessoas, 'pessoas'],
                    [painel.acessos, 'acessos'],
                    [painel.hoje, 'hoje'],
                    [painel.semana, '7 dias'],
                  ] as const
                ).map(([numero, nome]) => (
                  <li key={nome} className="kpi cartao">
                    <b>{numero}</b>
                    <span>{nome}</span>
                  </li>
                ))}
              </ul>
              <ul className="cadastros">
                {painel.lista.map((c) => (
                  <li key={c.email}>
                    <b>{c.nome}</b>
                    <small>{c.email}</small>
                    <small>
                      {c.acessos} {c.acessos === 1 ? 'acesso' : 'acessos'} · último {quando(c.ultimo_acesso)}
                    </small>
                  </li>
                ))}
                {painel.lista.length === 0 ? <li>Ninguém se cadastrou ainda</li> : null}
              </ul>
            </>
          ) : (
            <p className="nota" role="status">
              {aviso || 'Carregando…'}
            </p>
          )}
          <div className="opcoes">
            <button type="button" className="botao" onClick={aoAtualizar}>
              <Icone nome="restart_alt" /> Atualizar
            </button>
            <button type="button" className="botao" onClick={aoSair}>
              <Icone nome="logout" /> Sair
            </button>
          </div>
        </>
      ) : pedindoLogin ? (
        <form className="formulario" onSubmit={entrar}>
          <label>
            E-mail
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmail(limparEmail(email))} required />
          </label>
          <label>
            Senha
            <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </label>
          {erro ? (
            <p className="nota erro" role="alert">
              {erro}
            </p>
          ) : null}
          <button className="botao botao--principal botao--largo" disabled={entrando || !email || !senha}>
            {entrando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      ) : pessoa ? (
        <div className="conta-pessoa">
          <p>
            <b>{pessoa.nome}</b>
          </p>
          <p className="nota">{pessoa.email}</p>
          <button type="button" className="botao botao--largo" onClick={aoSair}>
            <Icone nome="logout" /> Sair
          </button>
          <button type="button" className="ligacao" onClick={() => setPedindoLogin(true)}>
            Administrador
          </button>
          <a className="ligacao" href="#diagnostico" onClick={aoFechar}>
            Diagnóstico da câmera
          </a>
        </div>
      ) : null}
    </Janela>
  )
}
