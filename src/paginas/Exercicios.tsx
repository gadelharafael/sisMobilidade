import { useState } from 'react'
import { comparar } from '../analise/inclinacao.ts'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Player } from '../componentes/Player.tsx'
import { EXERCICIOS, resumoDose, sugerir, type Exercicio } from '../dados/exercicios.ts'
import { useDados } from '../lib/armazenamento.ts'

const ICONES: Record<Exercicio['icone'], NomeIcone> = {
  pets: 'pets',
  exercicio: 'fitness_center',
  equilibrio: 'self_improvement',
  prancha: 'airline_seat_flat',
  alongar: 'settings_accessibility',
  caminhar: 'directions_walk',
}

export function Exercicios() {
  const { testes } = useDados()
  const [aberto, setAberto] = useState<Exercicio | null>(null)

  const ultimo = testes.at(-1)
  const sugestao = ultimo ? sugerir({ ...ultimo, ...comparar(ultimo.esquerda, ultimo.direita) }) : null
  const posicao = (e: Exercicio) => {
    const i = sugestao?.ids.indexOf(e.id) ?? -1
    return i < 0 ? EXERCICIOS.length : i
  }
  const lista = EXERCICIOS.toSorted((a, b) => posicao(a) - posicao(b))

  return (
    <div className="tela-exercicios">
      <header className="titulo-pagina">
        <h2>Exercícios</h2>
        <p>{sugestao?.texto ?? 'Faça o teste de simetria para o app indicar por onde começar.'}</p>
      </header>
      <ul className="cartoes">
        {lista.map((e) => {
          const sugerido = sugestao?.ids.includes(e.id)
          return (
            <li key={e.id}>
              {/* O cartão inteiro é o botão; a explicação completa aparece no treino. */}
              <button
                className={sugerido ? 'cartao exercicio exercicio--sugerido' : 'cartao exercicio'}
                onClick={() => setAberto(e)}
                aria-label={`Começar ${e.nome}, ${resumoDose(e)}`}
              >
                <span className="selo">
                  <Icone nome={ICONES[e.icone]} tamanho={22} />
                </span>
                <b>{e.nome}</b>
                <small>{e.objetivo}</small>
                <span className="dose">
                  <Icone nome="play_arrow" tamanho={16} /> {resumoDose(e)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="nota">Comece leve. Pare se a dor aumentar ou descer para a perna.</p>
      {aberto ? <Player key={aberto.id} exercicio={aberto} aoFechar={() => setAberto(null)} /> : null}
    </div>
  )
}
