// Monta o treino completo conforme o tema, o tempo e o perfil (idade, peso e altura).
// A proteção da lombar é regra daqui, sem perguntar nada: nenhum salto, nenhum exercício que
// carregue a coluna e sempre um pouco de core (McGill: abdominal curto, prancha lateral e
// perdigueiro). Textos de tela precisam caber em uma linha.
import { EXERCICIOS_ACADEMIA } from './academia.ts'
import type { Modalidade, Nivel, Trecho, TreinoCardio } from './cardio.ts'
import type { Exercicio } from './exercicios.ts'
import type { Ficha, ItemFicha } from './fichas.ts'
import type { NomeMovimento } from './movimentos.ts'
import { poupar, type IntensidadeDoTreino, type Perfil } from './perfil.ts'
import type { IdTecnica } from './respiracao.ts'
import { exercicio, type Bloco, type IdBloco, type IdExercicio } from './treinos.ts'

export type Tipo = 'lombar' | 'calistenia' | 'yoga' | 'academia' | 'respiracao' | 'corrida' | 'bike'
export type Duracao = 15 | 30 | 45
export const DURACOES: Duracao[] = [15, 30, 45]
/** `foco` é o grupo muscular escolhido, na calistenia e na academia. */
export type Pedido = { minutos: Duracao; intensidade: IntensidadeDoTreino; perfil: Perfil; foco?: string }

/* ---------------- blocos cronometrados (coluna, calistenia e yoga) ---------------- */

const RITMO: Record<IntensidadeDoTreino, { trabalho: number; descanso: number }> = {
  leve: { trabalho: 30, descanso: 20 },
  moderada: { trabalho: 40, descanso: 20 },
}

/** Trabalho e descanso de cada exercício; quem precisa poupar descansa mais. */
export const ritmoDe = ({ intensidade, perfil }: Pedido) => ({
  trabalho: RITMO[intensidade].trabalho,
  descanso: RITMO[intensidade].descanso + (poupar(perfil) ? 10 : 0),
})

/** Versões que poupam joelhos, punhos e equilíbrio: entram na intensidade leve e para quem precisa. */
const MAIS_SUAVE: Partial<Record<IdExercicio, IdExercicio>> = {
  agachamento: 'sentarLevantar',
  agachamentoElastico: 'sentarLevantar',
  afundo: 'degrau',
  flexaoFechada: 'tricepsPorta',
  cachorro: 'crianca',
  joelhoAlto: 'marcha',
  polichinelo: 'passoElastico',
}

export const ehSuave = ({ intensidade, perfil }: Pedido) => intensidade === 'leve' || poupar(perfil)
export const adaptar = (lista: IdExercicio[], pedido: Pedido) => [...new Set(ehSuave(pedido) ? lista.map((id) => MAIS_SUAVE[id] ?? id) : lista)]

type Receita = {
  id: IdBloco
  nome: string
  ritmo: string
  exercicios: IdExercicio[]
  /** Quanto o bloco deve durar. */
  minutos: number
  trabalho: number
  descanso: number
  /** Menor e maior tempo de cada exercício. */
  de?: number
  ate?: number
  /** Quanto a mais ganha o exercício de um lado por vez. */
  lado?: number
  /** Até quantos exercícios podem sobrar quando o tempo é curto. */
  minimo?: number
}

const de5em5 = (segundos: number) => Math.round(segundos / 5) * 5

/** Escolhe quantos exercícios, quantas voltas e o tempo de cada um para o bloco durar o pedido. */
export function bloco({ minutos, trabalho, descanso, de = 20, ate = 75, lado = 1.5, minimo = 1, exercicios, ...resto }: Receita): Bloco {
  const orcamento = minutos * 60
  const unidade = (id: IdExercicio) => (exercicio(id).porLado ? lado : 1)
  for (let lista = exercicios; ; lista = lista.slice(0, -1)) {
    const unidades = lista.reduce((total, id) => total + unidade(id), 0)
    const volta = Math.max(de, trabalho) * unidades + descanso * lista.length
    const tempoCom = (voltas: number) => (orcamento / voltas - descanso * lista.length) / unidades
    let voltas = Math.max(1, Math.round(orcamento / volta))
    // Passando do máximo por exercício, é mais uma volta.
    if (tempoCom(voltas) > ate) voltas++
    // Cada exercício ficaria curto demais: primeiro uma volta a menos, para variar mais.
    const curto = Math.max(de, trabalho * 0.8)
    while (voltas > 1 && tempoCom(voltas) < curto && tempoCom(voltas - 1) <= ate) voltas--
    const justo = tempoCom(voltas)
    // Não cabe nem uma volta, ou continua curto: um exercício a menos.
    if (lista.length > minimo && (volta > orcamento * 1.2 || justo < curto)) continue
    const tempo = Math.max(de, Math.min(ate, de5em5(justo)))
    return { ...resto, exercicios: lista, trabalho: tempo, trabalhoPorLado: lado > 1 ? de5em5(tempo * lado) : undefined, descanso, voltas }
  }
}

