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
  encerrar,
  lerPainel,
  lerPessoa,
  lerSessao,
  nomeValido,
  registrarAcesso,
  salvarPessoa,
  salvarSessao,
  SessaoEncerrada,
  sessaoEmDia,
  type Painel,
  type Sessao,
} from './lib/cadastro.ts'
import { manterNaConta, useSituacao } from './lib/historico.ts'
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
  const [sessao, setSessao] = useState<Sessao | null>(() => (comCadastro ? lerSessao() : null))
  const situacao = useSituacao()
  const [painel, setPainel] = useState<Painel | null>(null)
  const [avisoAdm, setAvisoAdm] = useState('')
  const [conta, setConta] = useState<'conta' | 'login' | null>(null)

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

  // Com login, o histórico deste aparelho e o da conta são um só.
  useEffect(() => {
    if (!sessao) return
    return manterNaConta(
      BANCO,
      (nome) => {
        const guardada = lerPessoa()
        if (!nome || guardada?.email !== sessao.email || guardada.nome === nome) return
        salvarPessoa({ ...guardada, nome })
        setPessoa({ ...guardada, nome })
      },
      () => setSessao(null),
    )
  }, [sessao])

  // Os totais e a lista só vêm para o administrador; o banco confere.
  const atualizarPainel = useCallback(() => {
    if (!sessao) return
    setAvisoAdm('')
    sessaoEmDia(BANCO)
      .then(({ token }) => lerPainel(BANCO, token))
      .then((lido) => {
        if (lerSessao()) setPainel(lido)
      })
      .catch((erro: Error) => {
        setPainel(null)
        if (erro instanceof SessaoEncerrada) setSessao(null)
        // Conta comum: não é administrador, e está tudo certo.
        else if (!erro.message.includes('não é administrador')) setAvisoAdm(erro instanceof TypeError ? 'Sem conexão' : erro.message)
      })
  }, [sessao])
  useEffect(atualizarPainel, [atualizarPainel])

  const entrou = (nova: Sessao) => {
    salvarSessao(nova)
    setSessao(nova)
    if (pessoa) return
    // Aparelho novo: entrar com senha já dispensa o cadastro da primeira tela.
    const nome = nova.email.split('@')[0]
    const primeira = { nome: nomeValido(nome) ? nome : 'Conta', email: nova.email, ultimoAcesso: 0 }
    salvarPessoa(primeira)
    setPessoa(primeira)
  }
  const sair = () => {
    calar()
    const aberta = lerSessao()
    if (aberta) encerrar(BANCO, aberta)
    salvarSessao(null)
    setSessao(null)
    setPainel(null)
    setAvisoAdm('')
    salvarPessoa(null)
    setPessoa(null)
    setConta(null)
  }
  const abrirConta = () => {
    atualizarPainel()
    setConta('conta')
  }
  const janelaConta = conta ? (
    <Conta
      pessoa={pessoa}
      sessao={sessao}
      painel={painel}
      aviso={avisoAdm}
      direto={conta === 'login'}
      aoEntrar={entrou}
      aoAtualizar={atualizarPainel}
      aoSair={sair}
      aoFechar={() => setConta(null)}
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
          aoAbrirLogin={() => setConta('login')}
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
        {rota === 'evolucao' ? <Evolucao irPara={irPara} aoEntrarComSenha={comCadastro && !sessao ? () => setConta('login') : undefined} /> : null}
        {rota === 'diagnostico' ? <Diagnostico /> : null}
      </main>

      {/* Com login, espera a conta responder: os dados podem já estar nela. */}
      {!perfil && !adiou && (!sessao || situacao.estado === 'salvo' || situacao.estado === 'falhou') ? (
        <DadosDoCorpo aoFechar={() => setAdiou(true)} />
      ) : null}
      {alertas ? <Alertas aoFechar={() => setAlertas(false)} /> : null}
      {janelaConta}
    </div>
  )
}
