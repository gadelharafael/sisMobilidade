import assert from 'node:assert/strict'
import test from 'node:test'
import { AVALIADORES } from '../src/analise/personal.ts'
import {
  DIVISOES,
  montarSessao,
  nomeDaDivisao,
  planoMusculo,
  proximaDivisao,
  segundosDe,
  segundosDoTrabalho,
} from '../src/dados/treinos.ts'

test('cada divisão dura cerca de 45 minutos, com 4 séries de cada exercício', () => {
  for (const d of DIVISOES) {
    const plano = planoMusculo(d.id)
    const minutos = segundosDe(montarSessao(plano)) / 60
    assert.ok(minutos >= 40 && minutos <= 50, `${d.id}: ${minutos.toFixed(1)} min`)
    assert.equal(plano.find((b) => b.id === 'musculo')!.voltas, 4)
    assert.ok(d.nome.length <= 22 && d.resumo.length <= 30, d.nome)
  }
})

test('exercício de um lado por vez ganha mais tempo', () => {
  const principal = planoMusculo('pernas').find((b) => b.id === 'musculo')!
  assert.equal(segundosDoTrabalho(principal, 'afundo'), 70)
  assert.equal(segundosDoTrabalho(principal, 'panturrilha'), 45)
})

test('sugere a divisão seguinte à última feita', () => {
  assert.equal(proximaDivisao([]), 'peito')
  assert.equal(proximaDivisao([nomeDaDivisao('peito'), 'Yoga', 'Treino A']), 'costas')
  assert.equal(proximaDivisao([nomeDaDivisao('peito'), nomeDaDivisao('pernas')]), 'peito')
})

test('a câmera acompanha todos os exercícios de braço, peito e ombro', () => {
  for (const d of DIVISOES.filter((d) => d.id !== 'pernas')) {
    for (const id of d.exercicios) assert.ok(AVALIADORES[id], `${d.id}: ${id} sem avaliação`)
  }
})