const AQUECIMENTO: IdExercicio[] = ['marcha', 'circulos', 'gatoCamelo', 'inclinacao', 'tornozelo', 'flexor']
const VOLTA: IdExercicio[] = ['crianca', 'posterior', 'figura4', 'respiracao']
const CORE: IdExercicio[] = ['curlUp', 'perdigueiro', 'pranchaLateral', 'deadBug', 'pranchaJoelhos']

const aquecimento = (minutos: number) =>
  bloco({ id: 'aquecimento', nome: 'Aquecimento', ritmo: 'Leve e sem pressa', exercicios: AQUECIMENTO, minutos, trabalho: 40, descanso: 10 })

const voltaACalma = (minutos: number) =>
  bloco({ id: 'volta', nome: 'Volta à calma', ritmo: 'Relaxe e respire', exercicios: VOLTA, minutos, trabalho: 45, descanso: 10 })

const COLUNA: Record<IntensidadeDoTreino, IdExercicio[]> = {
  leve: ['gatoCamelo', 'ponte', 'perdigueiro', 'deadBug', 'curlUp', 'pranchaJoelhos', 'flexor'],
  moderada: ['perdigueiro', 'ponteElastico', 'curlUp', 'pranchaLateral', 'deadBug', 'agachamento', 'bomDia'],
}

function lombar(p: Pedido): Bloco[] {
  const [aq, coluna, andar, fim] = { 15: [3, 10, 0, 2], 30: [5, 20, 0, 5], 45: [6, 26, 7, 6] }[p.minutos]
  const principal = bloco({ id: 'coluna', nome: 'Coluna e core', ritmo: 'Devagar, sem prender o ar', exercicios: adaptar(COLUNA[p.intensidade], p), minutos: coluna, ...ritmoDe(p) })
  const caminhada = andar
    ? [bloco({ id: 'caminhada', nome: 'Caminhada', ritmo: 'Ritmo de conversa', exercicios: ['caminhada'], minutos: andar, trabalho: andar * 60, descanso: 15, ate: 900 })]
    : []
  return [aquecimento(aq), principal, ...caminhada, voltaACalma(fim)]
}

export const FOCOS_CALISTENIA = [
  { id: 'corpo', nome: 'Completo' },
  { id: 'peito', nome: 'Peito' },
  { id: 'costas', nome: 'Costas' },
  { id: 'bracos', nome: 'Braços' },
  { id: 'pernas', nome: 'Pernas' },
]

export const CALISTENIA: Record<string, IdExercicio[]> = {
  corpo: ['agachamento', 'flexao', 'remadaElastico', 'ponte', 'afundo', 'abertura', 'bomDia'],
  peito: ['flexao', 'tricepsPorta', 'empurrar', 'tricepsFrances', 'crucifixo', 'flexaoFechada'],
  costas: ['puxada', 'rosca', 'remadaElastico', 'roscaMartelo', 'abertura', 'perdigueiro'],
  bracos: ['desenvolvimento', 'rosca', 'tricepsPorta', 'elevacaoLateral', 'roscaMartelo', 'tricepsFrances'],
  pernas: ['agachamentoElastico', 'ponteElastico', 'afundo', 'bomDia', 'passoElastico', 'panturrilha'],
}

const ESFORCO: Record<IntensidadeDoTreino, string> = { leve: 'Devagar e sem forçar', moderada: 'Pare 2 reps antes da falha' }
const FOLEGO: Record<IntensidadeDoTreino, string> = { leve: 'Ritmo de conversa', moderada: 'Só frases curtas' }

