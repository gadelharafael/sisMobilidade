import { useCallback, useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './componentes/Icone.tsx'
import { Conta } from './componentes/Conta.tsx'
import { DadosDoCorpo } from './componentes/DadosDoCorpo.tsx'
import { Entrada } from './componentes/Entrada.tsx'
import { Alertas } from './componentes/Triagem.tsx'
import { BANCO } from './dados/cadastro.ts'
import type { Tipo } from './dados/gerador.ts'
import { useDados } from './lib/armazenamento.ts'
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
import { PaginaAgachamento } from './paginas/Agachamento.tsx'
import { Analise } from './paginas/Analise.tsx'
import { Area } from './paginas/Area.tsx'
import { Avaliacao } from './paginas/Avaliacao.tsx'
import { Diagnostico } from './paginas/Diagnostico.tsx'
import { Evolucao } from './paginas/Evolucao.tsx'
import { Inicio } from './paginas/Inicio.tsx'

const TEMAS: Tipo[] = ['lombar', 'calistenia', 'yoga', 'academia', 'respiracao', 'corrida', 'bike']
/** `exercicios` abre a lombar direto nos exercícios (é para onde a simetria manda). */
const ROTAS = ['inicio', ...TEMAS, 'exercicios', 'analise', 'agachamento', 'simetria', 'raiox', 'evolucao', 'diagnostico'] as const
export type Rota = (typeof ROTAS)[number]

type Aba = 'inicio' | 'analise' | 'evolucao'
const ABAS: { id: Aba; nome: string; icone: NomeIcone }[] = [
  { id: 'inicio', nome: 'Treinos', icone: 'fitness_center' },
  { id: 'analise', nome: 'Análise IA', icone: 'motion_sensor_active' },
  { id: 'evolucao', nome: 'Evolução', icone: 'monitoring' },
]
const ABA_DE: Partial<Record<Rota, Aba>> = { analise: 'analise', agachamento: 'analise', simetria: 'analise', raiox: 'analise', evolucao: 'evolucao' }

const rotaDaUrl = (): Rota => ROTAS.find((r) => r === location.hash.slice(1)) ?? 'inicio'

const irPara = (rota: Rota) => {
  location.hash = rota
}

// Sem o endereço e a chave do banco, o app abre direto, como antes.
const comCadastro = Boolean(BANCO.url && BANCO.chave)
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function App() {
  const [rota, setRota] = useState(rotaDaUrl)
  const { voz, perfil } = useDados()
  const [alertas, setAlertas] = useState(false)
  // Quem ainda não informou idade, peso e altura informa uma vez.
  const [adiou, setAdiou] = useState(false)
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
    const mudou = () => {
      calar()
      setRota(rotaDaUrl())
    }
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

  const aba = ABA_DE[rota] ?? 'inicio'
  const tema = TEMAS.find((t) => t === rota)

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
          <p>Treino com personal e IA</p>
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
        <button className="botao-icone" onClick={() => setAlertas(true)} aria-label="Quando parar" title="Quando parar">
          <Icone nome="health_and_safety" />
        </button>
      </div>

      <main>
        {rota === 'inicio' ? <Inicio /> : null}
        {tema ? <Area key={tema} tema={tema} /> : null}
        {rota === 'exercicios' ? <Area key="exercicios" tema="lombar" secaoInicial="exercicios" /> : null}
        {rota === 'analise' ? <Analise /> : null}
        {rota === 'agachamento' ? <PaginaAgachamento /> : null}
        {rota === 'simetria' ? <Avaliacao key="simetria" irPara={irPara} /> : null}
        {rota === 'raiox' ? <Avaliacao key="raiox" irPara={irPara} inicial="raiox" /> : null}
        {rota === 'evolucao' ? <Evolucao irPara={irPara} /> : null}
        {rota === 'diagnostico' ? <Diagnostico /> : null}
      </main>

      {!perfil && !adiou ? <DadosDoCorpo aoFechar={() => setAdiou(true)} /> : null}
      {alertas ? <Alertas aoFechar={() => setAlertas(false)} /> : null}
      {janelaConta}
    </div>
  )
}
