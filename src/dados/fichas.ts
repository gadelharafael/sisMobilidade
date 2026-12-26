// Fichas de musculação prontas. Cada item aponta para um exercício de src/dados/academia.ts.
// `reps` é a meta da série: repetições ("8 a 12") ou segundos segurando ("30 s").
export type ItemFicha = { exercicio: string; series: number; reps: string; descanso: number }
export type Ficha = { id: string; nome: string; resumo: string; itens: ItemFicha[] }

const item = (exercicio: string, series: number, reps: string, descanso = 60): ItemFicha => ({ exercicio, series, reps, descanso })

export const FICHAS: Ficha[] = [
  {
    id: 'iniciante',
    nome: 'Corpo todo (iniciante)',
    resumo: 'Máquinas · cerca de 40 min',
    itens: [
      item('leg-press', 3, '10 a 12', 90),
      item('supino-maquina', 3, '10 a 12', 90),
      item('puxada-frente', 3, '10 a 12', 90),
      item('desenvolvimento-maquina', 2, '10 a 12'),
      item('mesa-flexora', 2, '12 a 15'),
      item('abdominal-maquina', 2, '12 a 15'),
    ],
  },
  {
    id: 'peito-triceps',
    nome: 'A · Peito e tríceps',
    resumo: '5 exercícios · cerca de 45 min',
    itens: [
      item('supino-reto', 4, '8 a 12', 90),
      item('supino-inclinado', 3, '8 a 12', 90),
      item('crucifixo-reto', 3, '10 a 12'),
      item('triceps-pulley', 3, '10 a 12'),
      item('triceps-frances', 3, '10 a 12'),
    ],
  },
  {
    id: 'costas-biceps',
    nome: 'B · Costas e bíceps',
    resumo: '5 exercícios · cerca de 45 min',
    itens: [
      item('puxada-frente', 4, '8 a 12', 90),
      item('remada-curvada', 3, '8 a 12', 90),
      item('remada-baixa', 3, '10 a 12'),
      item('rosca-direta', 3, '8 a 12'),
      item('rosca-martelo', 3, '10 a 12'),
    ],
  },
  {
    id: 'pernas-gluteos',
    nome: 'C · Pernas e glúteos',
    resumo: '6 exercícios · cerca de 55 min',
    itens: [
      item('agachamento-livre', 4, '8 a 10', 120),
      item('leg-press', 3, '10 a 12', 90),
      item('extensora', 3, '10 a 12'),
      item('mesa-flexora', 3, '10 a 12'),
      item('elevacao-pelvica', 3, '10 a 12', 90),
      item('panturrilha-pe', 4, '12 a 15'),
    ],
  },
  {
    id: 'ombros-abdomen',
    nome: 'D · Ombros e abdômen',
    resumo: '6 exercícios · cerca de 45 min',
    itens: [
      item('desenvolvimento-halteres', 4, '8 a 12', 90),
      item('elevacao-lateral', 3, '12 a 15'),
      item('crucifixo-inverso', 3, '12 a 15'),
      item('encolhimento', 3, '12 a 15'),
      item('abdominal', 3, '15 a 20', 45),
      item('prancha', 3, '30 s', 45),
    ],
  },
]
