// Os blocos de um treino antes de começar; tocar num deles abre a lista dos vídeos.
import { PADROES } from '../analise/academia.ts'
import type { ExercicioAcademia } from '../dados/academia.ts'
import { demoDe } from '../dados/movimentosAcademia.ts'
import { exercicio, minutosDoBloco, type Bloco, type IdBloco } from '../dados/treinos.ts'
import { Icone, type NomeIcone } from './Icone.tsx'
import type { ItemPrevia } from './PreviaVideos.tsx'

const ICONES_BLOCO: Record<IdBloco, NomeIcone> = {
  aquecimento: 'accessibility_new',
  correcao: 'balance',
  coluna: 'orthopedics',
  musculo: 'fitness_center',
  queima: 'local_fire_department',
  core: 'self_improvement',
  caminhada: 'directions_walk',
  volta: 'airline_seat_flat',
  chegada: 'air',
  emPe: 'accessibility_new',
  chao: 'spa',
  relaxar: 'bedtime',
  analise: 'motion_sensor_active',
}

export const itensDoBloco = (bloco: Bloco): ItemPrevia[] => bloco.exercicios.map((id) => exercicio(id))

export function itemDaAcademia(e: ExercicioAcademia): ItemPrevia {
  const { camera, confere } = PADROES[e.padrao]
  return { nome: e.nome, movimento: demoDe(e.id), dicas: [camera, confere] }
}

export function PreviaBlocos({ plano, aoVer }: { plano: Bloco[]; aoVer: (titulo: string, itens: ItemPrevia[]) => void }) {
  return (
    <ul className="previa-blocos">
      {plano.map((b) => (
        <li key={b.id}>
          <button className="cartao previa-bloco" onClick={() => aoVer(b.nome, itensDoBloco(b))} aria-label={`Ver os vídeos de ${b.nome}`}>
            <span className="mini">
              <Icone nome={ICONES_BLOCO[b.id]} tamanho={18} />
            </span>
            <span>
              <b>{b.nome}</b>
              <small>
                {minutosDoBloco(b)} min · {b.exercicios.length} {b.exercicios.length === 1 ? 'vídeo' : 'vídeos'}
                {b.voltas > 1 ? ` · ${b.voltas}x` : ''}
              </small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
