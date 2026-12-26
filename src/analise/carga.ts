// Avaliação da carga de uma série. A câmera não vê o peso: ele é informado pela pessoa, e o
// esforço sai de quantas repetições ainda daria (ou, sem resposta, do quanto ela ficou lenta).
import type { Equipamento } from '../dados/academia.ts'

/** Repetições que ainda daria para fazer: nenhuma, 1 ou 2, 3 ou mais. */
export type Reserva = 0 | 1.5 | 3

export function estimarReserva(perda: number | null): Reserva | null {
  if (perda === null) return null
  return perda < 0.2 ? 3 : perda < 0.45 ? 1.5 : 0
}

/** De quanto em quanto se sobe o peso em cada equipamento (kg). */
export const PASSO: Record<Equipamento, number> = { barra: 2.5, halteres: 1, maquina: 2.5, corpo: 0 }

const kg = (v: number) => `${v.toLocaleString('pt-BR')} kg`
const arredondar = (v: number, passo: number) => Math.round(v / passo) * passo
const acima = (peso: number, passo: number) => Math.max(peso + passo, arredondar(peso * 1.05, passo))
const abaixo = (peso: number, passo: number) => Math.max(passo, Math.min(peso - passo, arredondar(peso * 0.9, passo)))

export type Carga = {
  frase: string
  /** Sugestão para a próxima série, quando há peso informado. */
  proximo: number | null
  /** Estimativa do máximo para uma repetição. */
  maximo: number | null
  zona: 'força' | 'massa muscular' | 'resistência'
}

export function avaliarCarga({
  peso,
  reps,
  reserva,
  nota,
  equipamento,
}: {
  peso: number
  reps: number
  reserva: Reserva | null
  nota: number
  equipamento: Equipamento
}): Carga {
  const passo = PASSO[equipamento]
  const temPeso = peso > 0 && passo > 0
  const zona = reps <= 6 ? 'força' : reps <= 12 ? 'massa muscular' : 'resistência'
  // Fórmula de Epley, somando as repetições que sobraram. Só faz sentido em séries curtas.
  const maximo = temPeso && reps > 0 && reps <= 12 ? Math.round(peso * (1 + (reps + (reserva ?? 0)) / 30)) : null
  const com = (frase: string, proximo: number | null): Carga => ({ frase, proximo, maximo, zona })

  if (nota < 6) {
    if (!temPeso) return com('Primeiro a técnica: vá devagar', null)
    const menor = abaixo(peso, passo)
    return com(`Técnica primeiro: baixe para ${kg(menor)}`, menor)
  }
  if (reserva === null) return com('Responda para avaliar a carga', null)
  if (reserva === 3) {
    if (!temPeso) return com('Sobrou força: faça mais repetições', null)
    const maior = acima(peso, passo)
    return com(`Sobrou força: suba para ${kg(maior)}`, maior)
  }
  if (!temPeso) return com(reserva === 0 ? 'No limite: descanse bem' : 'Boa intensidade', null)
  if (reserva === 0 && reps < 6) {
    const menor = Math.max(passo, peso - passo)
    return com(`No limite cedo: baixe para ${kg(menor)}`, menor)
  }
  return com(reserva === 0 ? `No limite: mantenha ${kg(peso)}` : `Carga boa: mantenha ${kg(peso)}`, peso)
}

/** Na ficha há uma meta de repetições ("8 a 12"): passou dela, sobe a carga; não chegou, baixa. */
export function avaliarPelaMeta({ peso, reps, meta, nota, equipamento }: { peso: number; reps: number; meta: string; nota: number; equipamento: Equipamento }) {
  const passo = PASSO[equipamento]
  const temPeso = peso > 0 && passo > 0
  // Técnica ruim vem antes de qualquer conta de carga.
  if (nota < 6) return avaliarCarga({ peso, reps, reserva: null, nota, equipamento }).frase
  const [minimo, maximo = minimo] = meta.match(/\d+/g)!.map(Number)
  if (reps >= maximo) return temPeso ? `Meta batida: suba para ${kg(acima(peso, passo))}` : 'Meta batida: muito bem'
  if (reps < minimo) return temPeso ? `Abaixo da meta: baixe para ${kg(abaixo(peso, passo))}` : 'Abaixo da meta: descanse bem'
  return temPeso ? `Na meta: mantenha ${kg(peso)}` : 'Na meta'
}
