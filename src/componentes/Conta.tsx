// Janela da conta: quem está neste aparelho, onde o histórico está guardado, o botão Sair e, para o
// administrador (com senha), os cadastros.
import { useState, type FormEvent } from 'react'
import { BANCO } from '../dados/cadastro.ts'
import { entrar, limparEmail, type Painel, type Pessoa, type Sessao } from '../lib/cadastro.ts'
import { textoDaSituacao, useSituacao } from '../lib/historico.ts'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

type Props = {
  pessoa: Pessoa | null
  sessao: Sessao | null
  painel: Painel | null
  /** Motivo de o painel não ter vindo. */
  aviso: string
  aoEntrar: (sessao: Sessao) => void
  aoAtualizar: () => void
  /** Abre o pedido para guardar o histórico no e-mail. */
  aoGuardar: () => void
  aoSair: () => void
  aoFechar: () => void
}

const quando = (data: string) =>
  new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function Conta({ pessoa, sessao, painel, aviso, aoEntrar, aoAtualizar, aoGuardar, aoSair, aoFechar }: Props) {
  const situacao = useSituacao()
  // Sem cadastro neste aparelho, só se chega aqui pelo link do administrador.
  const [pedindoLogin, setPedindoLogin] = useState(!pessoa)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    setErro('')
    setEntrando(true)
    try {
      aoEntrar(await entrar(BANCO, email, senha))
      setSenha('')
    } catch (falha) {
      setErro(falha instanceof TypeError ? 'Sem conexão' : (falha as Error).message)
    } finally {
      setEntrando(false)
    }
  }

  const diagnostico = (
    <a className="ligacao" href="#diagnostico" onClick={aoFechar}>
      Diagnóstico da câmera
    </a>
  )

  const guardado = pessoa ? (
    <>
      <p className="nota" role="status">
        {textoDaSituacao(situacao)}
      </p>
      {situacao.estado === 'local' ? (
        <button type="button" className="botao botao--largo" onClick={aoGuardar}>
          <Icone nome="check_circle" /> Guardar no e-mail
        </button>
      ) : null}
    </>
  ) : null

  return (
    <Janela titulo={painel || (!sessao && pedindoLogin) ? 'Administrador' : 'Sua conta'} className="conta" aoFechar={aoFechar}>
      {sessao ? (
        <div className="conta-pessoa">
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
            <>
              <p>
                <b>{pessoa?.nome}</b>
              </p>
              <p className="nota">{sessao.email}</p>
            </>
          )}
          {guardado}
          {aviso ? <p className="nota">{aviso}</p> : null}
          <div className="opcoes">
            {painel || aviso ? (
              <button type="button" className="botao" onClick={aoAtualizar}>
                <Icone nome="restart_alt" /> Atualizar
              </button>
            ) : null}
            <button type="button" className="botao" onClick={aoSair}>
              <Icone nome="logout" /> Sair
            </button>
          </div>
          {diagnostico}
        </div>
      ) : pedindoLogin ? (
        <form className="formulario" onSubmit={enviar}>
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
          {guardado}
          <button type="button" className="botao botao--largo" onClick={aoSair}>
            <Icone nome="logout" /> Sair
          </button>
          <button type="button" className="ligacao" onClick={() => setPedindoLogin(true)}>
            Administrador
          </button>
          {diagnostico}
        </div>
      ) : null}
    </Janela>
  )
}
