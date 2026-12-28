// Teste direita × esquerda com o sensor de movimento, o celular em pé no peito (só no iPhone).
// Aqui fica só a conta e o roteiro; a tela e a voz estão em componentes/TesteSensor.tsx.
import { comparar } from './inclinacao.ts'

export type Vetor = { x: number; y: number; z: number }
export type Lados = { direita: number; esquerda: number }
export type TipoDeTeste = 'inclinacao' | 'equilibrio'
/** `medir`: em que pilha entram as leituras. `movimento`: já vale durante a fala, a pessoa vai se mexendo. */
export type Etapa = { texto: string; fala: string; segundos: number; medir?: 'reto' | 'direita' | 'esquerda'; movimento?: boolean }

export const NOMES: Record<TipoDeTeste, string> = { inclinacao: 'Inclinação lateral', equilibrio: 'Equilíbrio' }

export const ROTEIROS: Record<TipoDeTeste, Etapa[]> = {
  inclinacao: [
    { texto: 'Fique reto', fala: 'Celular em pé no peito. Fique reto.', segundos: 3, medir: 'reto' },
    { texto: 'Incline para a direita', fala: 'Incline devagar para a direita e volte.', segundos: 4, medir: 'direita', movimento: true },
    { texto: 'Incline para a esquerda', fala: 'Agora para a esquerda e volte.', segundos: 4, medir: 'esquerda', movimento: true },
    { texto: 'Direita de novo', fala: 'De novo para a direita.', segundos: 4, medir: 'direita', movimento: true },
    { texto: 'Esquerda de novo', fala: 'De novo para a esquerda.', segundos: 4, medir: 'esquerda', movimento: true },
  ],
  equilibrio: [
    { texto: 'Só no pé direito', fala: 'Perto de uma parede, apoie só no pé direito.', segundos: 3 },
    { texto: 'Fique firme', fala: 'Fique firme.', segundos: 10, medir: 'direita' },
    { texto: 'Descanse', fala: 'Pode apoiar os dois pés.', segundos: 4 },
    { texto: 'Só no pé esquerdo', fala: 'Agora apoie só no pé esquerdo.', segundos: 3 },
    { texto: 'Fique firme', fala: 'Fique firme.', segundos: 10, medir: 'esquerda' },
  ],
}

const GRAUS = 180 / Math.PI

/** Quanto o celular tombou para um dos lados, no plano da tela. */
export const rolagem = (g: Vetor) => Math.atan2(g.x, g.y) * GRAUS
/** Quanto tombou para frente ou para trás. */
const arfagem = (g: Vetor) => Math.atan2(g.z, Math.hypot(g.x, g.y)) * GRAUS
/** De um ângulo a outro pelo caminho curto: o iPhone dá a gravidade invertida, perto de ±180°. */
export const desvio = (de: number, para: number) => ((((para - de + 180) % 360) + 360) % 360) - 180

/** Celular em pé (até uns 45°), como o teste pede. */
export const emPe = (g: Vetor) => Math.abs(g.y) > 0.7 * Math.hypot(g.x, g.y, g.z)

/** Alisa a leitura: cada amostra puxa o valor um pouco, conforme o tempo passado (s). */
export function alisar(antes: Vetor | null, novo: Vetor, segundos: number, constante = 0.12): Vetor {
  if (!antes) return novo
  const peso = segundos / (constante + segundos)
  return { x: antes.x + (novo.x - antes.x) * peso, y: antes.y + (novo.y - antes.y) * peso, z: antes.z + (novo.z - antes.z) * peso }
}

export function media(leituras: Vetor[]): Vetor {
  const n = leituras.length || 1
  const soma = leituras.reduce((s, g) => ({ x: s.x + g.x, y: s.y + g.y, z: s.z + g.z }), { x: 0, y: 0, z: 0 })
  return { x: soma.x / n, y: soma.y / n, z: soma.z / n }
}

/** Desvios de cada leitura em relação à posição reta, com o sinal do lado. */
const desvios = (reto: Vetor, leituras: Vetor[]) => leituras.map((g) => desvio(rolagem(reto), rolagem(g)))

export const MOVIMENTO_MINIMO = 5

/**
 * Os graus de cada lado, ou por que o teste não vale. O primeiro "para a direita" diz qual sinal é a
 * direita; depois vale o máximo de cada lado no teste todo, mesmo de quem se adianta ou se atrasa.
 */
export function inclinacaoDosLados(reto: Vetor, primeiraDireita: Vetor[], tudo: Vetor[]): Lados | string {
  const primeiro = desvios(reto, primeiraDireita).reduce((maior, d) => (Math.abs(d) > Math.abs(maior) ? d : maior), 0)
  if (Math.abs(primeiro) < MOVIMENTO_MINIMO) return 'Quase não houve movimento'
  const direita = Math.sign(primeiro)
  const todos = desvios(reto, tudo)
  const lados = {
    direita: Math.round(Math.max(0, ...todos.map((d) => d * direita))),
    esquerda: Math.round(Math.max(0, ...todos.map((d) => -d * direita))),
  }
  return lados.esquerda < MOVIMENTO_MINIMO ? 'Não percebi o lado esquerdo' : lados
}

/** Quanto o tronco balançou em volta da própria média, em graus. Menor é mais firme. */
export function oscilacao(leituras: Vetor[]) {
  const centro = media(leituras)
  const soma = leituras.reduce((s, g) => s + desvio(rolagem(centro), rolagem(g)) ** 2 + (arfagem(g) - arfagem(centro)) ** 2, 0)
  return Math.round(Math.sqrt(soma / (leituras.length || 1)) * 10) / 10
}

/** Uma linha sobre o resultado. Nas duas leituras, é referência do app, não diagnóstico. */
export function leitura(tipo: TipoDeTeste, { direita, esquerda }: Lados) {
  if (tipo === 'inclinacao') {
    const { menor, percentual } = comparar(esquerda, direita)
    if (!menor) return 'Os dois lados parecidos'
    return `${menor === 'direita' ? 'Direita' : 'Esquerda'} dobra ${Math.round(percentual)}% menos`
  }
  // No equilíbrio, o pior lado é o que balança mais.
  const diferenca = Math.abs(direita - esquerda)
  if (diferenca < 0.3 || diferenca < 0.2 * Math.max(direita, esquerda)) return 'Equilíbrio parecido nos dois pés'
  return `Menos firme no pé ${direita > esquerda ? 'direito' : 'esquerdo'}`
}