function calistenia(p: Pedido): Bloco[] {
  const [aq, forca, queima, core, fim] = { 15: [3, 7, 2, 2, 1], 30: [5, 13, 5, 4, 3], 45: [6, 22, 8, 5, 4] }[p.minutos]
  const { trabalho, descanso } = ritmoDe(p)
  const cardio: IdExercicio[] = ehSuave(p) ? ['marcha', 'soco', 'passoElastico', 'degrau'] : ['joelhoAlto', 'polichinelo', 'soco', 'passoElastico', 'degrau']
  return [
    aquecimento(aq),
    // A força pede um pouco mais de descanso.
    bloco({ id: 'musculo', nome: 'Força', ritmo: ESFORCO[p.intensidade], exercicios: adaptar(CALISTENIA[p.foco ?? 'corpo'] ?? CALISTENIA.corpo, p), minutos: forca, trabalho, descanso: descanso + 10 }),
    bloco({ id: 'queima', nome: 'Queima de gordura', ritmo: FOLEGO[p.intensidade], exercicios: cardio, minutos: queima, trabalho, descanso }),
    bloco({ id: 'core', nome: 'Proteção lombar', ritmo: 'Devagar e firme', exercicios: CORE, minutos: core, trabalho, descanso, minimo: 2 }),
    voltaACalma(fim),
  ]
}

const SEGURAR: Record<IntensidadeDoTreino, number> = { leve: 45, moderada: 60 }

/** As posturas de cada parte; a série do mês escolhe outras. */
export type Posturas = { chegada: IdExercicio[]; emPe: IdExercicio[]; chao: IdExercicio[] }

/** Posturas suaves: sem flexão com pernas esticadas e sem extensão forçada. */
export function yoga(p: Pedido, posturas?: Posturas): Bloco[] {
  const [chegada, emPe, chao, relaxar] = { 15: [3, 6, 4, 2], 30: [5, 13, 9, 3], 45: [6, 20, 14, 5] }[p.minutos]
  const leve = p.intensidade === 'leve'
  // Na postura de um lado por vez o tempo é o mesmo, metade para cada lado: nunca menos de 30 s.
  const segurar = { trabalho: SEGURAR[p.intensidade], descanso: poupar(p.perfil) ? 20 : 15, de: 60, ate: 90, lado: 1, minimo: 2 }
  return [
    bloco({ id: 'chegada', nome: 'Chegada', ritmo: 'Respire devagar', exercicios: posturas?.chegada ?? ['respiracao', 'gatoCamelo', 'crianca'], minutos: chegada, ...segurar }),
    // Primeiro as posturas vistas de frente, depois as de lado, para virar uma vez só.
    bloco({
      id: 'emPe',
      nome: 'Posturas em pé',
      ritmo: 'Firme, sem prender o ar',
      exercicios: adaptar(posturas?.emPe ?? (leve ? ['montanha', 'guerreiro2', 'arvore', 'guerreiro1'] : ['montanha', 'guerreiro2', 'triangulo', 'arvore', 'guerreiro1', 'cachorro']), p),
      minutos: emPe,
      ...segurar,
    }),
    bloco({
      id: 'chao',
      nome: 'Posturas no chão',
      ritmo: 'Solte o peso no chão',
      exercicios: posturas?.chao ?? (leve ? ['ponteYoga', 'figura4', 'torcao', 'pernasParede'] : ['esfinge', 'ponteYoga', 'figura4', 'torcao', 'pernasParede']),
      minutos: chao,
      ...segurar,
    }),
    bloco({ id: 'relaxar', nome: 'Relaxamento', ritmo: 'Só respire', exercicios: ['savasana'], minutos: relaxar, trabalho: relaxar * 60, descanso: 15, ate: 600 }),
  ]
}

export const PLANOS = { lombar, calistenia, yoga }

