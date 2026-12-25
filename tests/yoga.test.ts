import assert from 'node:assert/strict'
import test from 'node:test'
import { cicloDe, ciclosEm, faseEm, TECNICAS } from '../src/dados/respiracao.ts'
import { EXERCICIOS_TREINO, montarSessao, planoYoga, segundosDe, type ExercicioTreino } from '../src/dados/treinos.ts'

const minutos = (leve: boolean) => segundosDe(montarSessao(planoYoga(leve))) / 60

test('a yoga dura cerca de 30 minutos; a leve é curta e sem posturas em pé', () => {
  assert.ok(minutos(false) >= 28 && minutos(false) <= 33, `${minutos(false)} min`)
  assert.ok(minutos(true) < 15, `${minutos(true)} min`)
  assert.ok(planoYoga(true).every((b) => b.id !== 'emPe'))
})

test('nas posturas de um lado por vez há pelo menos 30 segundos para cada lado', () => {
  for (const bloco of planoYoga()) {
    for (const id of bloco.exercicios) {
      if ((EXERCICIOS_TREINO[id] as ExercicioTreino).porLado) assert.ok(bloco.trabalho / 2 >= 30, id)
    }
  }
})

test('as fases da respiração se sucedem e o ciclo recomeça', () => {
  const suspiro = TECNICAS.find((t) => t.id === 'suspiro')!
  assert.equal(cicloDe(suspiro), 11)
  assert.deepEqual(
    [0, 2900, 3100, 4600, 10900, 11000].map((ms) => faseEm(suspiro, ms).indice),
    [0, 0, 1, 2, 2, 0],
  )
  assert.equal(faseEm(suspiro, 11000).ciclo, 1)
  assert.equal(faseEm(suspiro, 4500).restante, 7)
})

test('cada técnica fecha perto do tempo pedido e os textos cabem em uma linha', () => {
  for (const t of TECNICAS) {
    assert.ok(t.nome.length <= 22, t.nome)
    assert.ok(t.resumo.length <= 30, t.resumo)
    for (const f of t.fases) assert.ok(f.tela.length <= 28, f.tela)
    for (const pedido of [3, 5, 10]) {
      assert.ok(Math.abs(ciclosEm(t, pedido) * cicloDe(t) - pedido * 60) <= cicloDe(t) / 2, `${t.id} ${pedido} min`)
    }
  }
})
