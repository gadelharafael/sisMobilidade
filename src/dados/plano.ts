// A série do mês: um treino diferente em cada dia da semana, o mesmo até o mês virar; no mês
// seguinte, outros exercícios. Sai do perfil (idade, peso e altura), do que a pessoa escolheu e do
// que a IA achou nas avaliações. A série de uma semana é a do mês em que cai a segunda-feira, então
// ela muda na primeira segunda de cada mês. Textos de tela precisam caber em uma linha.
import { comparar } from '../analise/inclinacao.ts'
import { achar, ajustes } from '../analise/postura.ts'
import type { Dados } from '../lib/armazenamento.ts'
import type { Ficha } from './fichas.ts'
import { adaptar, bloco, DO_MOVIMENTO, ehSuave, itensDaFicha, minutosDaFicha, ritmoDe, yoga, type Duracao, type Pedido } from './gerador.ts'
import { imc, intensidadeIndicada, poupar, type Perfil } from './perfil.ts'
import { montarSessao, segundosDe, type Bloco, type IdExercicio } from './treinos.ts'

export type Objetivo = 'emagrecer' | 'forca' | 'postura'
export type Local = 'casa' | 'academia'
export type DiasPorSemana = 3 | 4 | 5 | 6
/** O que a pessoa escolhe; `em` diz qual é a escolha mais nova entre dois aparelhos. */
export type Preferencias = { objetivo: Objetivo; dias: DiasPorSemana; minutos: Duracao; local: Local; em?: string }

export const OBJETIVOS: { id: Objetivo; nome: string }[] = [
  { id: 'emagrecer', nome: 'Emagrecer' },
  { id: 'forca', nome: 'Ganhar força' },
  { id: 'postura', nome: 'Postura' },
]
export const DIAS_POR_SEMANA: DiasPorSemana[] = [3, 4, 5, 6]
export const LOCAIS: { id: Local; nome: string }[] = [
  { id: 'casa', nome: 'Em casa' },
  { id: 'academia', nome: 'Academia' },
]

/** Enquanto a pessoa não escolhe: cinco dias de 30 minutos em casa (a meta de 150 min da semana). */
export const preferenciasPadrao = (perfil: Perfil): Preferencias => ({ objetivo: imc(perfil) >= 27 ? 'emagrecer' : 'forca', dias: 5, minutos: 30, local: 'casa' })

export type Foco = 'pernas' | 'peito' | 'costas' | 'ombros' | 'gluteos' | 'corpo' | 'cardio' | 'yoga' | 'mobilidade' | 'alongar'

export const FOCOS: Record<Foco, { nome: string; leve?: boolean }> = {
  pernas: { nome: 'Pernas e glúteos' },
  peito: { nome: 'Peito e tríceps' },
  costas: { nome: 'Costas e bíceps' },
  ombros: { nome: 'Ombros e braços' },
  gluteos: { nome: 'Glúteos e posterior' },
  corpo: { nome: 'Corpo todo' },
  cardio: { nome: 'Cardio e core' },
  yoga: { nome: 'Yoga leve', leve: true },
  mobilidade: { nome: 'Mobilidade', leve: true },
  alongar: { nome: 'Alongar e respirar', leve: true },
}

// De segunda a domingo. Os dias de descanso levam uma sessão leve, para soltar o corpo.
const SEMANAS: Record<DiasPorSemana, Foco[]> = {
  3: ['corpo', 'yoga', 'corpo', 'mobilidade', 'corpo', 'yoga', 'alongar'],
  4: ['pernas', 'peito', 'yoga', 'gluteos', 'costas', 'mobilidade', 'alongar'],
  5: ['pernas', 'peito', 'cardio', 'costas', 'corpo', 'yoga', 'alongar'],
  6: ['pernas', 'peito', 'costas', 'cardio', 'gluteos', 'ombros', 'alongar'],
}

/* ---------------- o sorteio do mês ---------------- */

