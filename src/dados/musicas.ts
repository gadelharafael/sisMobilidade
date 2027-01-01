// As músicas do treino. São tocadas pelo próprio aparelho (lib/sintetizador.ts): não há arquivo para
// baixar nem direito de terceiros. Cada tema tem cinco faixas, que se revezam como numa rádio.
// Aqui fica só a partitura: dado o passo (um dezesseis avos de compasso), o que soa nele.
import type { Tipo } from './gerador.ts'

export type TemaMusical = 'academia' | 'calistenia' | 'cardio' | 'yoga' | 'respiracao' | 'leve'

export const TEMA_DA_AREA: Record<Tipo, TemaMusical> = {
  academia: 'academia',
  calistenia: 'calistenia',
  corrida: 'cardio',
  bike: 'cardio',
  yoga: 'yoga',
  respiracao: 'respiracao',
  lombar: 'leve',
}

export type Som =
  | 'bumbo' | 'palma' | 'caixa' | 'chimbal' | 'aberto' | 'subida' | 'prato'
  | 'baixo' | 'acorde' | 'piano' | 'pad' | 'lead' | 'sino' | 'flauta' | 'tigela' | 'passaro'

/** `notas` em MIDI (69 é o lá de 440 Hz); `passos` é quanto dura; `forca` vai de 0 a 1. */
export type Evento = { som: Som; notas?: number[]; passos?: number; forca?: number }

export type Natureza = 'mar' | 'chuva' | 'vento'

const ESCALAS = {
  maior: [0, 2, 4, 5, 7, 9, 11],
  menor: [0, 2, 3, 5, 7, 8, 10],
  dorico: [0, 2, 3, 5, 7, 9, 10],
}

/**
 * Cada padrão tem 16 passos, um compasso. Na bateria, `x` é uma batida e `.` é silêncio; no chimbal,
 * `o` é o aberto. No baixo, `x` é a nota do acorde, `o` uma oitava acima e `5` a quinta. Nas
 * melodias, o número escolhe a nota do acorde (0, 1, 2), seguindo pela oitava de cima (3, 4, 5).
 */
export type Faixa = {
  nome: string
  bpm: number
  /** A nota que dá o tom, na região do baixo. */
  tom: number
  escala: keyof typeof ESCALAS
  /** Um grau da escala por compasso (0 é o primeiro), repetindo. */
  acordes: number[]
  bumbo?: string
  palma?: string
  caixa?: string
  chimbal?: string
  baixo?: string
  /** Toques curtos de acorde (`x`) ou o acorde sustentado o compasso inteiro. */
  ritmo?: string
  harmonia: 'acorde' | 'piano' | 'pad'
  melodia: string[]
  voz: 'lead' | 'sino' | 'flauta' | 'tigela'
  natureza?: Natureza
  passaros?: boolean
  /** Sem partes que entram e saem: tudo soa o tempo todo, suave. */
  calma?: boolean
}

const QUATRO = 'x...x...x...x...'
const DOIS_E_QUATRO = '....x.......x...'
const CONTRA = '..o...o...o...o.'
const OITO = 'x.x.x.x.x.x.x.x.'
const CHEIO = 'xxxxxxxxxxxxxxxx'

