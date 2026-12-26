import assert from 'node:assert/strict'
import test from 'node:test'
import { DURACOES, GRUPOS_ANALISE, PLANOS } from '../src/dados/gerador.ts'
import { cicloDe, ciclosEm, faseEm, TECNICAS } from '../src/dados/respiracao.ts'
import { EXERCICIOS_TREINO, exercicio, type IdExercicio } from '../src/dados/treinos.ts'

test('nas posturas de um lado por vez há pelo menos 30 segundos para cada lado', () => {
  for (const idade of [30, 70]) {
    for (const minutos of DURACOES) {
      for (const intensidade of ['leve', 'moderada', 'forte'] as const) {
        for (const bloco of PLANOS.yoga({ minutos, intensidade, perfil: { idade, peso: 70, altura: 170 } })) {
          for (const id of bloco.exercicios) {
            if (exercicio(id).porLado) assert.ok(bloco.trabalho / 2 >= 30, `${minutos} ${intensidade} ${idade}: ${id} ${bloco.trabalho}`)
          }
        }
      }
    }
  }
})

test('as listas da análise cobrem todos os exercícios', () => {
  const listados = new Set<IdExercicio>(Object.values(GRUPOS_ANALISE).flat())
  for (const id of Object.keys(EXERCICIOS_TREINO)) assert.ok(listados.has(id as IdExercicio), `${id} fora da análise`)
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
