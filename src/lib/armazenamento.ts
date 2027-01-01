// Tudo fica no navegador deste aparelho (localStorage). Quem aceitar também guarda o histórico no
// e-mail (lib/historico.ts).
import { useSyncExternalStore } from 'react'
import { soTrajetosRecentes, type Trajeto } from '../analise/percurso.ts'
import type { Medidas } from '../analise/postura.ts'
import type { Perfil } from '../dados/perfil.ts'
import type { Preferencias } from '../dados/plano.ts'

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
  /** O dia da série do mês que este treino cumpriu ("2027-01-04"). */
  planoDia?: string
}
export type DorSalva = { id: string; data: string; nota: number }
/** Só no iPhone: graus de cada lado (teste com o sensor) ou a assimetria ao caminhar, do app Saúde (%). */
export type SensorSalvo =
  | { id: string; data: string; tipo: 'inclinacao' | 'equilibrio'; direita: number; esquerda: number }
  | { id: string; data: string; tipo: 'caminhada'; assimetria: number }
/** Quantas vezes a pessoa pediu outro treino num dia; `em` diz qual vale entre dois aparelhos. */
export type Troca = { n: number; em: string }
type SemCarimbo<T> = T extends unknown ? Omit<T, 'id' | 'data'> : never
/** Só os números do raio-X; as fotos não são guardadas. */
export type RaioXSalvo = { id: string; data: string; nota: number; medidas: Medidas }

export type Dados = {
  testes: TesteSalvo[]
  treinos: TreinoSalvo[]
  dores: DorSalva[]
  raiox: RaioXSalvo[]
  sensores: SensorSalvo[]
  triagem: { data: string; sinais: string[] } | null
  voz: boolean
  /** Treinar com a câmera corrigindo. */
  personal: boolean
  /** Qual câmera filma: a de selfie (se não disser) ou a de trás. Vale só neste aparelho. */
  camera?: 'frontal' | 'traseira'
  /** Treinar com música no lugar da voz. Vale só neste aparelho. */
  musica?: boolean
  /** Idade, peso e altura, para montar os treinos. */
  perfil: Perfil | null
  /** Objetivo, dias, tempo e local da série do mês. */
  preferencias?: Preferencias
  /** Os dias ("2027-01-04") em que a pessoa trocou o treino da série. */
  trocas?: Record<string, Troca>
  /** E-mail de quem são estes dados. */
  conta?: string
  /** Quando os registros guardados no e-mail foram apagados: o que é mais antigo não volta. */
  apagadoEm?: string
}

const CHAVE = 'sismobilidade:v1'
const VAZIO: Dados = { testes: [], treinos: [], dores: [], raiox: [], sensores: [], triagem: null, voz: true, personal: true, perfil: null }

function carregar(chave = CHAVE): Dados {
  try {
    const bruto = localStorage.getItem(chave)
    return bruto ? { ...VAZIO, ...(JSON.parse(bruto) as Partial<Dados>) } : VAZIO
  } catch {
    return VAZIO
  }
}

let atual = carregar()
const ouvintes = new Set<() => void>()

export function assinarDados(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

export const lerDados = () => atual

function gravar(chave: string, dados: Dados) {
  try {
    localStorage.setItem(chave, JSON.stringify(dados))
  } catch {
    // Sem espaço ou navegação privada: os dados valem só até fechar a página.
  }
}

export function atualizar(mudar: (d: Dados) => Dados) {
  atual = mudar(atual)
  gravar(CHAVE, atual)
  ouvintes.forEach((avisar) => avisar())
}

/**
 * Passa o aparelho para este e-mail. O que ainda não tinha dono é dele; os dados de outro e-mail
 * ficam guardados à parte, sem misturar.
 */
export function ligarConta(conta: string) {
  if (atual.conta === conta) return
  // A versão com senha marcava os dados com um código, não com o e-mail: são de quem está aqui.
  const anterior = atual.conta?.includes('@') ? atual.conta : undefined
  if (anterior) gravar(`${CHAVE}:${anterior}`, atual)
  atualizar((d) =>
    anterior
      ? { ...carregar(`${CHAVE}:${conta}`), voz: d.voz, personal: d.personal, camera: d.camera, musica: d.musica, conta }
      : // Um "apagar" feito antes de haver dono não vale para o que está no e-mail.
        { ...d, apagadoEm: undefined, conta },
  )
}

/** Acrescenta um treino ao histórico. */
export const registrarTreino = (treino: Omit<TreinoSalvo, 'id' | 'data'>) =>
  atualizar((d) => ({ ...d, treinos: soTrajetosRecentes([...d.treinos, { ...carimbo(), ...treino }]) }))

/** Acrescenta uma medida do sensor ou do app Saúde. */
export const registrarSensor = (medida: SemCarimbo<SensorSalvo>) =>
  atualizar((d) => ({ ...d, sensores: [...d.sensores, { ...carimbo(), ...medida }] }))

/** Apaga o histórico; o perfil e as preferências continuam. Se está guardado no e-mail, apaga lá também. */
export const apagarTudo = (naConta = false) =>
  atualizar((d) => ({
    ...VAZIO,
    triagem: d.triagem,
    voz: d.voz,
    personal: d.personal,
    camera: d.camera,
    musica: d.musica,
    perfil: d.perfil,
    preferencias: d.preferencias,
    conta: d.conta,
    apagadoEm: naConta ? new Date().toISOString() : d.apagadoEm,
  }))

export const salvarPreferencias = (preferencias: Preferencias) =>
  atualizar((d) => ({ ...d, preferencias: { ...preferencias, em: new Date().toISOString() } }))

/** Outro treino para um dia, ou de volta ao anterior. As trocas de mais de duas semanas saem. */
export const trocarTreino = (dia: string, n: number) =>
  atualizar((d) => {
    const velhas = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)
    const guardadas = Object.entries(d.trocas ?? {}).filter(([chave]) => chave >= velhas)
    return { ...d, trocas: { ...Object.fromEntries(guardadas), [dia]: { n, em: new Date().toISOString() } } }
  })

export const useDados = () => useSyncExternalStore(assinarDados, lerDados)

export const cameraEscolhida = () => atual.camera ?? 'frontal'
export const escolherCamera = (camera: 'frontal' | 'traseira') => atualizar((d) => ({ ...d, camera }))
export const useCameraEscolhida = () => useSyncExternalStore(assinarDados, cameraEscolhida)

export const carimbo = () => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
  data: new Date().toISOString(),
})
