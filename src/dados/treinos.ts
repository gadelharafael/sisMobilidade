// Treino do dia: força (peso do corpo e elásticos), mobilidade e queima de gordura, sem saltos, por causa da lombar.
// Base: ACSM 2026 (força nos grupos grandes 2+ vezes por semana, 2 a 3 séries, sem chegar à falha,
// peso do corpo vale) e OMS 2020 (150 a 300 min moderados por semana). Para gordura, intervalado e
// contínuo dão resultados parecidos; o intervalado rende em menos tempo.
// Textos de tela precisam caber em uma linha: nomes até 22 letras, dicas até 30.
import type { NomeMovimento } from './movimentos.ts'

export type ExercicioTreino = {
  nome: string
  movimento: NomeMovimento
  dicas: [string, string, string]
  /** Na metade do tempo, troca de lado. */
  porLado?: boolean
  /** O que dizer quando saem muitas repetições (treino de músculo). */
  progredir?: string
}

export const EXERCICIOS_TREINO = {
  marcha: {
    nome: 'Marcha no lugar',
    movimento: 'marcha',
    dicas: ['Joelhos em altura confortável', 'Braços soltos, sem pressa', 'Aqueça até respirar mais'],
  },
  circulos: {
    nome: 'Círculos de braços',
    movimento: 'circulos',
    dicas: ['Ombros longe das orelhas', 'Círculos grandes e lentos', 'Metade para cada sentido'],
  },
  gatoCamelo: {
    nome: 'Gato-camelo',
    movimento: 'gato-camelo',
    dicas: ['Mãos embaixo dos ombros', 'Mexa a coluna devagar', 'Sem forçar o fim'],
  },
  flexor: {
    nome: 'Flexor do quadril',
    movimento: 'flexor',
    dicas: ['Um joelho no chão', 'Encaixe o quadril à frente', 'Sem arquear a lombar'],
    porLado: true,
  },
  tornozelo: {
    nome: 'Tornozelo na parede',
    movimento: 'tornozelo',
    dicas: ['Pé a um palmo da parede', 'Leve o joelho até a parede', 'Calcanhar sempre no chão'],
    porLado: true,
  },
  inclinacao: {
    nome: 'Inclinação lateral',
    movimento: 'inclinacao',
    dicas: ['Deslize a mão na coxa', 'Alterne os lados devagar', 'Não gire o tronco'],
  },
  agachamentoElastico: {
    nome: 'Agachamento elástico',
    movimento: 'agachamento-elastico',
    dicas: ['Pise no elástico', 'Segure na altura dos ombros', 'Só até onde não doer'],
  },
  ponteElastico: {
    nome: 'Ponte com elástico',
    movimento: 'ponte-elastico',
    dicas: ['Elástico acima dos joelhos', 'Joelhos empurrando para fora', 'Aperte o glúteo e suba'],
  },
  afundo: {
    nome: 'Afundo apoiado',
    movimento: 'afundo',
    dicas: ['Segure numa cadeira firme', 'Passo para trás e desça', 'Joelho da frente estável'],
    porLado: true,
    progredir: 'Sobrou força? Desça mais devagar.',
  },
  bomDia: {
    nome: 'Bom-dia com elástico',
    movimento: 'bom-dia',
    dicas: ['Pise no meio do elástico', 'Quadril para trás', 'Coluna reta o tempo todo'],
  },
  flexao: {
    nome: 'Flexão inclinada',
    movimento: 'flexao',
    dicas: ['Mãos numa mesa bem firme', 'Corpo reto até o calcanhar', 'Desça o peito e empurre'],
    progredir: 'Sobrou força? Use um apoio mais baixo.',
  },
  remadaElastico: {
    nome: 'Remada com elástico',
    movimento: 'remada-elastico',
    dicas: ['Elástico nos pés ou na porta', 'Costas retas, peito aberto', 'Puxe o cotovelo ao quadril'],
  },
  abertura: {
    nome: 'Abertura com elástico',
    movimento: 'abertura',
    dicas: ['Segure na largura dos ombros', 'Braços quase esticados', 'Aperte as escápulas'],
  },
  puxada: {
    nome: 'Puxada com elástico',
    movimento: 'puxada',
    dicas: ['Prenda no alto da porta', 'Puxe os cotovelos para baixo', 'Não arqueie a lombar'],
  },
  empurrar: {
    nome: 'Supino em pé',
    movimento: 'empurrar',
    dicas: ['Elástico atrás das costas', 'Empurre até esticar', 'Barriga firme'],
  },
  rosca: {
    nome: 'Rosca com elástico',
    movimento: 'rosca',
    dicas: ['Pise no meio do elástico', 'Cotovelos junto ao corpo', 'Desça devagar'],
  },
  pranchaLateral: {
    nome: 'Prancha lateral',
    movimento: 'prancha-lateral',
    dicas: ['Cotovelo embaixo do ombro', 'Suba o quadril alinhado', 'Respire sem prender o ar'],
    porLado: true,
  },
  pranchaJoelhos: {
    nome: 'Prancha de joelhos',
    movimento: 'prancha-joelhos',
    dicas: ['Cotovelos sob os ombros', 'Aperte barriga e glúteo', 'Respire sem prender o ar'],
  },
  perdigueiro: {
    nome: 'Perdigueiro',
    movimento: 'perdigueiro',
    dicas: ['Estique braço e perna', 'Quadril sem girar', 'Segure 3 segundos'],
    porLado: true,
  },
  deadBug: {
    nome: 'Dead bug',
    movimento: 'dead-bug',
    dicas: ['Lombar encostada no chão', 'Braço e perna opostos', 'Solte o ar ao estender'],
  },
  curlUp: {
    nome: 'Abdominal McGill',
    movimento: 'curl-up',
    dicas: ['Mãos embaixo da lombar', 'Um joelho dobrado', 'Suba só cabeça e ombros'],
  },
  joelhoAlto: {
    nome: 'Joelho alto',
    movimento: 'joelho-alto',
    dicas: ['Sem pular, passo firme', 'Joelho na altura do quadril', 'Braços acompanham o ritmo'],
  },
  polichinelo: {
    nome: 'Polichinelo sem salto',
    movimento: 'polichinelo',
    dicas: ['Um pé para o lado por vez', 'Braços sobem juntos', 'Ritmo constante'],
  },
  soco: {
    nome: 'Socos no ar',
    movimento: 'soco',
    dicas: ['Pés firmes, joelhos soltos', 'Alterne os braços rápido', 'Barriga firme'],
  },
  passoElastico: {
    nome: 'Passo com elástico',
    movimento: 'passo-elastico',
    dicas: ['Elástico acima dos joelhos', 'Passos curtos para os lados', 'Joelhos sempre abertos'],
  },
  degrau: {
    nome: 'Sobe e desce degrau',
    movimento: 'degrau',
    dicas: ['Degrau firme e baixo', 'Pé inteiro no degrau', 'Troque a perna que sobe'],
  },
  caminhada: {
    nome: 'Caminhada',
    movimento: 'caminhada',
    dicas: ['Ritmo de conversa', 'Postura alta e leve', 'Dentro ou fora de casa'],
  },
  crianca: {
    nome: 'Postura da criança',
    movimento: 'crianca',
    dicas: ['Quadril nos calcanhares', 'Braços à frente, relaxe', 'Respire fundo e devagar'],
  },
  posterior: {
    nome: 'Posterior da coxa',
    movimento: 'posterior',
    dicas: ['Deite e levante uma perna', 'Segure atrás da coxa', 'Estique sem forçar'],
    porLado: true,
  },
  figura4: {
    nome: 'Glúteo em 4',
    movimento: 'figura4',
    dicas: ['Tornozelo no outro joelho', 'Puxe a coxa para o peito', 'Sinta o glúteo alongar'],
    porLado: true,
  },
  respiracao: {
    nome: 'Respiração',
    movimento: 'respiracao',
    dicas: ['Mãos na barriga', 'Puxe o ar pelo nariz', 'Solte devagar pela boca'],
  },

  /* ---------------- força e crescimento ---------------- */

  crucifixo: {
    nome: 'Crucifixo com elástico',
    movimento: 'crucifixo',
    dicas: ['Elástico atrás das costas', 'Cotovelos um pouco dobrados', 'Junte as mãos e aperte'],
  },
  desenvolvimento: {
    nome: 'Desenvolvimento',
    movimento: 'desenvolvimento',
    dicas: ['Pise no meio do elástico', 'Empurre até o alto', 'Barriga firme, sem arquear'],
  },
  elevacaoLateral: {
    nome: 'Elevação lateral',
    movimento: 'elevacao-lateral',
    dicas: ['Pise no elástico', 'Suba até a linha dos ombros', 'Desça em três segundos'],
  },
  tricepsPorta: {
    nome: 'Tríceps na porta',
    movimento: 'triceps-porta',
    dicas: ['Prenda o elástico no alto', 'Cotovelos parados ao lado', 'Estique e volte devagar'],
  },
  tricepsFrances: {
    nome: 'Tríceps francês',
    movimento: 'triceps-frances',
    dicas: ['Mãos atrás da cabeça', 'Cotovelos apontando ao alto', 'Não arqueie a lombar'],
  },
  flexaoFechada: {
    nome: 'Flexão mãos juntas',
    movimento: 'flexao',
    dicas: ['Mãos juntas numa mesa firme', 'Cotovelos rente ao corpo', 'Empurre até esticar'],
    progredir: 'Sobrou força? Use um apoio mais baixo.',
  },
  roscaMartelo: {
    nome: 'Rosca martelo',
    movimento: 'rosca',
    dicas: ['Polegar voltado para cima', 'Cotovelos junto ao corpo', 'Desça em três segundos'],
  },
  panturrilha: {
    nome: 'Panturrilha em pé',
    movimento: 'panturrilha',
    dicas: ['Apoie-se numa cadeira', 'Suba na ponta dos pés', 'Desça até o calcanhar'],
  },

  /* ---------------- posturas de yoga ---------------- */

  montanha: {
    nome: 'Montanha',
    movimento: 'montanha',
    dicas: ['Pés firmes no chão', 'Puxe o ar e suba os braços', 'Solte o ar e desça'],
  },
  guerreiro2: {
    nome: 'Guerreiro 2',
    movimento: 'guerreiro2',
    dicas: ['Pés bem afastados', 'Joelho na direção do pé', 'Olhe por cima da mão'],
    porLado: true,
  },
  triangulo: {
    nome: 'Triângulo',
    movimento: 'triangulo',
    dicas: ['Pernas firmes, sem travar', 'Mão na canela, não no joelho', 'Abra o peito para o lado'],
    porLado: true,
  },
  arvore: {
    nome: 'Árvore',
    movimento: 'arvore',
    dicas: ['Fique perto de uma parede', 'Pé na panturrilha ou na coxa', 'Nunca apoie o pé no joelho'],
    porLado: true,
  },
  guerreiro1: {
    nome: 'Guerreiro 1',
    movimento: 'guerreiro1',
    dicas: ['Passo largo para a frente', 'Joelho sobre o tornozelo', 'Quadril virado para a frente'],
    porLado: true,
  },
  cachorro: {
    nome: 'Cachorro para baixo',
    movimento: 'cachorro',
    dicas: ['Mãos abertas no chão', 'Joelhos dobrados valem', 'Quadril para cima e atrás'],
  },
  esfinge: {
    nome: 'Esfinge',
    movimento: 'esfinge',
    dicas: ['Cotovelos sob os ombros', 'Glúteo solto', 'Sem forçar a lombar'],
  },
  ponteYoga: {
    nome: 'Ponte',
    movimento: 'ponte',
    dicas: ['Pés na largura do quadril', 'Suba o quadril devagar', 'Fique no alto e respire'],
  },
  torcao: {
    nome: 'Torção deitada',
    movimento: 'torcao',
    dicas: ['Braços abertos no chão', 'Joelhos juntos para o lado', 'Só até onde for confortável'],
    porLado: true,
  },
  pernasParede: {
    nome: 'Pernas na parede',
    movimento: 'pernas-parede',
    dicas: ['Quadril perto da parede', 'Pernas apoiadas e soltas', 'Respire devagar'],
  },
  savasana: {
    nome: 'Relaxamento final',
    movimento: 'savasana',
    dicas: ['Deite e solte o corpo', 'Feche os olhos', 'Deixe a respiração leve'],
  },
} satisfies Record<string, ExercicioTreino>