/** Os exercícios de cada lista da análise; juntas, cobrem todos. */
export const GRUPOS_ANALISE: Record<'calistenia' | 'yoga' | 'coluna' | 'cardio', IdExercicio[]> = {
  calistenia: [
    ...new Set<IdExercicio>([
      ...Object.values(CALISTENIA).flat(),
      'sentarLevantar',
      'flexaoParede',
      'remadaSentado',
      'puxadaReta',
      'rotacaoExterna',
      'roscaAlternada',
      'roscaAlta',
      'elevacaoFrontal',
      'tricepsCoice',
      'coice',
      'abducao',
    ]),
  ],
  yoga: ['montanha', 'guerreiro1', 'guerreiro2', 'triangulo', 'arvore', 'cachorro', 'crianca', 'esfinge', 'ponteYoga', 'figura4', 'torcao', 'pernasParede', 'savasana'],
  coluna: ['gatoCamelo', 'perdigueiro', 'curlUp', 'deadBug', 'pranchaLateral', 'pranchaJoelhos', 'flexor', 'posterior', 'respiracao', 'ponteMarcha', 'toqueCalcanhar', 'antiGiro', 'pranchaMesa', 'joelhosPeito', 'alongarCoxa', 'alongarPeito'],
  cardio: ['marcha', 'joelhoAlto', 'polichinelo', 'soco', 'degrau', 'caminhada', 'circulos', 'inclinacao', 'tornozelo', 'calcanharGluteo', 'chuteFrente', 'chuteLado', 'socoAlto', 'pendulo'],
}

/** Um exercício só, para a análise: um minuto com a câmera. */
export const planoDeUm = (id: IdExercicio): Bloco[] => [
  { id: 'analise', nome: 'Análise', ritmo: 'Capriche na técnica', exercicios: [id], trabalho: 60, trabalhoPorLado: 80, descanso: 20, voltas: 1 },
]

/** O vídeo da biblioteca e o exercício que a câmera acompanha. */
export const DO_MOVIMENTO: Partial<Record<NomeMovimento, IdExercicio>> = {
  'gato-camelo': 'gatoCamelo',
  ponte: 'ponte',
  perdigueiro: 'perdigueiro',
  'prancha-lateral': 'pranchaLateral',
  inclinacao: 'inclinacao',
  caminhada: 'caminhada',
  'ponte-elastico': 'ponteElastico',
  'remada-elastico': 'remadaElastico',
  'agachamento-elastico': 'agachamentoElastico',
  abertura: 'abertura',
  'dead-bug': 'deadBug',
  'bom-dia': 'bomDia',
  flexor: 'flexor',
}

/** Um exercício da biblioteca, com as séries e o tempo dele. */
export function planoDoAvulso(e: Exercicio): Bloco[] {
  const serie = e.repeticoes * e.segundosPorRepeticao
  const trabalho = e.porLado ? serie * 2 : serie
  return [{ id: 'analise', nome: e.nome, ritmo: 'Devagar, com controle', exercicios: [DO_MOVIMENTO[e.movimento]!], trabalho, trabalhoPorLado: trabalho, descanso: 20, voltas: e.series }]
}

/* ---------------- academia ---------------- */

export const FOCOS_ACADEMIA = [
  { id: 'corpo', nome: 'Completo' },
  { id: 'peito', nome: 'Peito' },
  { id: 'costas', nome: 'Costas' },
  { id: 'ombros', nome: 'Ombros' },
  { id: 'pernas', nome: 'Pernas' },
]

// Nenhum destes carrega a lombar (os marcados com `lombar` ficam fora). Os compostos vêm primeiro.
const ACADEMIA: Record<string, string[]> = {
  corpo: ['leg-press', 'supino-maquina', 'puxada-frente', 'mesa-flexora', 'desenvolvimento-maquina', 'remada-baixa', 'elevacao-pelvica', 'abdominal-maquina'],
  peito: ['supino-halteres', 'supino-maquina', 'voador', 'crucifixo-inclinado', 'triceps-pulley', 'triceps-frances', 'flexao', 'triceps-corda'],
  costas: ['puxada-frente', 'remada-baixa', 'remada-serrote', 'pulldown', 'rosca-direta', 'rosca-martelo', 'face-pull', 'rosca-alternada'],
  ombros: ['desenvolvimento-halteres', 'elevacao-lateral', 'crucifixo-inverso', 'abdominal', 'encolhimento', 'prancha', 'elevacao-frontal', 'abdominal-infra'],
  pernas: ['leg-press', 'hack', 'mesa-flexora', 'extensora', 'elevacao-pelvica', 'panturrilha-pe', 'abdutora', 'adutora'],
}

