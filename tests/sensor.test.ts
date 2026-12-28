import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alisar, desvio, emPe, inclinacaoDosLados, leitura, media, oscilacao, rolagem, ROTEIROS, type Vetor } from '../src/analise/sensor.ts'
import type { Dados } from '../src/lib/armazenamento.ts'
import { gerarCsv } from '../src/lib/formato.ts'

/**
 * A gravidade com o celular em pé, tombado `lado` graus no plano da tela e `frente` graus para a
 * frente. O iPhone entrega com o sinal invertido (-1) em relação ao Android.
 */
const g = (lado: number, frente = 0, sinal = -1): Vetor => {
  const [l, f] = [(lado * Math.PI) / 180, (frente * Math.PI) / 180]
  return { x: sinal * 9.81 * Math.sin(l) * Math.cos(f), y: sinal * 9.81 * Math.cos(l) * Math.cos(f), z: sinal * 9.81 * Math.sin(f) }
}

test('o desvio é o mesmo com a gravidade invertida do iPhone', () => {
  for (const sinal of [1, -1]) {
    assert.ok(Math.abs(desvio(rolagem(g(0, 0, sinal)), rolagem(g(25, 0, sinal))) - 25) < 0.01)
    assert.ok(Math.abs(desvio(rolagem(g(0, 0, sinal)), rolagem(g(-25, 0, sinal))) + 25) < 0.01)
    assert.ok(emPe(g(10, 20, sinal)))
  }
  assert.equal(emPe({ x: 0, y: 0, z: -9.81 }), false, 'deitado')
  assert.equal(emPe(g(80)), false, 'de lado')
})

test('cada lado vale o máximo alcançado; o primeiro pedido diz qual é a direita', () => {
  const reto = g(2)
  const primeira = [0, 10, 20, 28, 12, 0].map((a) => g(2 + a))
  // Na volta seguinte a pessoa ainda está à esquerda quando ouve "de novo para a direita".
  const depois = [0, -15, -36, -20, -30, 0, 31, 0].map((a) => g(2 + a))
  assert.deepEqual(inclinacaoDosLados(reto, primeira, [...primeira, ...depois]), { direita: 31, esquerda: 36 })
  // Com o sinal ao contrário (outro jeito de segurar), os nomes continuam certos.
  const espelho = (v: Vetor) => ({ ...v, x: -v.x })
  const tudo = [...primeira, ...depois].map(espelho)
  assert.deepEqual(inclinacaoDosLados(espelho(reto), primeira.map(espelho), tudo), { direita: 31, esquerda: 36 })
})

test('sem movimento, ou só para um lado, o teste não vale', () => {
  assert.equal(inclinacaoDosLados(g(0), [g(1), g(3)], [g(1), g(3), g(-2)]), 'Quase não houve movimento')
  assert.equal(inclinacaoDosLados(g(0), [], []), 'Quase não houve movimento')
  assert.equal(inclinacaoDosLados(g(0), [g(20)], [g(20), g(0), g(15)]), 'Não percebi o lado esquerdo')
})

test('o balanço cresce com o movimento e é zero parado', () => {
  const balanco = (graus: number, sinal = -1) => Array.from({ length: 300 }, (_, i) => g(graus * Math.sin(i / 5), graus * Math.cos(i / 7), sinal))
  assert.equal(oscilacao([g(3), g(3), g(3)]), 0)
  assert.equal(oscilacao([]), 0)
  assert.ok(oscilacao(balanco(3)) > oscilacao(balanco(1)))
  assert.equal(oscilacao(balanco(2)), oscilacao(balanco(2, 1)))
})

test('a leitura alisada segue o sensor sem dar saltos', () => {
  let valor = alisar(null, g(0), 0)
  assert.deepEqual(valor, g(0))
  const umaAmostra = alisar(valor, g(30), 1 / 60)
  assert.ok(desvio(rolagem(valor), rolagem(umaAmostra)) < 8)
  for (let i = 0; i < 60; i++) valor = alisar(valor, g(30), 1 / 60)
  assert.ok(Math.abs(desvio(rolagem(g(0)), rolagem(valor)) - 30) < 1)
  assert.ok(Math.abs(media([g(10), g(-10)]).x) < 0.001)
})

test('uma linha diz o resultado', () => {
  assert.equal(leitura('inclinacao', { direita: 28, esquerda: 36 }), 'Direita dobra 22% menos')
  assert.equal(leitura('inclinacao', { direita: 35, esquerda: 36 }), 'Os dois lados parecidos')
  assert.equal(leitura('equilibrio', { direita: 2.1, esquerda: 1 }), 'Menos firme no pé direito')
  assert.equal(leitura('equilibrio', { direita: 1, esquerda: 2.1 }), 'Menos firme no pé esquerdo')
  assert.equal(leitura('equilibrio', { direita: 1.1, esquerda: 1 }), 'Equilíbrio parecido nos dois pés')
})

test('o texto de cada etapa cabe em uma linha no celular', () => {
  for (const etapa of [...ROTEIROS.inclinacao, ...ROTEIROS.equilibrio]) assert.ok(etapa.texto.length <= 28, etapa.texto)
})

test('a planilha leva as medidas do sensor e do app Saúde', () => {
  const data = '2026-12-27T10:00:00.000Z'
  const csv = gerarCsv({
    testes: [],
    treinos: [],
    dores: [],
    raiox: [],
    sensores: [
      { id: 'a', data, tipo: 'inclinacao', direita: 28, esquerda: 36 },
      { id: 'b', data, tipo: 'equilibrio', direita: 2.1, esquerda: 1 },
      { id: 'c', data, tipo: 'caminhada', assimetria: 3.5 },
    ],
  } as unknown as Dados)
  assert.match(csv, /sensor do iPhone;[^;]+;36;28;;Inclinação lateral/)
  assert.match(csv, /balanço: direita 2,1°, esquerda 1°/)
  assert.match(csv, /app Saúde;.*Assimetria ao caminhar;3,5%/)
})