export type IdExercicio = keyof typeof EXERCICIOS_TREINO

export const exercicio = (id: IdExercicio): ExercicioTreino => EXERCICIOS_TREINO[id]

export type IdBloco = 'aquecimento' | 'forca' | 'queima' | 'core' | 'caminhada' | 'volta' | 'chegada' | 'emPe' | 'chao' | 'relaxar' | 'musculo'

export type Bloco = {
  id: IdBloco
  nome: string
  /** Como deve ser o esforço neste bloco. */
  ritmo: string
  exercicios: IdExercicio[]
  trabalho: number
  /** Tempo maior para os exercícios de um lado por vez. */
  trabalhoPorLado?: number
  descanso: number
  voltas: number
}

export type Dia = 'A' | 'B' | 'C' | 'R'

export const NOME_DIA: Record<Dia, string> = {
  A: 'Treino A: pernas',
  B: 'Treino B: tronco',
  C: 'Treino C: corpo todo',
  R: 'Recuperação ativa',
}

/** Segunda A, terça B, quarta C, e repete; domingo é recuperação. */
export const diaDe = (data: Date): Dia => (['R', 'A', 'B', 'C', 'A', 'B', 'C'] as const)[data.getDay()]

const FORCA: Record<Exclude<Dia, 'R'>, IdExercicio[]> = {
  A: ['agachamentoElastico', 'ponteElastico', 'afundo', 'bomDia', 'pranchaLateral', 'perdigueiro'],
  B: ['flexao', 'remadaElastico', 'abertura', 'puxada', 'pranchaJoelhos', 'deadBug'],
  C: ['agachamentoElastico', 'empurrar', 'remadaElastico', 'bomDia', 'rosca', 'pranchaLateral'],
}
const CORE: Record<Exclude<Dia, 'R'>, IdExercicio[]> = {
  A: ['curlUp', 'deadBug', 'pranchaJoelhos'],
  B: ['curlUp', 'perdigueiro', 'pranchaLateral'],
  C: ['curlUp', 'deadBug', 'pranchaJoelhos'],
}