export const FAIXAS: Record<TemaMusical, Faixa[]> = {
  academia: [
    { nome: 'Neon', bpm: 126, tom: 45, escala: 'menor', acordes: [0, 5, 2, 6], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: '..x...x...x...xo', ritmo: '..x...x...x...x.', harmonia: 'acorde', voz: 'lead', melodia: ['0...2...3...2.1.', '3...2...4...2...'] },
    { nome: 'Turbina', bpm: 128, tom: 41, escala: 'menor', acordes: [0, 3, 5, 6], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: 'xxo.xxo.xxo.xxo.', baixo: 'x.xx.x.xx.xx.x.o', ritmo: 'x..x..x.........', harmonia: 'acorde', voz: 'lead', melodia: ['0..3..5..3..2...', '5..3..4..3..2.1.'] },
    { nome: 'Ferro', bpm: 124, tom: 43, escala: 'menor', acordes: [0, 6, 5, 6], bumbo: 'x...x...x...x.x.', palma: DOIS_E_QUATRO, chimbal: CHEIO, baixo: '.x.x.x.o.x.x.x.o', ritmo: '...x..x....x..x.', harmonia: 'acorde', voz: 'lead', melodia: ['0.....0...2.....', '3.....3...4...2.'] },
    { nome: 'Impacto', bpm: 130, tom: 38, escala: 'menor', acordes: [0, 2, 6, 3], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: 'x.o.x.o.x.o.x.o.', baixo: 'x.o.x.o.x.o.x.o.', ritmo: 'x.....x.....x...', harmonia: 'acorde', voz: 'lead', melodia: ['3.3.4.3.5.3.4.2.', '3...3.4...5.4.3.'] },
    { nome: 'Energia', bpm: 125, tom: 48, escala: 'maior', acordes: [5, 3, 0, 4], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: 'x..x..x...x.x...', ritmo: '..x..x....x..x..', harmonia: 'piano', voz: 'lead', melodia: ['4...3...2...1...', '3..4..5.....3...'] },
  ],
  calistenia: [
    { nome: 'Gravidade', bpm: 140, tom: 40, escala: 'menor', acordes: [0, 0, 5, 6], bumbo: 'x......x..x.....', palma: '........x.......', chimbal: 'x.x.x.x.x.xxx.x.', baixo: 'x......o..x.....', harmonia: 'pad', voz: 'lead', melodia: ['3...5.4.3.......', '3...5.4.2...1...'] },
    { nome: 'Impulso', bpm: 132, tom: 45, escala: 'dorico', acordes: [0, 3, 0, 6], bumbo: 'x..x......x.....', caixa: '....x..x.x..x...', chimbal: 'x.x.x.x.x.x.x.o.', baixo: 'x..x..x...x.x..5', ritmo: '......x.......x.', harmonia: 'acorde', voz: 'lead', melodia: ['0.2.3...0.2.4...', '3.2.0...5.4.3...'] },
    { nome: 'Parkour', bpm: 170, tom: 41, escala: 'menor', acordes: [0, 5, 3, 6], bumbo: 'x.........x.....', caixa: DOIS_E_QUATRO, chimbal: OITO, baixo: 'x.......x.x.....', harmonia: 'pad', voz: 'lead', melodia: ['3.......5...4...', '2.......3.......'] },
    { nome: 'Rua', bpm: 128, tom: 43, escala: 'menor', acordes: [0, 0, 3, 5], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: '..x...x...x...xo', baixo: 'xx.xx.xx.xx.x.o.', ritmo: 'x.........x.....', harmonia: 'acorde', voz: 'lead', melodia: ['0..0..3..0..2.1.', '0..0..4..3..2...'] },
    { nome: 'Explosão', bpm: 150, tom: 38, escala: 'menor', acordes: [0, 6, 5, 4], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: '..x...x...x..x.x', ritmo: 'x..x..x..x..x...', harmonia: 'acorde', voz: 'lead', melodia: ['3.4.5...3.4.5...', '5.4.3...2.3.4...'] },
  ],
  cardio: [
    { nome: 'Pista', bpm: 138, tom: 45, escala: 'menor', acordes: [0, 5, 2, 6], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: '.xxx.xxx.xxx.xxx', harmonia: 'pad', voz: 'lead', melodia: ['0.2.3.2.0.2.3.2.', '3.4.5.4.3.2.1.2.'] },
    { nome: 'Horizonte', bpm: 132, tom: 40, escala: 'menor', acordes: [0, 6, 5, 6], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: 'x.o.x.o.x.o.x.o.', baixo: '..x...x...x...x.', ritmo: '...x...x...x...x', harmonia: 'acorde', voz: 'lead', melodia: ['3.......2...1...', '4.......5...4...'] },
    { nome: 'Velocidade', bpm: 150, tom: 36, escala: 'menor', acordes: [0, 3, 5, 6], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: '..x...x...x...x.', ritmo: 'x.....x.....x...', harmonia: 'acorde', voz: 'lead', melodia: ['3.3.5.3.4.3.5.3.', '3.3.4.3.2.3.1.3.'] },
    { nome: 'Estrada', bpm: 160, tom: 43, escala: 'dorico', acordes: [0, 3, 6, 3], bumbo: QUATRO, caixa: DOIS_E_QUATRO, chimbal: OITO, baixo: 'x.o.x.o.x.o.x.o.', harmonia: 'pad', voz: 'lead', melodia: ['0...1...2...3...', '5...4...3...2...'] },
    { nome: 'Sprint', bpm: 170, tom: 41, escala: 'menor', acordes: [0, 5, 6, 0], bumbo: QUATRO, palma: DOIS_E_QUATRO, chimbal: CONTRA, baixo: 'x.x.x.x.x.x.x.x.', ritmo: '..x.......x.....', harmonia: 'acorde', voz: 'lead', melodia: ['0.3.2.3.4.3.2.3.', '0.3.5.3.4.3.5.4.'] },
  ],
  yoga: [
    { nome: 'Amanhecer', bpm: 64, tom: 50, escala: 'maior', acordes: [0, 3, 0, 4], harmonia: 'pad', voz: 'sino', passaros: true, calma: true, melodia: ['3.......4.......', '....5.......4...', '2.......3.......', '................'] },
    { nome: 'Floresta', bpm: 60, tom: 43, escala: 'maior', acordes: [0, 5, 3, 4], harmonia: 'pad', voz: 'flauta', natureza: 'vento', passaros: true, calma: true, melodia: ['3.......5...4...', '3...............', '2.......4...3...', '................'] },
    { nome: 'Lótus', bpm: 66, tom: 40, escala: 'dorico', acordes: [0, 3, 0, 6], bumbo: 'x.......x.......', harmonia: 'pad', voz: 'sino', calma: true, melodia: ['0...2...3.......', '........4...3...', '2...3...5.......', '................'] },
    { nome: 'Sereno', bpm: 70, tom: 48, escala: 'maior', acordes: [0, 2, 3, 1], ritmo: 'x.......x.......', harmonia: 'piano', voz: 'flauta', natureza: 'mar', calma: true, melodia: ['4.......3.......', '........2...3...', '5.......4.......', '3...............'] },
    { nome: 'Brisa', bpm: 62, tom: 45, escala: 'maior', acordes: [0, 4, 5, 3], harmonia: 'pad', voz: 'flauta', natureza: 'vento', calma: true, melodia: ['3...4...5.......', '................', '4...3...2.......', '................'] },
  ],
  respiracao: [
    { nome: 'Oceano', bpm: 60, tom: 45, escala: 'maior', acordes: [0, 0, 3, 3], harmonia: 'pad', voz: 'tigela', natureza: 'mar', calma: true, melodia: ['0...............', '................', '................', '................'] },
    { nome: 'Chuva', bpm: 60, tom: 41, escala: 'maior', acordes: [0, 0, 5, 5], harmonia: 'pad', voz: 'sino', natureza: 'chuva', calma: true, melodia: ['................', '3...............', '................', '........5.......'] },
    { nome: 'Tigelas', bpm: 56, tom: 38, escala: 'maior', acordes: [0, 0, 0, 0], harmonia: 'pad', voz: 'tigela', calma: true, melodia: ['0...............', '................', '2...............', '................'] },
    { nome: 'Vento', bpm: 58, tom: 43, escala: 'dorico', acordes: [0, 0, 3, 3], harmonia: 'pad', voz: 'flauta', natureza: 'vento', calma: true, melodia: ['3...............', '................', '................', '2...............'] },
    { nome: 'Silêncio', bpm: 52, tom: 40, escala: 'maior', acordes: [0, 0, 4, 4, 3, 3, 0, 0], harmonia: 'pad', voz: 'sino', calma: true, melodia: ['4...............', '................', '................', '................'] },
  ],
  leve: [
    { nome: 'Café', bpm: 80, tom: 41, escala: 'maior', acordes: [1, 4, 0, 5], bumbo: 'x......x..x.....', caixa: DOIS_E_QUATRO, chimbal: OITO, baixo: 'x.........x...5.', ritmo: 'x.........x.....', harmonia: 'piano', voz: 'sino', calma: true, melodia: ['........3...4...', '................', '....5...4.......', '................'] },
    { nome: 'Tarde', bpm: 76, tom: 38, escala: 'dorico', acordes: [0, 3, 6, 2], bumbo: 'x.......x.......', caixa: DOIS_E_QUATRO, chimbal: '..x...x...x...x.', baixo: 'x.......x.....5.', ritmo: 'x.....x.........', harmonia: 'piano', voz: 'flauta', calma: true, melodia: ['3.......5.......', '................', '4.......2.......', '................'] },
    { nome: 'Nuvem', bpm: 84, tom: 48, escala: 'maior', acordes: [3, 2, 1, 0], bumbo: 'x.........x.....', caixa: DOIS_E_QUATRO, chimbal: OITO, baixo: 'x.....x...x.....', harmonia: 'pad', voz: 'sino', calma: true, melodia: ['0...2...3...2...', '................', '4...3...2...0...', '................'] },
    { nome: 'Calma', bpm: 72, tom: 43, escala: 'maior', acordes: [0, 3, 4, 3], bumbo: 'x.......x.......', chimbal: '..x...x...x...x.', baixo: 'x.......5.......', ritmo: 'x.......x.......', harmonia: 'piano', voz: 'flauta', natureza: 'mar', calma: true, melodia: ['4.......3.......', '2...............', '3.......5.......', '................'] },
    { nome: 'Rio', bpm: 88, tom: 45, escala: 'menor', acordes: [0, 5, 3, 4], bumbo: 'x......x..x.....', caixa: DOIS_E_QUATRO, chimbal: OITO, baixo: 'x..x......x.x...', ritmo: '..x.......x.....', harmonia: 'piano', voz: 'sino', calma: true, melodia: ['3...4...........', '................', '5...4...3.......', '................'] },
  ],
}

