import { useState } from 'react'
import { comparar } from '../analise/inclinacao.ts'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { EXERCICIOS, resumoDose, sugerir, type Exercicio } from '../dados/exercicios.ts'
import { planoDoAvulso } from '../dados/gerador.ts'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import { useDados } from '../lib/armazenamento.ts'
import { prepararMusica } from '../lib/musica.ts'
import { falar } from '../lib/voz.ts'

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
      <p className="nota">{sugestao?.titulo ?? 'Faça a simetria para ver sugestões'}</p>
      <ul className="cartoes">
        {lista.map((e) => {
          const sugerido = sugestao?.ids.includes(e.id)
          return (
            <li key={e.id}>
              {/* O cartão inteiro é o botão; a demonstração aparece antes do treino. */}
              <button
                className={sugerido ? 'cartao exercicio exercicio--sugerido' : 'cartao exercicio'}
                onClick={() => {
                  // Falar dentro do toque libera a narração no iPhone.
                  prepararMusica('leve')
                  falar(MOVIMENTOS[e.movimento].chaves[0].legenda)
                  setAberto(e)
                }}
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
      <p className="nota">Abdômen firme protege a lombar</p>
      {aberto ? <TreinoPlayer key={aberto.id} plano={planoDoAvulso(aberto)} nome={aberto.nome} aoFechar={() => setAberto(null)} /> : null}
    </div>
  )
}