const AQUECIMENTO: Bloco = {
  id: 'aquecimento',
  nome: 'Aquecimento',
  ritmo: 'Leve e sem pressa',
  exercicios: ['marcha', 'circulos', 'gatoCamelo', 'flexor', 'tornozelo', 'inclinacao'],
  trabalho: 40,
  descanso: 10,
  voltas: 1,
}

const VOLTA_CALMA: Bloco = {
  id: 'volta',
  nome: 'Volta à calma',
  ritmo: 'Relaxe e respire',
  exercicios: ['crianca', 'posterior', 'figura4', 'respiracao'],
  trabalho: 50,
  descanso: 10,
  voltas: 1,
}

/**
 * Treinos de 45 minutos. No domingo é recuperação ativa (mobilidade e caminhada longa).
 * A versão leve, para dia de dor forte, é curta de propósito.
 */
export function planoDo(dia: Dia, leve = false): Bloco[] {
  if (leve || dia === 'R') {
    const caminhada: Bloco = {
      id: 'caminhada',
      nome: 'Caminhada',
      ritmo: 'Ritmo de conversa',
      exercicios: ['caminhada'],
      trabalho: leve ? 10 * 60 : 36 * 60,
      descanso: 15,
      voltas: 1,
    }
    return [AQUECIMENTO, caminhada, VOLTA_CALMA]
  }

  const forca: Bloco = {
    id: 'forca',
    nome: 'Força',
    ritmo: 'Pare 2 reps antes da falha',
    exercicios: FORCA[dia],
    trabalho: 40,
    descanso: 20,
    voltas: 3,
  }
  const queima: Bloco = {
    id: 'queima',
    nome: 'Queima de gordura',
    ritmo: 'Forte: fale frases curtas',
    exercicios: ['joelhoAlto', 'polichinelo', 'soco', 'passoElastico', 'degrau'],
    trabalho: 40,
    descanso: 20,
    voltas: 3,
  }
  const core: Bloco = {
    id: 'core',
    nome: 'Core',
    ritmo: 'Devagar e firme',
    exercicios: CORE[dia],
    trabalho: 40,
    descanso: 20,
    voltas: 1,
  }
  return [AQUECIMENTO, forca, queima, core, VOLTA_CALMA]
}

