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

/** `nomes`: em vez do total de vídeos, o nome de cada exercício do bloco. */
export function PreviaBlocos({ plano, aoVer, nomes = false }: { plano: Bloco[]; aoVer: (titulo: string, itens: ItemPrevia[]) => void; nomes?: boolean }) {
  return (
    <ul className={nomes ? 'previa-blocos previa-blocos--nomes' : 'previa-blocos'}>
      {plano.map((b) => (
        <li key={b.id}>
          <button className="cartao previa-bloco" onClick={() => aoVer(b.nome, itensDoBloco(b))} aria-label={`Ver os vídeos de ${b.nome}`}>
            <span className="mini">
              <Icone nome={ICONES_BLOCO[b.id]} tamanho={18} />
            </span>
            <span>
              <b>
                {b.nome}
                {nomes ? (
                  <i>
                    {minutosDoBloco(b)} min{b.voltas > 1 ? ` · ${b.voltas}x` : ''}
                  </i>
                ) : null}
              </b>
              {nomes ? (
                <span className="previa-nomes">
                  {b.exercicios.map((id) => (
                    <small key={id}>{exercicio(id).nome}</small>
                  ))}
                </span>
              ) : (
                <small>
                  {minutosDoBloco(b)} min · {b.exercicios.length} {b.exercicios.length === 1 ? 'vídeo' : 'vídeos'}
                  {b.voltas > 1 ? ` · ${b.voltas}x` : ''}
                </small>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