/** A nota do grau `grau` da escala da faixa, contando oitavas quando passa de sete. */
const notaDaEscala = (f: Faixa, grau: number) => f.tom + ESCALAS[f.escala][grau % 7] + 12 * Math.floor(grau / 7)

/** O acorde do compasso, da nota mais grave para a mais aguda, uma oitava acima do baixo. */
export function acordeDe(f: Faixa, compasso: number): number[] {
  const grau = f.acordes[compasso % f.acordes.length]
  return [0, 2, 4].map((i) => notaDaEscala(f, grau + i) + 12)
}

/** Quantos compassos a faixa toca antes de passar para a próxima: uns três minutos. */
export function compassosDe(f: Faixa) {
  const bloco = f.calma ? 8 : 32
  return bloco * Math.max(1, Math.round((180 * f.bpm) / 240 / bloco))
}

/** As faixas animadas abrem sem a melodia, fazem uma pausa e voltam. */
export function parteDe(f: Faixa, compasso: number): 'base' | 'cheia' | 'pausa' {
  if (f.calma) return 'cheia'
  const no = compasso % 32
  return no < 8 ? 'base' : no >= 16 && no < 20 ? 'pausa' : 'cheia'
}

/** Quantos passos até a próxima nota do padrão: é o quanto esta dura. */
function ate(padrao: string, passo: number) {
  let n = 1
  while (n < 16 && padrao[(passo + n) % 16] === '.') n++
  return n
}