/**
 * Yoga suave, cerca de 30 minutos, pensada para a lombar: sem flexão com pernas esticadas
 * e sem extensão forçada. Na revisão Cochrane de 2022 ela ajudou tanto quanto outros
 * exercícios para as costas; o efeito adverso mais comum foi a própria dor, daí a versão leve.
 */
export function planoYoga(leve = false): Bloco[] {
  const chegada: Bloco = {
    id: 'chegada',
    nome: 'Chegada',
    ritmo: 'Respire devagar',
    exercicios: ['respiracao', 'gatoCamelo', 'crianca'],
    trabalho: 80,
    descanso: 10,
    voltas: 1,
  }
  // Primeiro as posturas vistas de frente, depois as de lado, para virar uma vez só.
  const emPe: Bloco = {
    id: 'emPe',
    nome: 'Posturas em pé',
    ritmo: 'Firme, sem prender o ar',
    exercicios: ['montanha', 'guerreiro2', 'triangulo', 'arvore', 'guerreiro1', 'cachorro'],
    trabalho: 60,
    descanso: 15,
    voltas: 2,
  }
  const chao: Bloco = {
    id: 'chao',
    nome: 'Posturas no chão',
    ritmo: 'Solte o peso no chão',
    exercicios: leve ? ['figura4', 'pernasParede'] : ['esfinge', 'ponteYoga', 'figura4', 'torcao', 'pernasParede'],
    trabalho: 75,
    descanso: 15,
    voltas: 1,
  }
  const relaxar: Bloco = {
    id: 'relaxar',
    nome: 'Relaxamento',
    ritmo: 'Só respire',
    exercicios: ['savasana'],
    trabalho: 3 * 60,
    descanso: 15,
    voltas: 1,
  }
  return leve ? [chegada, chao, relaxar] : [chegada, emPe, chao, relaxar]
}

