import { useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './componentes/Icone.tsx'
import { Entrada } from './componentes/Entrada.tsx'
import { alertaDe, Triagem } from './componentes/Triagem.tsx'
import { BANCO } from './dados/cadastro.ts'
import { lerDados, useDados } from './lib/armazenamento.ts'
import { lerContadores, lerPessoa, registrarAcesso, salvarPessoa, type Contadores } from './lib/cadastro.ts'
import { alternarVoz } from './lib/voz.ts'
import { PaginaAgachamento } from './paginas/Agachamento.tsx'
import { Evolucao } from './paginas/Evolucao.tsx'
import { Exercicios } from './paginas/Exercicios.tsx'
import { Simetria } from './paginas/Simetria.tsx'
import { PaginaTreino } from './paginas/Treino.tsx'

export type Aba = 'treino' | 'simetria' | 'agachamento' | 'exercicios' | 'evolucao'

const ABAS: { id: Aba; nome: string; icone: NomeIcone }[] = [
  { id: 'treino', nome: 'Treino', icone: 'local_fire_department' },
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
  const [contadores, setContadores] = useState<Contadores | null>(null)

  useEffect(() => {
    if (!comCadastro) return
    const acessar = () =>
      (pessoa ? registrarAcesso(BANCO, pessoa) : lerContadores(BANCO)).then(setContadores).catch(() => {})
    acessar()
    // No celular a aba fica aberta: voltar a ela depois de um tempo também é um acesso.
    const voltou = () => {
      if (document.visibilityState === 'visible') acessar()
    }
    document.addEventListener('visibilitychange', voltou)
    return () => document.removeEventListener('visibilitychange', voltou)
  }, [pessoa])

  useEffect(() => {
    const mudou = () => setAba(abaDaUrl())
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])

  if (comCadastro && !pessoa) {
    return (
      <Entrada
        pessoas={contadores?.pessoas ?? null}
        aoEntrar={(nova) => {
          salvarPessoa(nova)
          setPessoa(nova)
        }}
      />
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
          {contadores ? (
            <small className="contador">
              {contar(contadores.pessoas, 'pessoa', 'pessoas')} · {contar(contadores.acessos, 'acesso', 'acessos')}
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
        {aba === 'simetria' ? <Simetria irPara={irPara} /> : null}
        {aba === 'agachamento' ? <PaginaAgachamento /> : null}
        {aba === 'exercicios' ? <Exercicios /> : null}
        {aba === 'evolucao' ? <Evolucao irPara={irPara} /> : null}
      </main>

      <Triagem aberta={triagemAberta} aoFechar={() => setTriagemAberta(false)} />
    </div>
  )
}
