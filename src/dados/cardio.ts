// Treinos de corrida e de bicicleta, em trechos narrados. A intensidade é pela fala:
// leve dá para conversar, moderado só frases curtas, forte poucas palavras.
export type Modalidade = 'corrida' | 'bike'
export type Nivel = 'leve' | 'moderado' | 'forte'
export type Trecho = {
  nivel: Nivel
  nome: string
  segundos: number
  /** Nome de uma palavra, para o resumo dos trechos que se repetem. */
  curto?: string
}
export type TreinoCardio = { id: string; modalidade: Modalidade; nome: string; resumo: string; trechos: Trecho[] }

export const NIVEIS: Record<Nivel, { nome: string; sinal: string }> = {
  leve: { nome: 'Leve', sinal: 'Dá para conversar' },
  moderado: { nome: 'Moderado', sinal: 'Só frases curtas' },
  forte: { nome: 'Forte', sinal: 'Poucas palavras' },
}

export const duracaoDe = (treino: TreinoCardio) => treino.trechos.reduce((s, t) => s + t.segundos, 0)

/** Em que trecho o treino está aos `segundos`: `resta` é o que falta dele. null quando acabou. */
export function trechoEm(treino: TreinoCardio, segundos: number) {
  let fim = 0
  for (const [indice, t] of treino.trechos.entries()) {
    fim += t.segundos
    if (segundos < fim) return { indice, resta: fim - segundos, fim }
  }
  return null
}

const curto = (segundos: number) => (segundos < 60 ? `${segundos} s` : `${(segundos / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min`)

/** O treino em poucas linhas: os pares que se repetem viram "6 × (…)". */
export function roteiroDe(treino: TreinoCardio): string[] {
  const t = treino.trechos
  const igual = (a?: Trecho, b?: Trecho) => !!a && !!b && a.nome === b.nome && a.segundos === b.segundos
  const linhas: string[] = []
  for (let i = 0; i < t.length; ) {
    let vezes = 1
    while (igual(t[i], t[i + 2 * vezes]) && igual(t[i + 1], t[i + 2 * vezes + 1])) vezes++
    if (vezes > 1) {
      const parte = (x: Trecho) => `${x.curto ?? x.nome.toLowerCase()} ${curto(x.segundos)}`
      linhas.push(`${vezes} × (${parte(t[i])} + ${parte(t[i + 1])})`)
      i += 2 * vezes
    } else {
      linhas.push(`${t[i].nome} · ${curto(t[i].segundos)}`)
      i++
    }
  }
  return linhas
}

/** "1 minuto e 30 segundos", para a voz. */
export function duracaoFalada(segundos: number) {
  const min = Math.floor(segundos / 60)
  const seg = segundos % 60
  return [min ? `${min} ${min === 1 ? 'minuto' : 'minutos'}` : '', seg ? `${seg} segundos` : ''].filter(Boolean).join(' e ')
}

const trecho = (nivel: Nivel, nome: string, minutos: number, curto?: string): Trecho => ({ nivel, nome, segundos: Math.round(minutos * 60), curto })
const vezes = (n: number, ...trechos: Trecho[]) => Array.from({ length: n }, () => trechos).flat()

export const TREINOS_CARDIO: TreinoCardio[] = [
  {
    id: 'caminhada-corrida',
    modalidade: 'corrida',
    nome: 'Caminhada e corrida',
    resumo: '25 min · para começar',
    trechos: [
      trecho('leve', 'Caminhe para aquecer', 5),
      ...vezes(6, trecho('moderado', 'Corra', 1, 'corrida'), trecho('leve', 'Caminhe', 1.5, 'caminhada')),
      trecho('leve', 'Caminhe para soltar', 5),
    ],
  },
  {
    id: 'continua',
    modalidade: 'corrida',
    nome: 'Corrida contínua',
    resumo: '30 min · ritmo constante',
    trechos: [trecho('leve', 'Trote para aquecer', 5), trecho('moderado', 'Corra no seu ritmo', 20), trecho('leve', 'Trote para soltar', 5)],
  },
  {
    id: 'tiros',
    modalidade: 'corrida',
    nome: 'Tiros de 30 segundos',
    resumo: '23 min · intervalado',
    trechos: [trecho('leve', 'Trote para aquecer', 8), ...vezes(10, trecho('forte', 'Tiro', 0.5), trecho('leve', 'Trote', 0.5)), trecho('leve', 'Trote para soltar', 5)],
  },
  {
    id: 'intervalado',
    modalidade: 'corrida',
    nome: 'Intervalos de 3 min',
    resumo: '33 min · intervalado',
    trechos: [trecho('leve', 'Trote para aquecer', 8), ...vezes(4, trecho('forte', 'Corra forte', 3, 'forte'), trecho('leve', 'Trote', 2)), trecho('leve', 'Trote para soltar', 5)],
  },
  {
    id: 'longo',
    modalidade: 'corrida',
    nome: 'Corrida longa',
    resumo: '45 min · resistência',
    trechos: [trecho('leve', 'Caminhe para aquecer', 5), trecho('leve', 'Corra bem leve', 35), trecho('leve', 'Caminhe para soltar', 5)],
  },
  {
    id: 'giro-leve',
    modalidade: 'bike',
    nome: 'Giro curto',
    resumo: '20 min · para começar',
    trechos: [trecho('leve', 'Pedale para aquecer', 4), trecho('moderado', 'Pedale no seu ritmo', 12), trecho('leve', 'Pedale solto', 4)],
  },
  {
    id: 'intervalado-bike',
    modalidade: 'bike',
    nome: 'Intervalos de 1 min',
    resumo: '29 min · intervalado',
    trechos: [trecho('leve', 'Pedale para aquecer', 8), ...vezes(8, trecho('forte', 'Pedale forte', 1, 'forte'), trecho('leve', 'Pedale leve', 1, 'leve')), trecho('leve', 'Pedale solto', 5)],
  },
  {
    id: 'subida',
    modalidade: 'bike',
    nome: 'Subida',
    resumo: '30 min · força nas pernas',
    trechos: [trecho('leve', 'Pedale para aquecer', 5), ...vezes(3, trecho('forte', 'Suba: aumente a carga', 5, 'subida'), trecho('leve', 'Alivie a carga', 2, 'alívio')), trecho('leve', 'Pedale solto', 4)],
  },
  {
    id: 'pedal-longo',
    modalidade: 'bike',
    nome: 'Pedal longo',
    resumo: '45 min · resistência',
    trechos: [trecho('leve', 'Pedale para aquecer', 5), trecho('moderado', 'Pedale no seu ritmo', 35), trecho('leve', 'Pedale solto', 5)],
  },
]
