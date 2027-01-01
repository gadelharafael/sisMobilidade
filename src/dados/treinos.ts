// Os exercícios de calistenia, coluna e yoga, e a sessão cronometrada. Tudo sem salto, pensando
// na lombar. Quem escolhe o que entra em cada treino é dados/gerador.ts.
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
    dicas: ['Pise no elástico', 'Segure na altura dos ombros', 'Só até onde for confortável'],
  },
  agachamento: {
    nome: 'Agachamento',
    movimento: 'agachamento',
    dicas: ['Pés na largura dos ombros', 'Sente para trás e desça', 'Costas retas, peito aberto'],
  },
  sentarLevantar: {
    nome: 'Sentar e levantar',
    movimento: 'agachamento',
    dicas: ['Cadeira firme atrás de você', 'Sente devagar e levante', 'Braços à frente ajudam'],
  },
  ponte: {
    nome: 'Ponte de glúteo',
    movimento: 'ponte',
    dicas: ['Joelhos dobrados, pés no chão', 'Aperte o glúteo e suba', 'Pare com o corpo em linha'],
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

  /* ---------------- mais opções, para o treino não se repetir ---------------- */

  calcanharGluteo: {
    nome: 'Calcanhar no glúteo',
    movimento: 'calcanhar-gluteo',
    dicas: ['Leve o calcanhar para trás', 'Um de cada vez, sem pular', 'Tronco reto, barriga firme'],
  },
  chuteFrente: {
    nome: 'Chute à frente',
    movimento: 'chute-frente',
    dicas: ['Chute baixo e controlado', 'Um de cada vez, sem pular', 'Não jogue o tronco'],
  },
  chuteLado: {
    nome: 'Chute para o lado',
    movimento: 'chute-lado',
    dicas: ['Chute baixo, perna reta', 'Tronco parado e reto', 'Um de cada vez, sem pular'],
  },
  socoAlto: {
    nome: 'Soco para o alto',
    movimento: 'soco-alto',
    dicas: ['Mãos começam nos ombros', 'Um braço de cada vez', 'Não arqueie a lombar'],
  },
  pendulo: {
    nome: 'Balanço de perna',
    movimento: 'pendulo',
    dicas: ['Segure numa cadeira firme', 'Abra a perna e cruze à frente', 'Tronco parado, sem forçar'],
    porLado: true,
  },
  ponteMarcha: {
    nome: 'Ponte marchando',
    movimento: 'ponte-marcha',
    dicas: ['Suba o quadril e segure', 'Tire um pé, depois o outro', 'Quadril sempre no alto'],
  },
  toqueCalcanhar: {
    nome: 'Toque de calcanhar',
    movimento: 'toque-calcanhar',
    dicas: ['Lombar encostada no chão', 'Desça um calcanhar por vez', 'Solte o ar ao descer'],
  },
  antiGiro: {
    nome: 'Anti-giro no elástico',
    movimento: 'anti-giro',
    dicas: ['Elástico preso ao seu lado', 'Estique os braços à frente', 'Não deixe o corpo girar'],
    porLado: true,
  },
  pranchaMesa: {
    nome: 'Prancha na mesa',
    movimento: 'prancha-mesa',
    dicas: ['Mãos numa mesa bem firme', 'Corpo reto até o calcanhar', 'Respire sem prender o ar'],
  },
  joelhosPeito: {
    nome: 'Joelhos no peito',
    movimento: 'joelhos-peito',
    dicas: ['Deite e abrace os joelhos', 'Deixe a lombar solta', 'Respire devagar'],
  },
  alongarCoxa: {
    nome: 'Alongar a coxa',
    movimento: 'alongar-coxa',
    dicas: ['Segure numa cadeira firme', 'Puxe o calcanhar ao glúteo', 'Joelhos juntos, sem arquear'],
    porLado: true,
  },
  alongarPeito: {
    nome: 'Alongar o peito',
    movimento: 'alongar-peito',
    dicas: ['Antebraço no batente da porta', 'Cotovelo na altura do ombro', 'Dê um passo e abra o peito'],
    porLado: true,
  },
  remadaSentado: {
    nome: 'Remada sentado',
    movimento: 'remada-sentado',
    dicas: ['Elástico na sola dos pés', 'Peito aberto, costas retas', 'Puxe os cotovelos para trás'],
    progredir: 'Sobrou força? Encurte o elástico.',
  },
  puxadaReta: {
    nome: 'Puxada braços retos',
    movimento: 'puxada-reta',
    dicas: ['Elástico no alto da porta', 'Braços esticados até a coxa', 'Barriga firme, sem arquear'],
  },
  rotacaoExterna: {
    nome: 'Rotação externa',
    movimento: 'rotacao-externa',
    dicas: ['Cotovelos colados no corpo', 'Abra só os antebraços', 'Volte devagar'],
  },
  roscaAlternada: {
    nome: 'Rosca alternada',
    movimento: 'rosca-alternada',
    dicas: ['Pise no meio do elástico', 'Um braço de cada vez', 'Cotovelos junto ao corpo'],
  },
  roscaAlta: {
    nome: 'Rosca alta na porta',
    movimento: 'rosca-alta',
    dicas: ['Elástico no alto da porta', 'Cotovelos na altura do ombro', 'Traga as mãos à testa'],
  },
  elevacaoFrontal: {
    nome: 'Elevação frontal',
    movimento: 'elevacao-frontal',
    dicas: ['Pise no meio do elástico', 'Suba até a linha do ombro', 'Tronco parado'],
  },
  coice: {
    nome: 'Coice com elástico',
    movimento: 'coice',
    dicas: ['Segure numa cadeira firme', 'Leve a perna reta para trás', 'Não arqueie a lombar'],
    porLado: true,
    progredir: 'Sobrou força? Segure 2 s atrás.',
  },
  abducao: {
    nome: 'Abdução de quadril',
    movimento: 'abducao',
    dicas: ['Segure numa cadeira firme', 'Abra a perna para o lado', 'Ponta do pé para a frente'],
    porLado: true,
  },
  flexaoParede: {
    nome: 'Flexão na parede',
    movimento: 'flexao-parede',
    dicas: ['Mãos na altura do peito', 'Corpo reto até o calcanhar', 'Chegue o peito à parede'],
    progredir: 'Sobrou força? Use uma mesa.',
  },
  tricepsCoice: {
    nome: 'Tríceps coice',
    movimento: 'triceps-coice',
    dicas: ['Apoie a mão numa cadeira', 'Braço colado no tronco', 'Estique o cotovelo para trás'],
    porLado: true,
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

export type IdBloco = 'aquecimento' | 'correcao' | 'coluna' | 'musculo' | 'queima' | 'core' | 'caminhada' | 'volta' | 'chegada' | 'emPe' | 'chao' | 'relaxar' | 'analise'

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
