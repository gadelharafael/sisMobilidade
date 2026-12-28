import { useCallback, useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './componentes/Icone.tsx'
import { Conta } from './componentes/Conta.tsx'
import { DadosDoCorpo } from './componentes/DadosDoCorpo.tsx'
import { Entrada } from './componentes/Entrada.tsx'
import { GuardarNoEmail } from './componentes/GuardarNoEmail.tsx'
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
import { manterNoEmail, useSituacao } from './lib/historico.ts'
import { alternarVoz, calar } from './lib/voz.ts'
import { PaginaAgachamento } from './paginas/Agachamento.tsx'
import { Analise } from './paginas/Analise.tsx'
import { Area } from './paginas/Area.tsx'
import { Avaliacao } from './paginas/Avaliacao.tsx'
import { Diagnostico } from './paginas/Diagnostico.tsx'
import { Evolucao } from './paginas/Evolucao.tsx'
import { Inicio } from './paginas/Inicio.tsx'
import { Semana } from './paginas/Semana.tsx'
import { Sensor } from './paginas/Sensor.tsx'

const TEMAS: Tipo[] = ['lombar', 'calistenia', 'yoga', 'academia', 'respiracao', 'corrida', 'bike']
/** `exercicios` abre a lombar direto nos exercícios (é para onde a simetria manda). */
const ROTAS = ['inicio', ...TEMAS, 'exercicios', 'semana', 'analise', 'agachamento', 'simetria', 'raiox', 'sensor', 'evolucao', 'diagnostico'] as const
export type Rota = (typeof ROTAS)[number]

type Aba = 'inicio' | 'semana' | 'analise' | 'evolucao'
const ABAS: { id: Aba; nome: string; icone: NomeIcone }[] = [
  { id: 'inicio', nome: 'Treinos', icone: 'fitness_center' },
  { id: 'semana', nome: 'Semana', icone: 'calendar_month' },
  { id: 'analise', nome: 'Análise IA', icone: 'motion_sensor_active' },
  { id: 'evolucao', nome: 'Evolução', icone: 'monitoring' },
]
const ABA_DE: Partial<Record<Rota, Aba>> = { semana: 'semana', analise: 'analise', agachamento: 'analise', simetria: 'analise', raiox: 'analise', sensor: 'analise', evolucao: 'evolucao' }

const rotaDaUrl = (): Rota => ROTAS.find((r) => r === location.hash.slice(1)) ?? 'inicio'

const irPara = (rota: Rota) => {
  location.hash = rota
}

// Sem o endereço e a chave do banco, o app abre direto, como antes.
const comCadastro = Boolean(BANCO.url && BANCO.chave)
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function App() {
  const [rota, setRota] = useState(rotaDaUrl)
  const { voz, perfil, testes, treinos, dores, raiox, sensores } = useDados()
  const [alertas, setAlertas] = useState(false)
  // Quem ainda não informou idade, peso e altura informa uma vez.
  const [adiou, setAdiou] = useState(false)
  const [pessoa, setPessoa] = useState(() => (comCadastro ? lerPessoa() : null))
  const [sessao, setSessao] = useState<Sessao | null>(() => (comCadastro ? lerSessao() : null))
  const situacao = useSituacao()
  const [painel, setPainel] = useState<Painel | null>(null)
  const [avisoAdm, setAvisoAdm] = useState('')
  const [conta, setConta] = useState(false)
  const [perguntando, setPerguntando] = useState(false)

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

  // O histórico deste aparelho e o guardado no e-mail são um só (para quem aceitou guardar).
  useEffect(() => {
    if (!comCadastro || !pessoa) return
    return manterNoEmail(BANCO, pessoa.email)
  }, [pessoa?.email, pessoa?.guardar])

  const responder = (guardar: boolean) => {
    setPerguntando(false)
    const atual = lerPessoa() ?? pessoa
    if (!atual) return
    salvarPessoa({ ...atual, guardar })
    setPessoa({ ...atual, guardar })
  }
  // Quem já usava o app e tem registros é perguntado uma vez, sem interromper um treino.
  const temRegistros = testes.length + treinos.length + dores.length + raiox.length + sensores.length > 0
  const semResposta = pessoa?.guardar === undefined && situacao.estado === 'local' && temRegistros
  // Espera o e-mail responder: os dados podem já estar guardados nele.
  const pedirDados = !perfil && !adiou && (!comCadastro || (situacao.estado !== 'parado' && situacao.estado !== 'enviando'))
  const perguntar = pessoa !== null && !conta && (perguntando || (semResposta && !pedirDados && (rota === 'inicio' || rota === 'evolucao')))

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
    setConta(false)
  }
  const abrirConta = () => {
    atualizarPainel()
    setConta(true)
  }
  const janelaConta = conta ? (
    <Conta
      pessoa={pessoa}
      sessao={sessao}
      painel={painel}
      aviso={avisoAdm}
      aoEntrar={entrou}
      aoAtualizar={atualizarPainel}
      aoGuardar={() => {
        setConta(false)
        setPerguntando(true)
      }}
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
          aoAbrirLogin={() => setConta(true)}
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
        {rota === 'semana' ? <Semana /> : null}
        {rota === 'analise' ? <Analise /> : null}
        {rota === 'agachamento' ? <PaginaAgachamento /> : null}
        {rota === 'simetria' ? <Avaliacao key="simetria" irPara={irPara} /> : null}
        {rota === 'raiox' ? <Avaliacao key="raiox" irPara={irPara} inicial="raiox" /> : null}
        {rota === 'sensor' ? <Sensor /> : null}
        {rota === 'evolucao' ? <Evolucao irPara={irPara} aoGuardarNoEmail={situacao.estado === 'local' ? () => setPerguntando(true) : undefined} /> : null}
        {rota === 'diagnostico' ? <Diagnostico /> : null}
      </main>

      {pedirDados ? <DadosDoCorpo aoFechar={() => setAdiou(true)} /> : null}
      {perguntar ? <GuardarNoEmail email={pessoa.email} aoResponder={responder} /> : null}
      {alertas ? <Alertas aoFechar={() => setAlertas(false)} /> : null}
      {janelaConta}
    </div>
  )
}
