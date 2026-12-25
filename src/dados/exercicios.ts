// Biblioteca fixa de exercícios leves. Para mudar séries ou tempos, edite aqui
// (de preferência com a orientação do fisioterapeuta).
// Todo texto que aparece na tela precisa caber em uma linha no celular: até ~30 letras.
import type { Resultado } from '../analise/inclinacao.ts'

export type Exercicio = {
  id: string
  nome: string
  icone: 'pets' | 'exercicio' | 'equilibrio' | 'prancha' | 'alongar' | 'caminhar'
  objetivo: string
  /** Um passo curto por linha. */
  como: string[]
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
    como: ['Fique em quatro apoios', 'Arredonde as costas devagar', 'Depois deixe a barriga descer'],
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
    como: ['Deite com os joelhos dobrados', 'Aperte os glúteos e suba', 'Segure um pouco e desça'],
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
    como: ['Fique em quatro apoios', 'Estique braço e perna opostos', 'Não gire o quadril', 'O lado indicado é o da perna'],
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
    como: ['Apoie antebraço e joelhos', 'Suba o quadril e segure', 'O lado indicado fica embaixo'],
    series: 2,
    repeticoes: 1,
    segundosPorRepeticao: 15,
    porLado: true,
  },
  {
    id: 'inclinacao-suave',
    nome: 'Inclinação suave',
    icone: 'alongar',
    objetivo: 'Alonga sem dor',
    como: ['Em pé, incline para o lado', 'Deslize a mão pela coxa', 'Respire, segure e volte'],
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
    como: ['Ritmo em que dê para conversar'],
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
