import assert from 'node:assert/strict'
import test from 'node:test'
import { compassosDe, eventosDoPasso, FAIXAS, parteDe, TEMA_DA_AREA, type Faixa, type TemaMusical } from '../src/dados/musicas.ts'

const TEMAS = Object.keys(FAIXAS) as TemaMusical[]
const ANIMADOS: TemaMusical[] = ['academia', 'calistenia', 'cardio']
const BATIDA = ['bumbo', 'palma', 'caixa', 'chimbal', 'aberto']
const todas = TEMAS.flatMap((tema) => FAIXAS[tema].map((f) => [tema, f] as const))

const tudoDe = (f: Faixa, compassos = compassosDe(f)) => Array.from({ length: compassos * 16 }, (_, passo) => eventosDoPasso(f, passo)).flat()

test('cada tema de treino tem cinco músicas, com nomes diferentes', () => {
  for (const tema of Object.values(TEMA_DA_AREA)) assert.ok(TEMAS.includes(tema))
  for (const tema of TEMAS) {
    assert.ok(FAIXAS[tema].length >= 5, tema)
    assert.equal(new Set(FAIXAS[tema].map((f) => f.nome)).size, FAIXAS[tema].length)
  }
})

test('todo desenho de bateria, baixo e melodia tem os 16 passos do compasso', () => {
  for (const [, f] of todas) {
    for (const padrao of [f.bumbo, f.palma, f.caixa, f.chimbal, f.baixo, f.ritmo, ...f.melodia]) {
      if (padrao !== undefined) assert.equal(padrao.length, 16, `${f.nome}: ${padrao}`)
    }
  }
})

test('as músicas de força e corrida são animadas; as de yoga e respiração, calmas', () => {
  for (const [tema, f] of todas) {
    if (ANIMADOS.includes(tema)) assert.ok(f.bpm >= 120 && !f.calma && f.bumbo, `${f.nome}: ${f.bpm}`)
    else assert.ok(f.bpm <= 90 && f.calma, `${f.nome}: ${f.bpm}`)
  }
  // Respiração não tem batida nenhuma.
  for (const f of FAIXAS.respiracao) assert.ok(!tudoDe(f).some((e) => BATIDA.includes(e.som)), f.nome)
})

test('toda faixa soa do começo ao fim, em notas que o ouvido alcança, por uns três minutos', () => {
  for (const [, f] of todas) {
    const minutos = (compassosDe(f) * 240) / f.bpm / 60
    assert.ok(minutos > 1.9 && minutos < 4.5, `${f.nome}: ${minutos.toFixed(1)} min`)
    const eventos = tudoDe(f)
    assert.ok(eventos.length > compassosDe(f), f.nome)
    for (const e of eventos) {
      for (const n of e.notas ?? []) assert.ok(Number.isInteger(n) && n >= 24 && n <= 100, `${f.nome}: ${e.som} ${n}`)
      assert.ok(e.passos === undefined || (e.passos >= 1 && e.passos <= 16), `${f.nome}: ${e.som} ${e.passos}`)
      assert.ok(e.forca === undefined || (e.forca > 0 && e.forca <= 1))
    }
  }
})

test('a faixa animada faz uma pausa sem batida e volta com o prato', () => {
  const f = FAIXAS.academia[0]
  const no = (compasso: number) => Array.from({ length: 16 }, (_, p) => eventosDoPasso(f, compasso * 16 + p)).flat()
  assert.equal(parteDe(f, 17), 'pausa')
  assert.ok(!no(17).some((e) => BATIDA.includes(e.som) || e.som === 'baixo'))
  assert.ok(no(19).some((e) => e.som === 'subida'))
  assert.ok(no(20).some((e) => e.som === 'prato'))
  assert.ok(no(20).some((e) => e.som === 'bumbo'))
})
