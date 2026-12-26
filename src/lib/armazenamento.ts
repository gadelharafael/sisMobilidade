// Tudo fica só no navegador deste aparelho (localStorage).
import { useSyncExternalStore } from 'react'
import { soTrajetosRecentes, type Trajeto } from '../analise/percurso.ts'
import type { Medidas } from '../analise/postura.ts'
import type { Perfil } from '../dados/perfil.ts'

export type TesteSalvo = { id: string; data: string; esquerda: number; direita: number; ombros: number; quadris: number }
export type TreinoSalvo = {
  id: string
  data: string
  exercicio: string
  detalhe: string
  ladoDificil?: 'esquerdo' | 'direito' | 'iguais'
  /** Tempo ativo, para a meta semanal. */
  minutos?: number
  /** Igualdade entre os lados, em %, medida pelo personal. */
  simetria?: number
  /** Carga usada, em kg. */
  peso?: number
  /** Caminho feito na rua, para rever no mapa. Só os mais novos guardam. */
  trajeto?: Trajeto
}
export type DorSalva = { id: string; data: string; nota: number }
/** Só os números do raio-X; as fotos não são guardadas. */
export type RaioXSalvo = { id: string; data: string; nota: number; medidas: Medidas }

export type Dados = {
  testes: TesteSalvo[]
  treinos: TreinoSalvo[]
  dores: DorSalva[]
  raiox: RaioXSalvo[]
  triagem: { data: string; sinais: string[] } | null
  voz: boolean
  /** Treinar com a câmera corrigindo. */
  personal: boolean
  /** Idade, peso e altura, para montar os treinos. Fica só no aparelho. */
  perfil: Perfil | null
}

const CHAVE = 'sismobilidade:v1'
const VAZIO: Dados = { testes: [], treinos: [], dores: [], raiox: [], triagem: null, voz: true, personal: true, perfil: null }

function carregar(): Dados {
  try {
    const bruto = localStorage.getItem(CHAVE)
    return bruto ? { ...VAZIO, ...(JSON.parse(bruto) as Partial<Dados>) } : VAZIO
  } catch {
    return VAZIO
  }
}

let atual = carregar()
const ouvintes = new Set<() => void>()

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

export const lerDados = () => atual

export function atualizar(mudar: (d: Dados) => Dados) {
  atual = mudar(atual)
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atual))
  } catch {
    // Sem espaço ou navegação privada: os dados valem só até fechar a página.
  }
  ouvintes.forEach((avisar) => avisar())
}

/** Acrescenta um treino ao histórico. */
export const registrarTreino = (treino: Omit<TreinoSalvo, 'id' | 'data'>) =>
  atualizar((d) => ({ ...d, treinos: soTrajetosRecentes([...d.treinos, { ...carimbo(), ...treino }]) }))

/** Apaga o histórico; o perfil e as preferências continuam. */
export const apagarTudo = () => atualizar((d) => ({ ...VAZIO, triagem: d.triagem, voz: d.voz, personal: d.personal, perfil: d.perfil }))

export const useDados = () => useSyncExternalStore(assinar, lerDados)

export const carimbo = () => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
  data: new Date().toISOString(),
})
