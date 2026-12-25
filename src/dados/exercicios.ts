// Biblioteca fixa de exercícios leves. Para mudar séries ou tempos, edite aqui
// (de preferência com a orientação do fisioterapeuta).
import type { Resultado } from '../analise/inclinacao.ts'

export type Exercicio = {
  id: string
  nome: string
  icone: 'pets' | 'exercicio' | 'equilibrio' | 'prancha' | 'alongar' | 'caminhar'
  objetivo: string
  como: string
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
    como: 'Em quatro apoios, arredonde as costas devagar e depois deixe a barriga descer. Sem forçar o fim do movimento.',
    series: 1,
    repeticoes: 10,
    segundosPorRepeticao: 5,
    porLado: false,
  },
  {
    id: 'ponte',
    nome: 'Ponte de glúteo',
    icone: 'exercicio',
    objetivo: 'Fortalece glúteos, que apoiam a lombar',
    como: 'Deitado de costas, joelhos dobrados. Aperte os glúteos, suba o quadril até alinhar com os joelhos, segure e desça.',
    series: 2,
    repeticoes: 10,
    segundosPorRepeticao: 5,
    porLado: false,
  },
  {
    id: 'perdigueiro',
    nome: 'Perdigueiro',
    icone: 'equilibrio',
    objetivo: 'Estabiliza o tronco, um lado de cada vez',
    como: 'Em quatro apoios, estenda o braço e a perna opostos sem girar o quadril. O lado indicado é o da perna.',
    series: 2,
    repeticoes: 6,
    segundosPorRepeticao: 6,
    porLado: true,
  },
  {
    id: 'prancha-lateral',
    nome: 'Prancha lateral de joelhos',
    icone: 'prancha',
    objetivo: 'Fortalece a lateral do tronco',
    como: 'Apoie o antebraço e os joelhos e suba o quadril até alinhar o corpo. O lado indicado é o que fica embaixo.',
    series: 2,
    repeticoes: 1,
    segundosPorRepeticao: 15,
    porLado: true,
  },
  {
    id: 'inclinacao-suave',
    nome: 'Inclinação lateral suave',
    icone: 'alongar',
    objetivo: 'Alonga a lateral, sem dor',
    como: 'Em pé, deslize a mão pela lateral da coxa para o lado indicado, respire, segure e volte devagar.',
    series: 1,
    repeticoes: 5,
    segundosPorRepeticao: 10,
    porLado: true,
  },
  {
    id: 'caminhada',
    nome: 'Caminhada',
    icone: 'caminhar',
    objetivo: 'Condicionamento, base de tudo',
    como: 'Caminhe em ritmo confortável, em que ainda dê para conversar.',
    series: 1,
    repeticoes: 1,
    segundosPorRepeticao: 20 * 60,
    porLado: false,
  },
]

export const resumoDose = (e: Exercicio) => {
  if (e.id === 'caminhada') return `${e.segundosPorRepeticao / 60} minutos`
  const lado = e.porLado ? ' por lado' : ''
  return e.repeticoes === 1
    ? `${e.series} × ${e.segundosPorRepeticao} s${lado}`
    : `${e.series} × ${e.repeticoes} repetições${lado}`
}

/** Sugestão a partir do teste. Não é diagnóstico: só prioriza exercícios leves da biblioteca. */
export function sugerir(r: Resultado) {
  if (!r.menor) {
    return {
      texto: 'Os dois lados se movem de forma parecida. Mantenha a rotina de fortalecimento e caminhada.',
      ids: ['ponte', 'perdigueiro', 'caminhada'],
    }
  }
  const alongado = r.menor === 'esquerda' ? 'direito' : 'esquerdo'
  return {
    texto: `Você inclina menos para a ${r.menor}. Esse movimento alonga o lado ${alongado}, que pode estar mais tenso. Comece leve e compare de novo em alguns dias.`,
    ids: ['gato-camelo', 'inclinacao-suave', 'prancha-lateral', 'perdigueiro'],
  }
}
