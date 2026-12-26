import assert from 'node:assert/strict'
import test from 'node:test'
import { avancarAgachamento, novoAgachamento } from '../src/analise/agachamento.ts'
import { avancar, comparar, novoTeste, resultado, type Teste } from '../src/analise/inclinacao.ts'
import { EXERCICIOS } from '../src/dados/exercicios.ts'
import { planoDeUm } from '../src/dados/gerador.ts'
import { duracaoDe, fimDoTrecho, MOVIMENTOS, quadroEm, type Movimento } from '../src/dados/movimentos.ts'
import { EXERCICIOS_TREINO, montarSessao } from '../src/dados/treinos.ts'
import { lerCorpo, P, type Marco } from '../src/pose/geometria.ts'

const W = 1280
const H = 720
const QUADRO = 33
const rad = (g: number) => (g * Math.PI) / 180

type Pontos = Partial<Record<keyof typeof P, [number, number, number?]>>

function marcos(pontos: Pontos, espelhado = false): Marco[] {
  const lista: Marco[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  for (const [nome, [x, y, v = 0.99]] of Object.entries(pontos) as [keyof typeof P, [number, number, number?]][]) {
    // Numa imagem espelhada o modelo troca os rótulos: o braço direito é lido como esquerdo.
    const rotulo = espelhado ? (nome.replace(/(E|D)$/, (l) => (l === 'E' ? 'D' : 'E')) as keyof typeof P) : nome
    lista[P[rotulo]] = { x: (espelhado ? W - x : x) / W, y: y / H, visibility: v }
  }
  return lista
}

/** Pessoa de frente. inclinacao positiva = para a esquerda dela (direita da imagem). */
function frente(inclinacao: number, mao: 'E' | 'D' | null = null): Pontos {
  const mx = 640 + 160 * Math.sin(rad(inclinacao))
  const my = 420 - 160 * Math.cos(rad(inclinacao))
  const dx = 70 * Math.cos(rad(inclinacao))
  const dy = 70 * Math.sin(rad(inclinacao))
  const ombroE: [number, number] = [mx + dx, my + dy]
  const ombroD: [number, number] = [mx - dx, my - dy]
  const punho = (ombro: [number, number], levantado: boolean): [number, number] => [ombro[0], ombro[1] + (levantado ? -90 : 150)]
  return {
    ombroE,
    ombroD,
    quadrilE: [680, 420],
    quadrilD: [600, 420],
    punhoE: punho(ombroE, mao === 'E'),
    punhoD: punho(ombroD, mao === 'D'),
  }
}

function rodar(espelhado: boolean) {
  let teste: Teste = novoTeste()
  let t = 0
  const quadro = (pontos: Pontos) => {
    t += QUADRO
    teste = avancar(teste, lerCorpo(marcos(pontos, espelhado), W, H, espelhado), t)
  }
  const manter = (ms: number, pontos: Pontos) => {
    for (let i = 0; i < ms / QUADRO; i++) quadro(pontos)
  }
  const repetir = (pico: number) => {
    for (let i = 0; i <= 30; i++) quadro(frente((pico * i) / 30))
    manter(500, frente(pico))
    for (let i = 30; i >= 0; i--) quadro(frente((pico * i) / 30))
    manter(300, frente(0))
  }

  manter(1500, frente(0))
  assert.equal(teste.fase, 'mao')
  manter(1000, frente(0, 'D'))
  assert.equal(teste.fase, 'baixar')
  manter(800, frente(0))
  manter(2500, frente(0))
  assert.equal(teste.fase, 'esquerda')
  repetir(24)
  repetir(23)
  assert.equal(teste.fase, 'direita')
  repetir(-15)
  repetir(-14)
  assert.equal(teste.fase, 'fim')
  return resultado(teste)!
}

test('mede cada lado e aponta a direção com menos amplitude', () => {
  const r = rodar(false)
  assert.ok(Math.abs(r.esquerda - 24) <= 1, `esquerda ${r.esquerda}`)
  assert.ok(Math.abs(r.direita - 15) <= 1, `direita ${r.direita}`)
  assert.equal(r.menor, 'direita')
  assert.equal(r.nivel, 'marcante')
})

test('com a câmera invertida e os lados trocados, o resultado é o mesmo', () => {
  const r = rodar(true)
  assert.ok(Math.abs(r.esquerda - 24) <= 1, `esquerda ${r.esquerda}`)
  assert.ok(Math.abs(r.direita - 15) <= 1, `direita ${r.direita}`)
})

test('levantar a mão errada avisa e não avança', () => {
  let teste = novoTeste()
  for (let t = 0; t < 1600; t += QUADRO) teste = avancar(teste, lerCorpo(marcos(frente(0)), W, H), t)
  for (let t = 1600; t < 3200; t += QUADRO) teste = avancar(teste, lerCorpo(marcos(frente(0, 'E')), W, H), t)
  assert.equal(teste.fase, 'mao')
  assert.equal(teste.aviso, 'mao-errada')
})

test('diferença pequena conta como equilibrado', () => {
  assert.equal(comparar(24, 23).nivel, 'equilibrado')
  assert.equal(comparar(24, 23).menor, null)
  assert.equal(comparar(0, 0).nivel, 'equilibrado')
})

/** Pessoa de perfil com o joelho e o tronco nos ângulos pedidos. */
function perfil(joelho: number, tronco: number): Pontos {
  const tornozelo: [number, number] = [640, 660]
  const canela = rad((180 - joelho) * 0.35)
  const coxa = rad((180 - joelho) * 0.65)
  const j: [number, number] = [tornozelo[0] + 150 * Math.sin(canela), tornozelo[1] - 150 * Math.cos(canela)]
  const q: [number, number] = [j[0] - 150 * Math.sin(coxa), j[1] - 150 * Math.cos(coxa)]
  const o: [number, number] = [q[0] + 160 * Math.sin(rad(tronco)), q[1] - 160 * Math.cos(rad(tronco))]
  return {
    ombroE: o,
    quadrilE: q,
    joelhoE: j,
    tornozeloE: tornozelo,
    ombroD: [o[0] + 6, o[1], 0.4],
    quadrilD: [q[0] + 6, q[1], 0.4],
    joelhoD: [j[0] + 6, j[1], 0.4],
    tornozeloD: [tornozelo[0] + 6, tornozelo[1], 0.4],
  }
}

test('conta agachamentos, aponta tronco inclinado e ignora descida curta', () => {
  let a = novoAgachamento()
  let t = 0
  const quadro = (joelho: number, tronco: number) => {
    t += QUADRO
    a = avancarAgachamento(a, lerCorpo(marcos(perfil(joelho, tronco)), W, H), t)
  }
  const descer = (fundo: number, tronco: number) => {
    for (let i = 0; i <= 45; i++) quadro(175 - ((175 - fundo) * i) / 45, 5 + ((tronco - 5) * i) / 45)
    for (let i = 45; i >= 0; i--) quadro(175 - ((175 - fundo) * i) / 45, 5 + ((tronco - 5) * i) / 45)
    for (let i = 0; i < 10; i++) quadro(175, 5)
  }
  for (let i = 0; i < 45; i++) quadro(175, 5)
  assert.equal(a.pronto, true)

  descer(90, 35)
  descer(95, 65)
  descer(145, 20)

  assert.equal(a.repeticoes.length, 2)
  assert.equal(a.repeticoes[0].profundidade, 'boa')
  assert.equal(a.repeticoes[0].tronco, 'ok')
  assert.equal(a.repeticoes[0].ritmo, 'ok')
  assert.equal(a.repeticoes[1].tronco, 'inclinado')
})

test('cada exercício tem demonstração que fica no quadro, com legendas curtas', () => {
  for (const e of EXERCICIOS) assert.ok(MOVIMENTOS[e.movimento], e.id)

  for (const [nome, m] of Object.entries(MOVIMENTOS) as [string, Movimento][]) {
    for (let t = 0; t <= duracaoDe(m); t += 50) {
      const { p, legenda } = quadroEm(m, t)
      assert.ok(legenda.length <= 28, `${nome}: legenda longa "${legenda}"`)
      for (const peca of m.desenhar(p)) {
        const pontos = 'pontos' in peca ? peca.pontos : peca.tipo === 'tronco' ? [peca.de, peca.ate] : [peca.centro]
        for (const [x, y] of pontos) {
          assert.ok(x >= 0 && x <= 320 && y >= 0 && y <= 200, `${nome} em ${t} ms: ponto fora (${x.toFixed(0)}, ${y.toFixed(0)})`)
        }
      }
    }
  }
})

test('os textos dos exercícios cabem em uma linha e a sessão descansa antes do próximo', () => {
  for (const [id, e] of Object.entries(EXERCICIOS_TREINO)) {
    assert.ok(MOVIMENTOS[e.movimento], id)
    assert.ok(e.nome.length <= 22, `${id}: nome longo`)
    for (const dica of e.dicas) assert.ok(dica.length <= 30, `${id}: dica longa "${dica}"`)
  }

  const etapas = montarSessao([...planoDeUm('ponte'), ...planoDeUm('curlUp')])
  assert.deepEqual(etapas.map((e) => e.tipo), ['preparo', 'trabalho', 'descanso', 'trabalho'])
  assert.ok(etapas.every((e, i) => e.tipo !== 'descanso' || etapas[i + 1].exercicio === e.exercicio))
})

test('o vídeo sabe onde cada legenda termina, para esperar a voz', () => {
  for (const [nome, m] of Object.entries(MOVIMENTOS) as [string, Movimento][]) {
    for (let t = 0; t < 2 * duracaoDe(m); t += 170) {
      const fim = fimDoTrecho(m, t)
      assert.ok(fim > t, `${nome}: fim ${fim} antes de ${t}`)
      assert.equal(quadroEm(m, fim - 1).legenda, quadroEm(m, t).legenda, nome)
    }
  }
})
