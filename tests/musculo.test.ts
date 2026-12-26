import assert from 'node:assert/strict'
import test from 'node:test'
import { PADROES } from '../src/analise/academia.ts'
import { EXERCICIOS_ACADEMIA } from '../src/dados/academia.ts'
import { MOVIMENTOS } from '../src/dados/movimentos.ts'
import { demoDe } from '../src/dados/movimentosAcademia.ts'
import { segundosDoTrabalho, type Bloco } from '../src/dados/treinos.ts'

test('todo exercício de academia tem vídeo próprio do movimento', () => {
  for (const e of EXERCICIOS_ACADEMIA) {
    const video = demoDe(e.id)
    assert.ok(MOVIMENTOS[video], `${e.id} sem vídeo (${video})`)
    assert.ok(PADROES[e.padrao], `${e.id} sem avaliação`)
  }
  assert.ok(MOVIMENTOS['ac-corrida'].ciclo && MOVIMENTOS['ac-bike'].ciclo)
})

test('exercício de um lado por vez ganha mais tempo', () => {
  const bloco: Bloco = { id: 'musculo', nome: 'Força', ritmo: '', exercicios: ['afundo', 'panturrilha'], trabalho: 45, trabalhoPorLado: 70, descanso: 20, voltas: 1 }
  assert.equal(segundosDoTrabalho(bloco, 'afundo'), 70)
  assert.equal(segundosDoTrabalho(bloco, 'panturrilha'), 45)
})
