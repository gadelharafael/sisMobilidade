// Personal online: a pessoa escolhe o exercício da academia na lista e a câmera avalia a série.
import { useState } from 'react'
import { SerieAcademia } from '../componentes/SerieAcademia.tsx'
import { EXERCICIOS_ACADEMIA, GRUPOS, type ExercicioAcademia, type Grupo } from '../dados/academia.ts'

export function Academia() {
  const [grupo, setGrupo] = useState<Grupo>('peito')
  const [exercicio, setExercicio] = useState<ExercicioAcademia | null>(null)

  if (exercicio) return <SerieAcademia key={exercicio.id} exercicio={exercicio} aoVoltar={() => setExercicio(null)} />

  return (
    <div className="tela-academia">
      <header className="titulo-pagina">
        <h2>Personal online</h2>
        <p>Toque no exercício que vai fazer</p>
      </header>
      <div className="grupos" role="group" aria-label="Grupo muscular">
        {GRUPOS.map((g) => (
          <button key={g.id} className="chip" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)}>
            {g.nome}
          </button>
        ))}
      </div>
      <ul className="lista-academia">
        {EXERCICIOS_ACADEMIA.filter((e) => e.grupo === grupo).map((e) => (
          <li key={e.id}>
            <button className="cartao" onClick={() => setExercicio(e)}>
              <span>{e.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