/* ---------------- força e crescimento ---------------- */

export type IdDivisao = 'peito' | 'costas' | 'bracos' | 'pernas'

export const DIVISOES: { id: IdDivisao; nome: string; resumo: string; exercicios: IdExercicio[] }[] = [
  {
    id: 'peito',
    nome: 'Peito e tríceps',
    resumo: 'Flexão, supino, crucifixo',
    exercicios: ['flexao', 'tricepsPorta', 'empurrar', 'tricepsFrances', 'crucifixo', 'flexaoFechada'],
  },
  {
    id: 'costas',
    nome: 'Costas e bíceps',
    resumo: 'Puxada, remada, rosca',
    exercicios: ['puxada', 'rosca', 'remadaElastico', 'roscaMartelo', 'abertura', 'perdigueiro'],
  },
  {
    id: 'bracos',
    nome: 'Ombros e braços',
    resumo: 'Ombro, bíceps e tríceps',
    exercicios: ['desenvolvimento', 'rosca', 'tricepsPorta', 'elevacaoLateral', 'roscaMartelo', 'tricepsFrances'],
  },
  {
    id: 'pernas',
    nome: 'Pernas e glúteos',
    resumo: 'Agachamento, ponte, afundo',
    exercicios: ['agachamentoElastico', 'ponteElastico', 'afundo', 'bomDia', 'passoElastico', 'panturrilha'],
  },
]

/** Nome que vai para o histórico; começa com "Treino" para contar na semana. */
export const nomeDaDivisao = (id: IdDivisao) => `Treino ${DIVISOES.find((d) => d.id === id)!.nome.toLowerCase()}`

/** A próxima da fila depois da última feita. */
export function proximaDivisao(historico: string[]): IdDivisao {
  for (let i = historico.length - 1; i >= 0; i--) {
    const feita = DIVISOES.findIndex((d) => nomeDaDivisao(d.id) === historico[i])
    if (feita >= 0) return DIVISOES[(feita + 1) % DIVISOES.length].id
  }
  return DIVISOES[0].id
}

