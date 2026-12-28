import assert from 'node:assert/strict'
import test from 'node:test'
import { MOVIMENTOS, poseDe, type Movimento, type NomeMovimento } from '../src/dados/movimentos.ts'

const todos = Object.entries(MOVIMENTOS) as [NomeMovimento, Movimento][]

test('todo movimento tem uma miniatura desenhável', () => {
  for (const [nome, m] of todos) {
    const desenho = JSON.stringify(m.desenhar(poseDe(m)))
    assert.ok(desenho.length > 2 && !desenho.includes('null'), nome)
  }
})

test('a miniatura mostra o movimento feito, não a posição de partida', () => {
  for (const [nome, m] of todos) {
    const mexe = !m.ciclo && m.chaves.some((c) => c.p !== m.chaves[0].p)
    if (mexe) assert.notEqual(poseDe(m), m.chaves[0].p, nome)
  }
  // Na ponte, o quadril aparece no alto; no agachamento, lá embaixo.
  assert.equal(poseDe(MOVIMENTOS['gato-camelo']), 1)
  assert.equal(poseDe(MOVIMENTOS.agachamento), 1)
})
