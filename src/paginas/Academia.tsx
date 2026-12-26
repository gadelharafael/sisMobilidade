// Personal online: academia (fichas ou um exercício avulso), corrida e bicicleta, com a câmera
// avaliando. Também aceita o vídeo gravado por outra pessoa.
import { useState } from 'react'
import { CardioPlayer } from '../componentes/CardioPlayer.tsx'
import { FichaAcademia } from '../componentes/FichaAcademia.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { SerieAcademia } from '../componentes/SerieAcademia.tsx'
import { TecnicaCardio } from '../componentes/TecnicaCardio.tsx'
import { EXERCICIOS_ACADEMIA, GRUPOS, type ExercicioAcademia, type Grupo } from '../dados/academia.ts'
import { TREINOS_CARDIO, type Modalidade, type TreinoCardio } from '../dados/cardio.ts'
import { FICHAS, type Ficha } from '../dados/fichas.ts'

type Modo = 'academia' | Modalidade

const MODOS: { id: Modo; nome: string; icone: NomeIcone }[] = [
  { id: 'academia', nome: 'Academia', icone: 'exercise' },
  { id: 'corrida', nome: 'Corrida', icone: 'directions_run' },
  { id: 'bike', nome: 'Bike', icone: 'directions_bike' },
]

export function Academia() {
  const [modo, setModo] = useState<Modo>('academia')
  const [grupo, setGrupo] = useState<Grupo | 'fichas'>('fichas')
  const [exercicio, setExercicio] = useState<ExercicioAcademia | null>(null)
  const [ficha, setFicha] = useState<Ficha | null>(null)
  const [treino, setTreino] = useState<TreinoCardio | null>(null)
  const [tecnica, setTecnica] = useState<Modalidade | null>(null)

  if (exercicio) return <SerieAcademia key={exercicio.id} exercicio={exercicio} aoVoltar={() => setExercicio(null)} />
  if (ficha) return <FichaAcademia ficha={ficha} aoVoltar={() => setFicha(null)} />
  if (treino) return <CardioPlayer treino={treino} aoVoltar={() => setTreino(null)} />
  if (tecnica) return <TecnicaCardio modalidade={tecnica} aoVoltar={() => setTecnica(null)} />

  return (
    <div className="tela-academia">
      <header className="titulo-pagina">
        <h2>Personal online</h2>
      </header>
      <div className="modos" role="group" aria-label="Tipo de treino">
        {MODOS.map((m) => (
          <button key={m.id} className="chip" aria-pressed={modo === m.id} onClick={() => setModo(m.id)}>
            <Icone nome={m.icone} tamanho={18} /> {m.nome}
          </button>
        ))}
      </div>

      {modo === 'academia' ? (
        <>
          <div className="grupos" role="group" aria-label="Fichas ou grupo muscular">
            {[{ id: 'fichas' as const, nome: 'Fichas' }, ...GRUPOS].map((g) => (
              <button key={g.id} className="chip" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)}>
                {g.nome}
              </button>
            ))}
          </div>
          {grupo === 'fichas' ? (
            <ul className="lista-academia lista-academia--larga">
              {FICHAS.map((f) => (
                <li key={f.id}>
                  <button className="cartao" onClick={() => setFicha(f)}>
                    <b>{f.nome}</b>
                    <small>{f.resumo}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="lista-academia">
              {EXERCICIOS_ACADEMIA.filter((e) => e.grupo === grupo).map((e) => (
                <li key={e.id}>
                  <button className="cartao" onClick={() => setExercicio(e)}>
                    <span>{e.nome}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <ul className="lista-academia lista-academia--larga">
          <li>
            <button className="cartao destaque-tecnica" onClick={() => setTecnica(modo)}>
              <b>{modo === 'corrida' ? 'Avaliar minha passada' : 'Avaliar minha pedalada'}</b>
              <small>Câmera ao vivo ou vídeo gravado</small>
            </button>
          </li>
          {TREINOS_CARDIO.filter((t) => t.modalidade === modo).map((t) => (
            <li key={t.id}>
              <button className="cartao" onClick={() => setTreino(t)}>
                <b>{t.nome}</b>
                <small>{t.resumo}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