/** Para quem precisa poupar: máquina no lugar de peso solto ou do próprio corpo. */
const NA_MAQUINA: Record<string, string> = {
  'supino-halteres': 'supino-maquina',
  'remada-serrote': 'remada-maquina',
  'desenvolvimento-halteres': 'desenvolvimento-maquina',
  flexao: 'crossover',
  abdominal: 'abdominal-maquina',
}

const CARGA: Record<IntensidadeDoTreino, { series: number; reps: string; descanso: number }> = {
  leve: { series: 2, reps: '12 a 15', descanso: 60 },
  moderada: { series: 3, reps: '8 a 12', descanso: 75 },
}

const AQUECER = { 15: 3, 30: 4, 45: 5 }
/** Tempo de fazer uma série, sem o descanso. */
const SERIE = 45

export const minutosDaFicha = (ficha: Ficha) => ficha.itens.reduce((total, i) => total + i.series * (SERIE + i.descanso), 0) / 60

/** Séries e repetições dos exercícios, na ordem dada, até encher o tempo (em minutos). */
export function itensDaFicha(ids: string[], p: Pedido, minutos: number): ItemFicha[] {
  const poupa = poupar(p.perfil)
  const nomes = [...new Set(ids.map((id) => (poupa ? (NA_MAQUINA[id] ?? id) : id)))]
  const carga = CARGA[p.intensidade]
  const idoso = p.perfil.idade >= 60
  const reps = idoso ? '10 a 15' : carga.reps
  const maximo = idoso ? 3 : 4

  // No treino curto, menos séries e mais exercícios.
  const series = p.minutos === 15 ? 2 : Math.min(carga.series, maximo)
  const item = (id: string): ItemFicha => {
    const padrao = EXERCICIOS_ACADEMIA.find((e) => e.id === id)!.padrao
    if (padrao === 'prancha') return { exercicio: id, series, reps: p.intensidade === 'leve' ? '20 s' : '30 s', descanso: 45 }
    if (padrao.startsWith('abdominal')) return { exercicio: id, series, reps: '15 a 20', descanso: 45 }
    return { exercicio: id, series, reps: padrao === 'panturrilha' ? '12 a 15' : reps, descanso: carga.descanso }
  }

  const disponivel = minutos * 60
  const itens: ItemFicha[] = []
  let usado = 0
  /** Se `segundos` a mais deixam o total mais perto do tempo disponível. */
  const aproxima = (segundos: number) => Math.abs(disponivel - usado - segundos) < Math.abs(disponivel - usado)
  for (const id of nomes) {
    const novo = item(id)
    const porSerie = SERIE + novo.descanso
    // O último pode entrar com menos séries.
    novo.series = Math.max(2, Math.min(novo.series, Math.round((disponivel - usado) / porSerie)))
    if (itens.length >= 2 && !aproxima(novo.series * porSerie)) break
    itens.push(novo)
    usado += novo.series * porSerie
  }
  // O tempo que sobrar vira séries a mais, a começar pelos primeiros exercícios.
  for (let mudou = true; mudou; ) {
    mudou = false
    for (const i of itens) {
      if (i.series >= maximo || !aproxima(SERIE + i.descanso)) continue
      i.series++
      usado += SERIE + i.descanso
      mudou = true
    }
  }
  return itens
}

export function fichaDe(p: Pedido): { aquecimento: Bloco[]; ficha: Ficha; minutos: number } {
  const foco = FOCOS_ACADEMIA.find((f) => f.id === p.foco) ?? FOCOS_ACADEMIA[0]
  const aquecer = AQUECER[p.minutos]
  const itens = itensDaFicha(ACADEMIA[foco.id], p, p.minutos - aquecer)
  const ficha: Ficha = { id: `montada-${foco.id}`, nome: `${foco.nome} · ${p.minutos} min`, resumo: `${itens.length} exercícios`, itens }
  return { aquecimento: [aquecimento(aquecer)], ficha, minutos: Math.round(aquecer + minutosDaFicha(ficha)) }
}

/* ---------------- corrida e bicicleta ---------------- */

const trecho = (nivel: Nivel, nome: string, minutos: number, curto?: string): Trecho => ({ nivel, nome, segundos: Math.round(minutos * 60), curto })

