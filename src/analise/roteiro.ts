// Transforma a dose de um exercício numa sequência cronometrada.
import type { Exercicio } from '../dados/exercicios.ts'

export type Segmento = {
  tipo: 'preparo' | 'fazer' | 'descanso'
  titulo: string
  detalhe: string
  segundos: number
  lado: 'esquerdo' | 'direito' | null
  fala: string
}

const PREPARO = 8
const DESCANSO = 10

export function montarRoteiro(e: Exercicio): Segmento[] {
  const roteiro: Segmento[] = [
    { tipo: 'preparo', titulo: 'Prepare-se', detalhe: '', segundos: PREPARO, lado: null, fala: `Prepare-se. ${e.nome}.` },
  ]
  const lados = e.porLado ? (['esquerdo', 'direito'] as const) : ([null] as const)

  for (let serie = 1; serie <= e.series; serie++) {
    for (const lado of lados) {
      if (roteiro.length > 1) {
        const proximo = lado ? `A seguir: lado ${lado}.` : 'A seguir: próxima série.'
        roteiro.push({ tipo: 'descanso', titulo: 'Descanse', detalhe: proximo, segundos: DESCANSO, lado, fala: `Descanse. ${proximo}` })
      }
      const titulo = lado ? `Lado ${lado}` : e.nome
      roteiro.push({
        tipo: 'fazer',
        titulo,
        detalhe: e.series > 1 ? `Série ${serie} de ${e.series}` : '',
        segundos: e.repeticoes * e.segundosPorRepeticao,
        lado,
        // "Comece" vem primeiro, para soar junto com o cronômetro.
        fala: lado ? `Comece. Lado ${lado}.` : 'Comece.',
      })
    }
  }
  return roteiro
}
