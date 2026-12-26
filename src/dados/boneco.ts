// As peças do boneco das demonstrações e as contas para posicioná-las.
// Quadro de 320 × 200, y cresce para baixo. Ângulos em graus: 0 = direita, 90 = baixo.

export type Ponto = [number, number]
export type Cor = 'corpo' | 'apoio' | 'esq' | 'dir'
export type Peca =
  | { tipo: 'membro'; pontos: Ponto[]; cor: Cor; longe?: boolean }
  | { tipo: 'tronco'; de: Ponto; controle: Ponto; ate: Ponto }
  | { tipo: 'cabeca'; centro: Ponto }
  /** Móvel, aparelho ou parede em cena. */
  | { tipo: 'objeto'; pontos: Ponto[] }
  /** Elástico ou cabo. */
  | { tipo: 'elastico'; pontos: Ponto[] }
  /** Anilha ou halter. */
  | { tipo: 'peso'; centro: Ponto; raio: number }

/** Vai até a posição p em "mover" ms e fica nela por "segurar" ms. */
export type Chave = { p: number; mover: number; segurar: number; legenda: string }

export type Movimento = {
  chao: number
  chaves: Chave[]
  /** Movimento contínuo (caminhada, polichinelo…): duração de um ciclo em ms. */
  ciclo?: number
  desenhar: (p: number) => Peca[]
}

export const VOLTA = 2 * Math.PI
export const rad = (graus: number) => (graus * Math.PI) / 180
export const polar = (o: Ponto, graus: number, comprimento: number): Ponto => [
  o[0] + comprimento * Math.cos(rad(graus)),
  o[1] + comprimento * Math.sin(rad(graus)),
]
export const misturar = (a: number, b: number, p: number) => a + (b - a) * p
export const misturarPonto = (a: Ponto, b: Ponto, p: number): Ponto => [misturar(a[0], b[0], p), misturar(a[1], b[1], p)]
export const somar = (a: Ponto, x: number, y: number): Ponto => [a[0] + x, a[1] + y]

/** Joelho ou cotovelo entre dois pontos, sem esticar os ossos. */
export function articulacao(a: Ponto, c: Ponto, primeiro: number, segundo: number, lado: 1 | -1): Ponto {
  const dx = c[0] - a[0]
  const dy = c[1] - a[1]
  const d = Math.min(primeiro + segundo - 0.001, Math.max(Math.abs(primeiro - segundo) + 0.001, Math.hypot(dx, dy)))
  const abertura = Math.acos((primeiro ** 2 + d ** 2 - segundo ** 2) / (2 * primeiro * d))
  const angulo = Math.atan2(dy, dx) + lado * abertura
  return [a[0] + primeiro * Math.cos(angulo), a[1] + primeiro * Math.sin(angulo)]
}

export const membro = (cor: Cor, ...pontos: Ponto[]): Peca => ({ tipo: 'membro', cor, pontos })
export const longe = (cor: Cor, ...pontos: Ponto[]): Peca => ({ tipo: 'membro', cor, pontos, longe: true })
export const tronco = (de: Ponto, ate: Ponto, controle = misturarPonto(de, ate, 0.5)): Peca => ({ tipo: 'tronco', de, controle, ate })
export const cabeca = (centro: Ponto): Peca => ({ tipo: 'cabeca', centro })
export const objeto = (...pontos: Ponto[]): Peca => ({ tipo: 'objeto', pontos })
export const elastico = (...pontos: Ponto[]): Peca => ({ tipo: 'elastico', pontos })
export const peso = (centro: Ponto, raio = 7): Peca => ({ tipo: 'peso', centro, raio })

export const chave = (p: number, legenda: string, mover = 1300, segurar = 1100): Chave => ({ p, mover, segurar, legenda })
export const passos = (...legendas: string[]) => legendas.map((l) => chave(0, l))

/** Braço com cotovelo calculado (ombro → mão). */
export const braco = (cor: Cor, ombro: Ponto, mao: Ponto, lado: 1 | -1) => membro(cor, ombro, articulacao(ombro, mao, 27, 25, lado), mao)
export const comPe = (quadril: Ponto, joelho: Ponto, tornozelo: Ponto): Ponto[] => [quadril, joelho, tornozelo, somar(tornozelo, 11, 1)]
