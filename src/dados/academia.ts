// Exercícios do "Personal online". Cada um aponta para o padrão de movimento que a câmera mede
// (src/analise/academia.ts). Nomes com até 20 letras: cabem em meia tela, em uma linha.
import type { IdPadrao } from '../analise/academia.ts'

export const GRUPOS = [
  { id: 'peito', nome: 'Peito' },
  { id: 'costas', nome: 'Costas' },
  { id: 'ombros', nome: 'Ombros' },
  { id: 'biceps', nome: 'Bíceps' },
  { id: 'triceps', nome: 'Tríceps' },
  { id: 'pernas', nome: 'Pernas' },
  { id: 'gluteos', nome: 'Glúteos' },
  { id: 'abdomen', nome: 'Abdômen' },
] as const

export type Grupo = (typeof GRUPOS)[number]['id']

/** De onde vem o peso: muda o que perguntar e de quanto em quanto subir. */
export type Equipamento = 'barra' | 'halteres' | 'maquina' | 'corpo'

export type ExercicioAcademia = {
  id: string
  nome: string
  grupo: Grupo
  padrao: IdPadrao
  equipamento: Equipamento
  /** Peso sobre o corpo: pedir travas ou alguém de apoio. */
  apoio?: boolean
  /** Exige a lombar: lembrete de abdômen firme. */
  lombar?: boolean
}

type Cuidados = Pick<ExercicioAcademia, 'apoio' | 'lombar'>

const de =
  (grupo: Grupo) =>
  (id: string, nome: string, padrao: IdPadrao, equipamento: Equipamento, cuidados: Cuidados = {}): ExercicioAcademia => ({
    id,
    nome,
    grupo,
    padrao,
    equipamento,
    ...cuidados,
  })

const peito = de('peito')
const costas = de('costas')
const ombros = de('ombros')
const biceps = de('biceps')
const triceps = de('triceps')
const pernas = de('pernas')
const gluteos = de('gluteos')
const abdomen = de('abdomen')

const APOIO = { apoio: true }
const LOMBAR = { lombar: true }

