// Idade, peso e altura de quem treina: escolhem os exercícios, o descanso e o esforço.
// Não vão para o cadastro; só quem entra com senha os guarda na conta, junto com o histórico.

export type Perfil = {
  idade: number
  /** Em kg. */
  peso: number
  /** Em cm. */
  altura: number
  /** De quem são: o e-mail do cadastro neste aparelho. */
  email?: string
  /** Quando foram informados: entre dois aparelhos, vale o mais novo. */
  em?: string
}

/** Degraus de esforço; os três aparecem nos trechos de corrida e bike. */
export type Intensidade = 'leve' | 'moderada' | 'forte'
/** A dos treinos montados: não há escolha na tela, sai da idade e do peso. */
export type IntensidadeDoTreino = Exclude<Intensidade, 'forte'>

const numero = (texto: string) => Number(texto.trim().replace(',', '.'))

/** Lê os três campos do formulário; a altura vale em metros (1,83) ou em centímetros (183). */
export function lerPerfil(idade: string, peso: string, altura: string): Perfil | null {
  const i = numero(idade)
  const p = numero(peso)
  let a = numero(altura)
  if (a > 0 && a < 3) a *= 100
  a = Math.round(a)
  if (!Number.isInteger(i) || i < 12 || i > 100) return null
  if (!(p >= 30 && p <= 250)) return null
  if (!(a >= 120 && a <= 230)) return null
  return { idade: i, peso: Math.round(p * 10) / 10, altura: a }
}

export const imc = ({ peso, altura }: Perfil) => peso / (altura / 100) ** 2

/** Idade ou peso que pedem poupar as articulações: sem movimento explosivo e com mais descanso. */
export const poupar = (p: Perfil) => p.idade >= 60 || imc(p) >= 30

export const intensidadeIndicada = (p: Perfil): IntensidadeDoTreino => (p.idade >= 65 || imc(p) >= 35 ? 'leve' : 'moderada')

/** Frequência cardíaca máxima estimada pela idade (Tanaka, 2001). */
export const fcMaxima = (idade: number) => Math.round(208 - 0.7 * idade)

// Faixas do ACSM em fração da frequência máxima.
const ZONAS: Record<Intensidade, [number, number]> = { leve: [0.57, 0.63], moderada: [0.64, 0.76], forte: [0.77, 0.9] }

/** Batimentos por minuto esperados nesta intensidade. */
export function zonaCardiaca(idade: number, intensidade: Intensidade): [number, number] {
  const [de, ate] = ZONAS[intensidade]
  return [Math.round(fcMaxima(idade) * de), Math.round(fcMaxima(idade) * ate)]
}

/** Gasto estimado em kcal: MET × 3,5 × kg ÷ 200 por minuto. */
export const calorias = (met: number, peso: number, minutos: number) => Math.round((met * 3.5 * peso * minutos) / 200)

const metros = (cm: number) => (cm / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })

export const resumoDoPerfil = (p: Perfil) => `${p.idade} anos · ${p.peso.toLocaleString('pt-BR')} kg · ${metros(p.altura)} m`