/** Tudo o que começa a soar neste passo da faixa. */
export function eventosDoPasso(f: Faixa, passo: number): Evento[] {
  const compasso = Math.floor(passo / 16)
  const p = passo % 16
  const parte = parteDe(f, compasso)
  const acorde = acordeDe(f, compasso)
  const soa = (padrao?: string) => !!padrao && padrao[p] !== '.'
  const sons: Evento[] = []
  const suave = f.calma ? 0.45 : 1

  if (parte !== 'pausa') {
    if (soa(f.bumbo)) sons.push({ som: 'bumbo', forca: suave })
    if (soa(f.palma)) sons.push({ som: 'palma', forca: suave })
    if (soa(f.caixa)) sons.push({ som: 'caixa', forca: suave })
    if (soa(f.baixo)) {
      const marca = f.baixo![p]
      const nota = acorde[0] - 12 + (marca === 'o' ? 12 : marca === '5' ? 7 : 0)
      sons.push({ som: 'baixo', notas: [nota], passos: Math.min(f.calma ? 8 : 4, ate(f.baixo!, p)), forca: suave })
    }
  }
  if (soa(f.chimbal) && parte !== 'pausa') sons.push({ som: f.chimbal![p] === 'o' ? 'aberto' : 'chimbal', forca: suave * (p % 4 ? 0.7 : 1) })

  if (parte !== 'base') {
    // Acorde sustentado no começo do compasso e, se a faixa tiver, os toques no ritmo.
    if (f.harmonia === 'pad' && p === 0) sons.push({ som: 'pad', notas: acorde, passos: 16 })
    if (soa(f.ritmo)) sons.push({ som: f.harmonia === 'pad' ? 'acorde' : f.harmonia, notas: acorde, passos: f.calma ? 6 : 2, forca: suave })
    const frase = f.melodia[Math.floor(compasso / (f.calma ? 1 : 2)) % f.melodia.length]
    if (frase[p] !== '.') {
      const n = Number(frase[p])
      const oitava = parte === 'cheia' && !f.calma && compasso % 32 >= 24 ? 12 : 0
      sons.push({ som: f.voz, notas: [acorde[n % 3] + 12 * Math.floor(n / 3) + oitava], passos: Math.min(f.calma ? 12 : 3, ate(frase, p)) })
    }
  }

  // Antes de voltar com tudo, um som que sobe; na volta, o prato.
  if (!f.calma && p === 0 && compasso % 32 === 19) sons.push({ som: 'subida', passos: 16 })
  if (!f.calma && p === 0 && (compasso % 32 === 20 || compasso % 32 === 8)) sons.push({ som: 'prato' })
  // Passarinho de vez em quando, sem desenho que se repita a cada compasso.
  if (f.passaros && (passo % 53 === 7 || passo % 131 === 40)) sons.push({ som: 'passaro' })
  return sons
}