export function cardioDe(modalidade: Modalidade, p: Pedido): TreinoCardio {
  const corrida = modalidade === 'corrida'
  const poupa = poupar(p.perfil)
  const [aquecer, soltar] = { 15: [4, 3], 30: [5, 5], 45: [6, 5] }[p.minutos]
  const principal = (p.minutos - aquecer - soltar) * 60
  let sobra = 0
  /** Alterna os dois trechos enquanto couber; o que sobrar vai para o fim. */
  const alternar = (a: Trecho, b: Trecho) => {
    const par = a.segundos + b.segundos
    const vezes = Math.floor(principal / par)
    sobra = principal - vezes * par
    return Array.from({ length: vezes }, () => [a, b]).flat()
  }
  const direto = (nivel: Nivel, nome: string) => [{ nivel, nome, segundos: principal }]

  const { nome, meio } = ((): { nome: string; meio: Trecho[] } => {
    const { intensidade } = p
    if (corrida && poupa) {
      if (intensidade === 'leve') return { nome: 'Caminhada', meio: alternar(trecho('moderado', 'Caminhe firme', 2, 'firme'), trecho('leve', 'Caminhe solto', 1, 'solto')) }
      return { nome: 'Caminhada e corrida', meio: alternar(trecho('moderado', 'Corra leve', 1, 'corrida'), trecho('leve', 'Caminhe', 2, 'caminhada')) }
    }
    if (corrida) {
      if (intensidade === 'leve') return { nome: 'Trote', meio: direto('leve', 'Trote bem leve') }
      return { nome: 'Corrida contínua', meio: direto('moderado', 'Corra no seu ritmo') }
    }
    if (intensidade === 'leve') return { nome: 'Giro', meio: direto('leve', 'Pedale leve e solto') }
    return poupa
      ? { nome: 'Ritmo em blocos', meio: alternar(trecho('moderado', 'Pedale firme', 3, 'firme'), trecho('leve', 'Pedale leve', 2, 'leve')) }
      : { nome: 'Ritmo constante', meio: direto('moderado', 'Pedale no seu ritmo') }
  })()

  const fim = corrida ? 'Caminhe para soltar' : 'Pedale solto'
  return {
    id: `${modalidade}-${p.minutos}-${p.intensidade}`,
    modalidade,
    nome: `${nome} ${p.minutos} min`,
    resumo: `${p.minutos} min`,
    trechos: [
      trecho('leve', corrida ? 'Caminhe para aquecer' : 'Pedale para aquecer', aquecer),
      ...meio,
      { nivel: 'leve', nome: fim, segundos: soltar * 60 + sobra },
    ],
  }
}

/* ---------------- respiração ---------------- */

export type PassoRespiracao = { tecnica: IdTecnica; minutos: number }

export function respiracaoDe(p: Pedido): PassoRespiracao[] {
  // Segurar o ar fica fora para quem tem 60 anos ou mais e na leve.
  const lista: IdTecnica[] =
    p.intensidade === 'leve' || p.perfil.idade >= 60 ? ['barriga', 'lenta', 'suspiro'] : ['barriga', 'lenta', 'suspiro', 'quadrada']
  const cada = Math.floor(p.minutos / lista.length)
  return lista.map((tecnica, i) => ({ tecnica, minutos: cada + (i === 1 ? p.minutos - cada * lista.length : 0) }))
}

/* ---------------- gasto ---------------- */

// Compêndio de atividades físicas: quantas vezes o repouso cada tema gasta.
const MET: Record<Tipo, Record<IntensidadeDoTreino, number>> = {
  lombar: { leve: 2.5, moderada: 3.5 },
  calistenia: { leve: 3.5, moderada: 5 },
  yoga: { leve: 2.3, moderada: 2.8 },
  academia: { leve: 3.5, moderada: 5 },
  respiracao: { leve: 1.3, moderada: 1.3 },
  corrida: { leve: 6, moderada: 8.3 },
  bike: { leve: 4, moderada: 6.8 },
}
/** Na corrida que vira caminhada o gasto é o de andar. */
const ANDANDO: Record<IntensidadeDoTreino, number> = { leve: 3.8, moderada: 5 }

export const metDe = (tipo: Tipo, { intensidade, perfil }: Pedido) =>
  tipo === 'corrida' && poupar(perfil) ? ANDANDO[intensidade] : MET[tipo][intensidade]
