import { useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './componentes/Icone.tsx'
import { alertaDe, Triagem } from './componentes/Triagem.tsx'
import { atualizar, lerDados, useDados } from './lib/armazenamento.ts'
import { calar } from './lib/voz.ts'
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

export function App() {
  const [aba, setAba] = useState(abaDaUrl)
  const [triagemAberta, setTriagemAberta] = useState(() => !lerDados().triagem)
  const { triagem, voz } = useDados()
  const alerta = triagem ? alertaDe(triagem.sinais) : null

  useEffect(() => {
    const mudou = () => setAba(abaDaUrl())
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])

  const alternarVoz = () => {
    calar()
    atualizar((d) => ({ ...d, voz: !d.voz }))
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
