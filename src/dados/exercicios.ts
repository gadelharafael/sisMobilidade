// Biblioteca fixa de exercícios leves. Para mudar séries ou tempos, edite aqui
// (de preferência com a orientação do fisioterapeuta).
// Todo texto que aparece na tela precisa caber em uma linha no celular: até ~30 letras.
import type { Resultado } from '../analise/inclinacao.ts'
import type { NomeMovimento } from './movimentos.ts'

export type Exercicio = {
  id: string
  nome: string
  icone: 'pets' | 'exercicio' | 'equilibrio' | 'prancha' | 'alongar' | 'caminhar'
  objetivo: string
  /** Demonstração animada, em movimentos.ts. */
  movimento: NomeMovimento
  /** Aviso curto sobre qual lado trabalhar. */
  nota?: string
  series: number
  repeticoes: number
  segundosPorRepeticao: number
  porLado: boolean
}

export const EXERCICIOS: Exercicio[] = [
  {
    id: 'gato-camelo',
    nome: 'Gato-camelo',
    icone: 'pets',
    objetivo: 'Solta a coluna sem carga',
    movimento: 'gato-camelo',
    series: 1,
    repeticoes: 10,
    segundosPorRepeticao: 5,
    porLado: false,
  },
  {
    id: 'ponte',
    nome: 'Ponte de glúteo',
    icone: 'exercicio',
    objetivo: 'Fortalece os glúteos',
    movimento: 'ponte',
    series: 2,
    repeticoes: 10,
    segundosPorRepeticao: 5,
    porLado: false,
  },
  {
    id: 'perdigueiro',
    nome: 'Perdigueiro',
    icone: 'equilibrio',
    objetivo: 'Estabiliza o tronco',
    movimento: 'perdigueiro',
    nota: 'O lado indicado é o da perna',
    series: 2,
    repeticoes: 6,
    segundosPorRepeticao: 6,
    porLado: true,
  },
  {
    id: 'prancha-lateral',
    nome: 'Prancha lateral',
    icone: 'prancha',
    objetivo: 'Fortalece a lateral',
    movimento: 'prancha-lateral',
    nota: 'O lado indicado fica embaixo',
    series: 2,
    repeticoes: 1,
    segundosPorRepeticao: 15,
    porLado: true,
  },
  {
    id: 'inclinacao-suave',
    nome: 'Inclinação suave',
    icone: 'alongar',
    objetivo: 'Alonga a lateral',
    movimento: 'inclinacao',
    series: 1,
    repeticoes: 5,
    segundosPorRepeticao: 10,
    porLado: true,
  },
  {
    id: 'caminhada',
    nome: 'Caminhada',
    icone: 'caminhar',
    objetivo: 'Condicionamento',
    movimento: 'caminhada',
    series: 1,
    repeticoes: 1,
    segundosPorRepeticao: 20 * 60,
    porLado: false,
  },
]

export const resumoDose = (e: Exercicio) => {
  if (e.id === 'caminhada') return `${e.segundosPorRepeticao / 60} min`
  const lado = e.porLado ? ' por lado' : ''
  return e.repeticoes === 1
    ? `${e.series} × ${e.segundosPorRepeticao} s${lado}`
    : `${e.series} × ${e.repeticoes}${lado || ' reps'}`
}

/** Sugestão a partir do teste. Não é diagnóstico: só prioriza exercícios leves da biblioteca. */
export function sugerir(r: Resultado) {
  if (!r.menor) {
    return {
      titulo: 'Os dois lados estão parecidos',
      dica: 'Siga fortalecendo e andando',
      ids: ['ponte', 'perdigueiro', 'caminhada'],
    }
  }
  // Inclinar para um lado alonga o lado oposto.
  const alongado = r.menor === 'esquerda' ? 'direito' : 'esquerdo'
  return {
    titulo: `Você inclina menos à ${r.menor}`,
    dica: `O lado ${alongado} pode estar tenso`,
    ids: ['gato-camelo', 'inclinacao-suave', 'prancha-lateral', 'perdigueiro'],
  }
}