export const EXERCICIOS_ACADEMIA: ExercicioAcademia[] = [
  peito('supino-reto', 'Supino reto', 'supino', 'barra', APOIO),
  peito('supino-inclinado', 'Supino inclinado', 'supino', 'barra', APOIO),
  peito('supino-declinado', 'Supino declinado', 'supino', 'barra', APOIO),
  peito('supino-halteres', 'Supino com halteres', 'supino', 'halteres'),
  peito('supino-maquina', 'Supino na máquina', 'supinoMaquina', 'maquina'),
  peito('crucifixo-reto', 'Crucifixo reto', 'crucifixoDeitado', 'halteres'),
  peito('crucifixo-inclinado', 'Crucifixo inclinado', 'crucifixoDeitado', 'halteres'),
  peito('voador', 'Voador (peck deck)', 'voador', 'maquina'),
  peito('crossover', 'Crossover', 'voador', 'maquina'),
  peito('flexao', 'Flexão de braço', 'flexao', 'corpo'),
  peito('pullover', 'Pullover', 'pullover', 'halteres'),

  costas('puxada-frente', 'Puxada frente', 'puxada', 'maquina'),
  costas('puxada-triangulo', 'Puxada triângulo', 'puxada', 'maquina'),
  costas('barra-fixa', 'Barra fixa', 'puxada', 'corpo'),
  costas('remada-curvada', 'Remada curvada', 'remadaCurvada', 'barra', LOMBAR),
  costas('remada-baixa', 'Remada baixa', 'remadaSentada', 'maquina'),
  costas('remada-maquina', 'Remada na máquina', 'remadaSentada', 'maquina'),
  costas('remada-serrote', 'Remada serrote', 'remadaCurvada', 'halteres'),
  costas('remada-cavalinho', 'Remada cavalinho', 'remadaCurvada', 'barra', LOMBAR),
  costas('pulldown', 'Pulldown braço reto', 'bracosRetos', 'maquina'),
  costas('terra', 'Levantamento terra', 'terra', 'barra', LOMBAR),
  costas('banco-romano', 'Banco romano', 'lombar', 'corpo', LOMBAR),

  ombros('desenvolvimento', 'Desenvolvimento', 'desenvolvimento', 'barra', LOMBAR),
  ombros('desenvolvimento-halteres', 'Desenv. com halteres', 'desenvolvimento', 'halteres'),
  ombros('desenvolvimento-maquina', 'Desenv. na máquina', 'desenvolvimento', 'maquina'),
  ombros('arnold', 'Arnold press', 'desenvolvimento', 'halteres'),
  ombros('elevacao-lateral', 'Elevação lateral', 'elevacaoLateral', 'halteres'),
  ombros('elevacao-frontal', 'Elevação frontal', 'elevacaoFrontal', 'halteres'),
  ombros('crucifixo-inverso', 'Crucifixo inverso', 'crucifixoInverso', 'halteres'),
  ombros('face-pull', 'Face pull', 'remadaSentada', 'maquina'),
  ombros('remada-alta', 'Remada alta', 'remadaAlta', 'barra'),
  ombros('encolhimento', 'Encolhimento', 'encolhimento', 'halteres'),

  biceps('rosca-direta', 'Rosca direta', 'rosca', 'barra'),
  biceps('rosca-alternada', 'Rosca alternada', 'roscaAlternada', 'halteres'),
  biceps('rosca-martelo', 'Rosca martelo', 'rosca', 'halteres'),
  biceps('rosca-cabo', 'Rosca no cabo', 'rosca', 'maquina'),
  biceps('rosca-scott', 'Rosca Scott', 'roscaApoiada', 'barra'),
  biceps('rosca-concentrada', 'Rosca concentrada', 'roscaApoiada', 'halteres'),
  biceps('rosca-inclinada', 'Rosca inclinada', 'roscaApoiada', 'halteres'),

  triceps('triceps-pulley', 'Tríceps pulley', 'tricepsPulley', 'maquina'),
  triceps('triceps-corda', 'Tríceps corda', 'tricepsPulley', 'maquina'),
  triceps('triceps-testa', 'Tríceps testa', 'tricepsTesta', 'barra', APOIO),
  triceps('triceps-frances', 'Tríceps francês', 'tricepsFrances', 'halteres'),
  triceps('triceps-coice', 'Tríceps coice', 'tricepsCoice', 'halteres'),
  triceps('mergulho', 'Mergulho (paralelas)', 'mergulho', 'corpo'),
  triceps('supino-fechado', 'Supino fechado', 'supino', 'barra', APOIO),
  triceps('flexao-fechada', 'Flexão fechada', 'flexao', 'corpo'),

  pernas('agachamento-livre', 'Agachamento livre', 'agachamento', 'barra', { apoio: true, lombar: true }),
  pernas('agachamento-frontal', 'Agachamento frontal', 'agachamento', 'barra', { apoio: true, lombar: true }),
  pernas('agachamento-smith', 'Agachamento Smith', 'agachamento', 'maquina'),
  pernas('hack', 'Hack machine', 'agachamento', 'maquina'),
  pernas('agachamento-sumo', 'Agachamento sumô', 'agachamento', 'halteres'),
  pernas('bulgaro', 'Agachamento búlgaro', 'afundo', 'halteres'),
  pernas('afundo', 'Afundo / avanço', 'afundo', 'halteres'),
  pernas('leg-press', 'Leg press 45°', 'legPress', 'maquina'),
  pernas('extensora', 'Cadeira extensora', 'extensora', 'maquina'),
  pernas('mesa-flexora', 'Mesa flexora', 'flexora', 'maquina'),
  pernas('cadeira-flexora', 'Cadeira flexora', 'flexora', 'maquina'),
  pernas('stiff', 'Stiff', 'stiff', 'barra', LOMBAR),
  pernas('panturrilha-pe', 'Panturrilha em pé', 'panturrilha', 'maquina'),
  pernas('panturrilha-sentado', 'Panturrilha sentado', 'panturrilha', 'maquina'),

  gluteos('elevacao-pelvica', 'Elevação pélvica', 'elevacaoPelvica', 'barra'),
  gluteos('terra-sumo', 'Terra sumô', 'terra', 'barra', LOMBAR),
  gluteos('bom-dia', 'Bom dia', 'stiff', 'barra', LOMBAR),
  gluteos('coice-cabo', 'Coice no cabo', 'coice', 'maquina'),
  gluteos('quatro-apoios', 'Glúteo 4 apoios', 'coice', 'corpo'),
  gluteos('abdutora', 'Cadeira abdutora', 'abdutora', 'maquina'),
  gluteos('adutora', 'Cadeira adutora', 'adutora', 'maquina'),

  abdomen('abdominal', 'Abdominal supra', 'abdominal', 'corpo'),
  abdomen('abdominal-infra', 'Abdominal infra', 'abdominalInfra', 'corpo'),
  abdomen('abdominal-maquina', 'Abdominal máquina', 'abdominalMaquina', 'maquina'),
  abdomen('prancha', 'Prancha', 'prancha', 'corpo'),
  abdomen('prancha-lateral', 'Prancha lateral', 'prancha', 'corpo'),
]
