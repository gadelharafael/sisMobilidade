// O Professor no canto da tela: um toque mostra o começo para quem está chegando (raio-X, objetivo e o
// treino montado). O rosto é o personagem dos vídeos (divulgacao/fonte/avatar.mjs).
import { useEffect, useState } from 'react'
import rosto from '../assets/professor-rosto.jpg'
import { dataLocal } from '../dados/plano.ts'
import { useDados } from '../lib/armazenamento.ts'
import { falar } from '../lib/voz.ts'
import { Icone, type NomeIcone } from './Icone.tsx'
import { Janela } from './Janela.tsx'
import { MontarSerie } from './MontarSerie.tsx'

/** O convite aparece uma vez por visita. */
const CONVITE = 'sismobilidade:professor'
const FALA = 'Opa! Professor aqui. Primeiro o raio-X. Depois me diga o que você quer, que eu monto o seu treino.'

/** `sub` é o texto antes de fazer; `pronto`, o de depois. */
type Passo = { titulo: string; sub: string; pronto: string; icone: NomeIcone; feito: boolean; ir: () => void }

export function Professor() {
  const { raiox, preferencias, treinos } = useDados()
  const primeiraVez = !raiox.length && !treinos.length
  const [convite, setConvite] = useState(() => !sessionStorage.getItem(CONVITE))
  const [aberto, setAberto] = useState(false)
  const [montando, setMontando] = useState(false)

  const guardar = () => {
    sessionStorage.setItem(CONVITE, '1')
    setConvite(false)
  }
  // O tempo do convite só corre com a tela livre: uma janela aberta por cima não conta.
  useEffect(() => {
    if (!convite) return
    let visto = 0
    const relogio = setInterval(() => {
      if (!document.querySelector('dialog[open]')) visto += 500
      if (visto >= 9000) guardar()
    }, 500)
    return () => clearInterval(relogio)
  }, [convite])

  const irPara = (rota: string) => {
    setAberto(false)
    location.hash = rota
  }
  const hoje = dataLocal(new Date())
  const passos: Passo[] = [
    { titulo: 'Faça o raio-X', sub: 'A câmera lê a sua postura', pronto: 'Feito. Toque para refazer', icone: 'accessibility_new', feito: raiox.length > 0, ir: () => irPara('raiox') },
    { titulo: 'Diga o que quer', sub: 'Objetivo, dias e tempo', pronto: 'Feito. Toque para mudar', icone: 'tune', feito: Boolean(preferencias), ir: () => setMontando(true) },
    { titulo: 'Treine hoje', sub: 'Um treino para cada dia', pronto: 'Treino de hoje feito. Boa!', icone: 'fitness_center', feito: treinos.some((t) => dataLocal(new Date(t.data)) === hoje), ir: () => irPara('semana') },
  ]
  const daVez = passos.findIndex((p) => !p.feito)

  return (
    <>
      <button
        className="prof"
        aria-label="Professor: por onde começar"
        onClick={() => {
          guardar()
          // O toque também libera a voz no iPhone.
          falar(FALA)
          setAberto(true)
        }}
      >
        {convite ? <span className="prof-convite">{primeiraVez ? 'Primeira vez? Começa aqui' : 'Precisa de uma mão?'}</span> : null}
        <span className="prof-rosto">
          <img src={rosto} alt="" width={56} height={56} draggable={false} />
          <i>IA</i>
        </span>
      </button>

      {aberto ? (
        <Janela titulo="Professor" subtitulo="Seu começo em 3 passos" className="prof-janela" aoFechar={() => setAberto(false)}>
          <ol className="prof-passos">
            {passos.map((p, i) => (
              <li key={p.titulo}>
                <button className={i === daVez ? 'prof-passo prof-passo--vez' : 'prof-passo'} onClick={p.ir}>
                  <span className={p.feito ? 'selo prof-feito' : 'selo'}>
                    <Icone nome={p.feito ? 'check_circle' : p.icone} tamanho={22} />
                  </span>
                  <span className="prof-texto">
                    <b>
                      {i + 1}. {p.titulo}
                    </b>
                    <small>{p.feito ? p.pronto : p.sub}</small>
                  </span>
                  <Icone nome="chevron_right" />
                </button>
              </li>
            ))}
          </ol>
        </Janela>
      ) : null}
      {montando ? (
        <MontarSerie
          aoFechar={() => setMontando(false)}
          aoPronto={() => {
            setMontando(false)
            irPara('semana')
          }}
        />
      ) : null}
    </>
  )
}
