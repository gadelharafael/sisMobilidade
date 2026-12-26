import { useCallback, useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './componentes/Icone.tsx'
import { Conta } from './componentes/Conta.tsx'
import { Entrada } from './componentes/Entrada.tsx'
import { alertaDe, Triagem } from './componentes/Triagem.tsx'
import { BANCO } from './dados/cadastro.ts'
import { lerDados, useDados } from './lib/armazenamento.ts'
import {
  lerPainel,
  lerPessoa,
  lerSessaoAdm,
  registrarAcesso,
  salvarPessoa,
  salvarSessaoAdm,
  type Painel,
  type SessaoAdm,
} from './lib/cadastro.ts'
import { alternarVoz, calar } from './lib/voz.ts'
import { Academia } from './paginas/Academia.tsx'
import { PaginaAgachamento } from './paginas/Agachamento.tsx'
import { Avaliacao } from './paginas/Avaliacao.tsx'
import { Evolucao } from './paginas/Evolucao.tsx'
import { Exercicios } from './paginas/Exercicios.tsx'
import { PaginaTreino } from './paginas/Treino.tsx'

export type Aba = 'treino' | 'academia' | 'simetria' | 'agachamento' | 'exercicios' | 'evolucao'

const ABAS: { id: Aba; nome: string; icone: NomeIcone }[] = [
  { id: 'treino', nome: 'Treino', icone: 'local_fire_department' },
  { id: 'academia', nome: 'Personal', icone: 'exercise' },
  { id: 'simetria', nome: 'Simetria', icone: 'balance' },
  { id: 'agachamento', nome: 'Agachamento', icone: 'fitness_center' },
  { id: 'exercicios', nome: 'Exercícios', icone: 'self_improvement' },
  { id: 'evolucao', nome: 'Evolução', icone: 'monitoring' },
]

const abaDaUrl = (): Aba => ABAS.find((a) => a.id === location.hash.slice(1))?.id ?? 'treino'

const irPara = (aba: Aba) => {
  location.hash = aba
}

// Sem o endereço e a chave do banco, o app abre direto, como antes.
const comCadastro = Boolean(BANCO.url && BANCO.chave)
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function App() {
  const [aba, setAba] = useState(abaDaUrl)
  const [triagemAberta, setTriagemAberta] = useState(() => !lerDados().triagem)
  const { triagem, voz } = useDados()
  const alerta = triagem ? alertaDe(triagem.sinais) : null
  const [pessoa, setPessoa] = useState(() => (comCadastro ? lerPessoa() : null))
  const [adm, setAdm] = useState<SessaoAdm | null>(() => (comCadastro ? lerSessaoAdm() : null))
  const [painel, setPainel] = useState<Painel | null>(null)
  const [avisoAdm, setAvisoAdm] = useState('')
  const [conta, setConta] = useState(false)

  useEffect(() => {
    if (!comCadastro || !pessoa) return
    const acessar = () => registrarAcesso(BANCO, pessoa).catch(() => {})
    acessar()
    // No celular a aba fica aberta: voltar a ela depois de um tempo também é um acesso.
    const voltou = () => {
      if (document.visibilityState === 'visible') acessar()
    }
    document.addEventListener('visibilitychange', voltou)
    return () => document.removeEventListener('visibilitychange', voltou)
  }, [pessoa])

  // Os totais e a lista só vêm para o administrador com login; o banco confere.
  const atualizarPainel = useCallback(() => {
    if (!adm) return
    setAvisoAdm('')
    lerPainel(BANCO, adm.token)
      .then(setPainel)
      .catch((erro: Error) => {
        setPainel(null)
        setAvisoAdm(erro instanceof TypeError ? 'Sem conexão' : erro.message)
      })
  }, [adm])
  useEffect(atualizarPainel, [atualizarPainel])

  const entrarAdm = (sessao: SessaoAdm) => {
    salvarSessaoAdm(sessao)
    setAdm(sessao)
  }
  const sairAdm = () => {
    salvarSessaoAdm(null)
    setAdm(null)
    setPainel(null)
  }
  const sair = () => {
    calar()
    sairAdm()
    salvarPessoa(null)
    setPessoa(null)
    setConta(false)
  }
  const abrirConta = () => {
    // O login do administrador vale uma hora: vencido, volta a pedir a senha.
    if (adm && adm.expira <= Date.now()) sairAdm()
    else atualizarPainel()
    setConta(true)
  }
  const janelaConta = conta ? (
    <Conta
      pessoa={pessoa}
      adm={adm}
      painel={painel}
      aviso={avisoAdm}
      aoEntrarAdm={entrarAdm}
      aoAtualizar={atualizarPainel}
      aoSair={sair}
      aoFechar={() => setConta(false)}
    />
  ) : null

  useEffect(() => {
    const mudou = () => setAba(abaDaUrl())
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])

  if (comCadastro && !pessoa) {
    return (
      <>
        <Entrada
          aoEntrar={(nova) => {
            salvarPessoa(nova)
            setPessoa(nova)
          }}
          aoAbrirAdm={() => setConta(true)}
        />
        {janelaConta}
      </>
    )
  }

  return (
    <div className="app">
      {/* Marca, menu e botões são irmãos para o CSS levar o menu ao rodapé no celular. */}
      <header className="marca">
        <span className="selo">
          <Icone nome="accessibility_new" tamanho={24} />
        </span>
        <div>
          <h1>
            <span>sis</span>Mobilidade
          </h1>
          <p>Direita e esquerda, lado a lado</p>
          {painel ? (
            <small className="contador">
              {contar(painel.pessoas, 'pessoa', 'pessoas')} · {contar(painel.acessos, 'acesso', 'acessos')}
            </small>
          ) : null}
        </div>
      </header>
      <nav className="abas" aria-label="Seções">
        {ABAS.map((a) => (
          <a key={a.id} className="aba" href={`#${a.id}`} aria-current={aba === a.id ? 'page' : undefined}>
            <Icone nome={a.icone} tamanho={20} />
            <span>{a.nome}</span>
          </a>
        ))}
      </nav>
      <div className="botoes">
        {comCadastro ? (
          <button className="botao-icone" onClick={abrirConta} aria-label="Sua conta e sair" title="Sua conta">
            <Icone nome="account_circle" />
          </button>
        ) : null}
        <button className="botao-icone" onClick={alternarVoz} aria-label={voz ? 'Desligar a voz' : 'Ligar a voz'} title={voz ? 'Voz ligada' : 'Voz desligada'}>
          <Icone nome={voz ? 'volume_up' : 'volume_off'} />
        </button>
        <button className="botao-icone" onClick={() => setTriagemAberta(true)} aria-label="Sinais de alerta" title="Sinais de alerta">
          <Icone nome="health_and_safety" />
        </button>
      </div>

      {alerta ? (
        <p className="banner" role="alert">
          <Icone nome="warning" tamanho={20} />
          <span>{alerta.texto}</span>
        </p>
      ) : null}

      <main>
        {aba === 'treino' ? <PaginaTreino /> : null}
        {aba === 'academia' ? <Academia /> : null}
        {aba === 'simetria' ? <Avaliacao irPara={irPara} /> : null}
        {aba === 'agachamento' ? <PaginaAgachamento /> : null}
        {aba === 'exercicios' ? <Exercicios /> : null}
        {aba === 'evolucao' ? <Evolucao irPara={irPara} /> : null}
      </main>

      <Triagem aberta={triagemAberta} aoFechar={() => setTriagemAberta(false)} />
      {janelaConta}
    </div>
  )
}