/**
 * Força e crescimento, cerca de 45 minutos. Quatro séries por exercício, alternando os músculos:
 * enquanto um trabalha o outro descansa. Fica perto das 10 séries por músculo por semana que o
 * resumo do ACSM 2026 indica para crescer, com elástico e peso do corpo.
 */
export function planoMusculo(id: IdDivisao): Bloco[] {
  const divisao = DIVISOES.find((d) => d.id === id)!
  const aquecimento: Bloco = {
    id: 'aquecimento',
    nome: 'Aquecimento',
    ritmo: 'Leve e sem pressa',
    exercicios: ['marcha', 'circulos', 'gatoCamelo', 'inclinacao'],
    trabalho: 45,
    descanso: 10,
    voltas: 1,
  }
  const principal: Bloco = {
    id: 'musculo',
    nome: divisao.nome,
    ritmo: 'Pare 1 a 2 reps da falha',
    exercicios: divisao.exercicios,
    trabalho: 45,
    trabalhoPorLado: 70,
    descanso: 50,
    voltas: 4,
  }
  const volta: Bloco = {
    id: 'volta',
    nome: 'Volta à calma',
    ritmo: 'Relaxe e respire',
    exercicios: ['crianca', 'figura4', 'respiracao'],
    trabalho: 45,
    descanso: 10,
    voltas: 1,
  }
  return [aquecimento, principal, volta]
}

export const segundosDoTrabalho = (b: Bloco, id: IdExercicio) => (b.trabalhoPorLado && exercicio(id).porLado ? b.trabalhoPorLado : b.trabalho)

export const minutosDoBloco = (b: Bloco) =>
  Math.round((b.voltas * b.exercicios.reduce((total, id) => total + segundosDoTrabalho(b, id) + b.descanso, 0)) / 60)

export type Etapa = {
  tipo: 'preparo' | 'trabalho' | 'descanso'
  segundos: number
  exercicio: IdExercicio
  bloco: Bloco
  volta: number
}

/** Plano em sequência cronometrada; o descanso já mostra o próximo exercício. */
export function montarSessao(plano: Bloco[]): Etapa[] {
  const etapas: Etapa[] = [{ tipo: 'preparo', segundos: 10, exercicio: plano[0].exercicios[0], bloco: plano[0], volta: 1 }]
  for (const bloco of plano) {
    for (let volta = 1; volta <= bloco.voltas; volta++) {
      for (const id of bloco.exercicios) {
        if (etapas.length > 1) etapas.push({ tipo: 'descanso', segundos: bloco.descanso, exercicio: id, bloco, volta })
        etapas.push({ tipo: 'trabalho', segundos: segundosDoTrabalho(bloco, id), exercicio: id, bloco, volta })
      }
    }
  }
  return etapas
}

/** O que a voz diz quando faltam `restante` segundos nesta etapa; null quando não é hora. */
export function falaDoTempo(etapa: Pick<Etapa, 'tipo' | 'segundos'>, restante: number, forca = false): string | null {
  const trabalho = etapa.tipo === 'trabalho'
  // Contagem final, um número por segundo: cinco para acabar, três para começar.
  if (restante >= 1 && restante <= (trabalho ? 5 : 3)) return String(restante)
  if (!trabalho) return restante === 10 && etapa.segundos >= 20 ? 'Faltam 10 segundos.' : null
  // No começo a voz ainda anuncia o exercício; na metade o aviso é outro.
  if (restante > etapa.segundos - 6 || Math.abs(restante - etapa.segundos / 2) < 4) return null
  if (restante === 10) return forca ? 'Dez segundos. Força!' : 'Faltam 10 segundos.'
  if (etapa.segundos <= 75) return restante === 20 || restante === 30 ? `Faltam ${restante} segundos.` : null
  if (restante === 60) return 'Falta 1 minuto.'
  return restante === 30 ? 'Faltam 30 segundos.' : null
}

export const segundosDe = (etapas: Etapa[]) => etapas.reduce((total, e) => total + e.segundos, 0)

/** Meta semanal mínima de atividade da OMS, em minutos. */
export const META_SEMANAL = 150