/** Embaralha sempre igual para a mesma semente: a série não muda de um dia para o outro. */
export function embaralhar<T>(lista: readonly T[], semente: string): T[] {
  let h = 2166136261
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const sorteio = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

/** Vai tirando da lista sorteada, continuando de onde o dia anterior parou, sem repetir no dia. */
function baralho<T>(lista: readonly T[], semente: string) {
  const fila = embaralhar(lista, semente)
  let proximo = 0
  return (usados: Set<T>): T | undefined => {
    for (let n = 0; n < fila.length; n++) {
      const item = fila[proximo++ % fila.length]
      if (!usados.has(item)) {
        usados.add(item)
        return item
      }
    }
    return undefined
  }
}

/** Escolhe um exercício de cada grupo pedido, na ordem. */
function montarDia<G extends string, T>(ordem: G[], baralhos: Record<G, (usados: Set<T>) => T | undefined>, usados: Set<T>): T[] {
  return ordem.flatMap((grupo) => baralhos[grupo](usados) ?? [])
}

const baralhos = <G extends string, T>(grupos: Record<G, readonly T[]>, mes: string) =>
  Object.fromEntries(Object.entries<readonly T[]>(grupos).map(([g, lista]) => [g, baralho(lista, `${mes} ${g}`)])) as Record<G, (usados: Set<T>) => T | undefined>

/* ---------------- em casa: peso do corpo e elástico ---------------- */

type Grupo = 'pernas' | 'gluteos' | 'peito' | 'costas' | 'ombros' | 'biceps' | 'triceps'

const CASA: Record<Grupo, IdExercicio[]> = {
  pernas: ['agachamentoElastico', 'afundo', 'agachamento', 'panturrilha', 'sentarLevantar', 'passoElastico', 'degrau'],
  gluteos: ['ponteElastico', 'bomDia', 'ponte', 'passoElastico'],
  peito: ['flexao', 'empurrar', 'crucifixo', 'flexaoFechada'],
  costas: ['remadaElastico', 'puxada', 'abertura'],
  ombros: ['desenvolvimento', 'elevacaoLateral', 'abertura'],
  biceps: ['rosca', 'roscaMartelo'],
  triceps: ['tricepsPorta', 'tricepsFrances', 'flexaoFechada'],
}

const FORCA: Partial<Record<Foco, Grupo[]>> = {
  pernas: ['pernas', 'gluteos', 'pernas', 'pernas', 'gluteos', 'pernas'],
  peito: ['peito', 'triceps', 'peito', 'ombros', 'triceps', 'peito'],
  costas: ['costas', 'biceps', 'costas', 'ombros', 'biceps', 'costas'],
  ombros: ['ombros', 'biceps', 'triceps', 'ombros', 'biceps', 'triceps'],
  gluteos: ['gluteos', 'pernas', 'gluteos', 'pernas', 'gluteos', 'pernas'],
  corpo: ['pernas', 'peito', 'costas', 'gluteos', 'ombros', 'pernas'],
}

const AQUECER: IdExercicio[] = ['circulos', 'gatoCamelo', 'inclinacao', 'tornozelo', 'flexor']
const SOLTAR: IdExercicio[] = ['crianca', 'posterior', 'figura4', 'torcao', 'pernasParede']
const NUCLEO: IdExercicio[] = ['curlUp', 'perdigueiro', 'pranchaLateral', 'deadBug', 'pranchaJoelhos']
const CARDIO: IdExercicio[] = ['marcha', 'joelhoAlto', 'polichinelo', 'soco', 'passoElastico', 'degrau']

/** Minutos de cada parte: aquecimento, correção, força, queima, core e volta à calma. */
const PARTES: Record<Duracao, Record<Objetivo, number[]>> = {
  15: { emagrecer: [3, 2, 5, 3, 1, 1], forca: [3, 2, 7, 0, 2, 1], postura: [3, 3, 5, 0, 3, 1] },
  30: { emagrecer: [4, 3, 11, 7, 3, 2], forca: [4, 3, 16, 2, 3, 2], postura: [4, 6, 11, 2, 5, 2] },
  45: { emagrecer: [6, 4, 17, 11, 4, 3], forca: [6, 4, 24, 4, 4, 3], postura: [6, 7, 18, 4, 7, 3] },
}
// No dia de cardio a queima longa ocupa o lugar da força.
const PARTES_CARDIO: Record<Duracao, number[]> = { 15: [3, 2, 0, 7, 2, 1], 30: [4, 3, 0, 15, 6, 2], 45: [6, 4, 0, 24, 8, 3] }

const ESFORCO = { leve: 'Devagar e sem forçar', moderada: 'Pare 2 reps antes da falha' }
const FOLEGO = { leve: 'Ritmo de conversa', moderada: 'Só frases curtas' }

/* ---------------- academia: aparelhos, barras e halteres ---------------- */

type GrupoAparelho =
  | 'pernas' | 'pernasSoltas' | 'gluteos' | 'peito' | 'peitoSolto' | 'costas' | 'costasSoltas'
  | 'ombros' | 'ombrosSoltos' | 'biceps' | 'triceps' | 'abdomen'

// Nenhum carrega a lombar. Nos grupos "soltos" ficam os de um músculo só.
const APARELHOS: Record<GrupoAparelho, string[]> = {
  pernas: ['leg-press', 'hack', 'agachamento-smith', 'afundo', 'bulgaro', 'agachamento-sumo'],
  pernasSoltas: ['extensora', 'mesa-flexora', 'cadeira-flexora', 'panturrilha-pe', 'panturrilha-sentado', 'adutora'],
  gluteos: ['elevacao-pelvica', 'quatro-apoios', 'coice-cabo', 'abdutora'],
  peito: ['supino-maquina', 'supino-halteres', 'supino-inclinado', 'supino-reto', 'flexao'],
  peitoSolto: ['voador', 'crossover', 'crucifixo-inclinado', 'crucifixo-reto', 'pullover'],
  costas: ['puxada-frente', 'remada-baixa', 'puxada-triangulo', 'remada-maquina', 'remada-serrote', 'barra-fixa'],
  costasSoltas: ['pulldown', 'face-pull', 'crucifixo-inverso'],
  ombros: ['desenvolvimento-maquina', 'desenvolvimento-halteres', 'arnold'],
  ombrosSoltos: ['elevacao-lateral', 'elevacao-frontal', 'crucifixo-inverso', 'remada-alta', 'encolhimento', 'face-pull'],
  biceps: ['rosca-direta', 'rosca-alternada', 'rosca-martelo', 'rosca-cabo', 'rosca-scott', 'rosca-concentrada', 'rosca-inclinada'],
  triceps: ['triceps-pulley', 'triceps-corda', 'triceps-testa', 'triceps-frances', 'triceps-coice', 'mergulho', 'flexao-fechada', 'supino-fechado'],
  abdomen: ['abdominal-maquina', 'abdominal', 'abdominal-infra', 'prancha', 'prancha-lateral'],
}

/** Pedem força ou equilíbrio de sobra: ficam fora para quem precisa poupar. */
const EXIGENTES = new Set(['barra-fixa', 'mergulho', 'bulgaro', 'afundo', 'agachamento-sumo', 'supino-fechado', 'triceps-testa'])

const FICHA_DO_DIA: Partial<Record<Foco, GrupoAparelho[]>> = {
  pernas: ['pernas', 'gluteos', 'pernas', 'pernasSoltas', 'pernasSoltas', 'abdomen', 'pernasSoltas', 'gluteos'],
  peito: ['peito', 'ombros', 'peito', 'triceps', 'peitoSolto', 'abdomen', 'triceps', 'peitoSolto'],
  costas: ['costas', 'biceps', 'costas', 'costasSoltas', 'biceps', 'abdomen', 'costas', 'ombrosSoltos'],
  ombros: ['ombros', 'biceps', 'triceps', 'ombrosSoltos', 'biceps', 'abdomen', 'triceps', 'ombrosSoltos'],
  gluteos: ['gluteos', 'pernas', 'gluteos', 'pernasSoltas', 'gluteos', 'abdomen', 'pernasSoltas', 'pernas'],
  corpo: ['pernas', 'peito', 'costas', 'ombrosSoltos', 'gluteos', 'abdomen', 'biceps', 'triceps'],
}

/** Na academia, antes da ficha: aquecimento e um preparo que protege a lombar. */
const ANTES_DA_FICHA: Record<Duracao, [number, number]> = { 15: [3, 2], 30: [4, 3], 45: [5, 4] }

/* ---------------- o que as avaliações pedem ---------------- */

export type Correcoes = { exercicios: IdExercicio[]; origem: string[] }

const LADOS: IdExercicio[] = ['inclinacao', 'gatoCamelo', 'pranchaLateral']

/** O que as avaliações mais novas pedem a mais em cada treino. */
export function correcoesDe({ raiox, testes, sensores }: Pick<Dados, 'raiox' | 'testes' | 'sensores'>): Correcoes {
  const origem: string[] = []
  const exercicios: IdExercicio[] = []
  const pedir = (de: string, ids: IdExercicio[]) => {
    if (!ids.length) return
    if (!origem.includes(de)) origem.push(de)
    exercicios.push(...ids)
  }
  const raio = raiox.at(-1)
  if (raio) pedir('raio-X', ajustes(achar(raio.medidas)).flatMap((a) => a.movimentos.flatMap((m) => DO_MOVIMENTO[m] ?? [])))

  const lados = testes.at(-1)
  if (lados && comparar(lados.esquerda, lados.direita).menor) pedir('simetria', LADOS)

  const inclinacao = sensores.findLast((s) => s.tipo === 'inclinacao')
  if (inclinacao?.tipo === 'inclinacao' && comparar(inclinacao.esquerda, inclinacao.direita).menor) pedir('teste D×E', LADOS)
  const equilibrio = sensores.findLast((s) => s.tipo === 'equilibrio')
  if (equilibrio?.tipo === 'equilibrio') {
    const { direita, esquerda } = equilibrio
    const diferenca = Math.abs(direita - esquerda)
    if (diferenca >= 0.3 && diferenca >= 0.2 * Math.max(direita, esquerda)) pedir('teste D×E', ['arvore', 'panturrilha'])
  }
  const caminhada = sensores.findLast((s) => s.tipo === 'caminhada')
  if (caminhada?.tipo === 'caminhada' && caminhada.assimetria >= 10) pedir('caminhada', ['ponte', 'perdigueiro'])

  return { exercicios: [...new Set(exercicios)].slice(0, 6), origem }
}

/* ---------------- os sete dias ---------------- */

export type DiaDaSerie = { foco: Foco; nome: string; minutos: number; leve: boolean } & (
  | { tipo: 'blocos'; plano: Bloco[] }
  | { tipo: 'ficha'; aquecimento: Bloco[]; ficha: Ficha }
)

/** Três correções por dia, começando em um ponto diferente a cada dia. */
const doDia = (lista: IdExercicio[], dia: number) => lista.slice(0, 3).map((_, i) => lista[(dia + i) % lista.length])

const duracaoDoPlano = (plano: Bloco[]) => Math.round(segundosDe(montarSessao(plano)) / 60)

/** Os treinos de segunda a domingo da série de um mês ("2027-01"). */
export function serieDoMes(mes: string, perfil: Perfil, pref: Preferencias, correcoes: IdExercicio[] = []): DiaDaSerie[] {
  const pedido: Pedido = { minutos: pref.minutos, intensidade: intensidadeIndicada(perfil), perfil }
  const suave = ehSuave(pedido)
  const { trabalho, descanso } = ritmoDe(pedido)
  const casa = baralhos<Grupo, IdExercicio>(CASA, mes)
  const poupa = poupar(perfil)
  const aparelhos = baralhos<GrupoAparelho, string>(
    Object.fromEntries(Object.entries(APARELHOS).map(([g, ids]) => [g, poupa ? ids.filter((id) => !EXIGENTES.has(id)) : ids])) as Record<GrupoAparelho, string[]>,
    mes,
  )

  return SEMANAS[pref.dias].map((foco, dia): DiaDaSerie => {
    const { nome, leve = false } = FOCOS[foco]
    const sortear = <T>(lista: readonly T[], parte: string) => embaralhar(lista, `${mes} ${dia} ${parte}`)

    if (leve) {
      const plano = sessaoLeve(foco, { ...pedido, minutos: 15 }, sortear)
      return { foco, nome, leve, tipo: 'blocos', plano, minutos: duracaoDoPlano(plano) }
    }

    const corretivos = adaptar(doDia(correcoes, dia), pedido)
    // O que já é correção do dia não aparece também no aquecimento.
    const inicio: IdExercicio[] = ['marcha', ...sortear(AQUECER, 'aquecer').filter((id) => !corretivos.includes(id))]
    const aquecer = (minutos: number) => bloco({ id: 'aquecimento', nome: 'Aquecimento', ritmo: 'Leve e sem pressa', exercicios: inicio, minutos, trabalho: 40, descanso: 10 })

    // Na academia os dias de força usam a ficha; o de cardio é igual em qualquer lugar.
    const ordem = pref.local === 'academia' ? FICHA_DO_DIA[foco] : undefined
    if (ordem) {
      const [mAquecer, mPreparo] = ANTES_DA_FICHA[pref.minutos]
      const protecao = [...new Set([...corretivos, ...sortear(NUCLEO, 'core')])]
      const aquecimento = [
        aquecer(mAquecer),
        bloco({ id: corretivos.length ? 'correcao' : 'core', nome: corretivos.length ? 'Postura e lombar' : 'Proteção lombar', ritmo: 'Devagar e firme', exercicios: protecao, minutos: mPreparo, trabalho: 30, descanso: 15 }),
      ]
      const itens = itensDaFicha(montarDia(ordem, aparelhos, new Set<string>()), pedido, pref.minutos - mAquecer - mPreparo)
      const ficha: Ficha = { id: `serie-${mes}-${dia}`, nome, resumo: `${itens.length} exercícios`, itens }
      return { foco, nome, leve, tipo: 'ficha', aquecimento, ficha, minutos: Math.round(mAquecer + mPreparo + minutosDaFicha(ficha)) }
    }

    let [mAquecer, mCorrecao, mForca, mQueima, mCore, mVolta] = foco === 'cardio' ? PARTES_CARDIO[pref.minutos] : PARTES[pref.minutos][pref.objetivo]
    // Sem avaliação, o tempo da correção vai para a parte principal do dia.
    if (!corretivos.length) {
      if (mForca) mForca += mCorrecao
      else mQueima += mCorrecao
      mCorrecao = 0
    }
    /** O que já entrou hoje não repete em outro bloco. */
    const usados = new Set<IdExercicio>(corretivos)
    const novos = (lista: IdExercicio[]) => {
      const livres = lista.filter((id) => !usados.has(id))
      return livres.length >= 2 ? livres : lista
    }
    const forca = mForca ? adaptar(montarDia(FORCA[foco] ?? [], casa, usados), pedido) : []
    const queima = novos(adaptar(sortear(CARDIO, 'queima'), pedido))
    const nucleo = novos(sortear(NUCLEO, 'core'))
    const plano = [
      aquecer(mAquecer),
      mCorrecao ? bloco({ id: 'correcao', nome: 'Correção da postura', ritmo: 'Pela sua avaliação', exercicios: corretivos, minutos: mCorrecao, trabalho: 30, descanso: 15 }) : null,
      // A força pede um pouco mais de descanso.
      forca.length ? bloco({ id: 'musculo', nome: 'Força', ritmo: ESFORCO[pedido.intensidade], exercicios: forca, minutos: mForca, trabalho, descanso: descanso + 10 }) : null,
      mQueima ? bloco({ id: 'queima', nome: 'Queima de gordura', ritmo: FOLEGO[pedido.intensidade], exercicios: queima, minutos: mQueima, trabalho: suave ? 30 : trabalho, descanso }) : null,
      mCore ? bloco({ id: 'core', nome: 'Proteção lombar', ritmo: 'Devagar e firme', exercicios: nucleo, minutos: mCore, trabalho: Math.min(trabalho, 30), descanso: 15 }) : null,
      bloco({ id: 'volta', nome: 'Volta à calma', ritmo: 'Relaxe e respire', exercicios: [...sortear(SOLTAR, 'soltar').slice(0, 3), 'respiracao'], minutos: mVolta, trabalho: 45, descanso: 10 }),
    ].filter((b): b is Bloco => b !== null)
    return { foco, nome, leve, tipo: 'blocos', plano, minutos: duracaoDoPlano(plano) }
  })
}

const SEGURAR_LEVE = { trabalho: 45, descanso: 10, de: 30, ate: 90, lado: 1, minimo: 2 }

/** Os dias de descanso: yoga, mobilidade ou alongamento, uns 15 minutos. */
function sessaoLeve(foco: Foco, pedido: Pedido, sortear: <T>(lista: readonly T[], parte: string) => T[]): Bloco[] {
  if (foco === 'yoga') {
    const chao: IdExercicio[] = ehSuave(pedido) ? ['ponteYoga', 'figura4', 'torcao', 'pernasParede'] : ['esfinge', 'ponteYoga', 'figura4', 'torcao', 'pernasParede']
    const emPe: IdExercicio[] = ehSuave(pedido) ? ['guerreiro2', 'arvore', 'guerreiro1'] : ['guerreiro2', 'triangulo', 'arvore', 'guerreiro1']
    return yoga(pedido, {
      chegada: ['respiracao', ...sortear<IdExercicio>(['gatoCamelo', 'crianca'], 'chegada')],
      emPe: ['montanha', ...sortear(emPe, 'emPe')],
      chao: sortear(chao, 'chao'),
    })
  }
  if (foco === 'mobilidade') {
    return [
      bloco({ id: 'aquecimento', nome: 'Mobilidade', ritmo: 'Solto e sem pressa', exercicios: ['marcha', ...sortear(AQUECER, 'mobilidade')], minutos: 9, trabalho: 45, descanso: 10 }),
      bloco({ id: 'volta', nome: 'Alongamento', ritmo: 'Relaxe e respire', exercicios: sortear(SOLTAR, 'alongar'), minutos: 6, ...SEGURAR_LEVE }),
    ]
  }
  return [
    bloco({ id: 'volta', nome: 'Alongamento', ritmo: 'Relaxe e respire', exercicios: sortear<IdExercicio>([...SOLTAR, 'flexor', 'gatoCamelo'], 'alongar'), minutos: 11, ...SEGURAR_LEVE }),
    bloco({ id: 'relaxar', nome: 'Respiração', ritmo: 'Só respire', exercicios: ['respiracao'], minutos: 4, trabalho: 240, descanso: 15, ate: 600 }),
  ]
}

/* ---------------- semana e datas ---------------- */

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** "2027-01-04", no fuso do aparelho. */
export const dataLocal = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`

/** Os sete dias da semana (de segunda a domingo) de `hoje`, ou de `semanas` antes ou depois. */
export function diasDaSemana(hoje: Date, semanas = 0): Date[] {
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 6) % 7) + semanas * 7)
  return Array.from({ length: 7 }, (_, i) => new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + i))
}

/** A série da semana é a do mês da segunda-feira: "2027-01". */
export const mesDaSerie = (dias: Date[]) => dataLocal(dias[0]).slice(0, 7)

export const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' })
