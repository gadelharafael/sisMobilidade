import assert from 'node:assert/strict'
import test from 'node:test'
import { EXERCICIOS_ACADEMIA } from '../src/dados/academia.ts'
import { duracaoDe, roteiroDe } from '../src/dados/cardio.ts'
import {
  CALISTENIA,
  cardioDe,
  DO_MOVIMENTO,
  DURACOES,
  fichaDe,
  FOCOS_ACADEMIA,
  FOCOS_CALISTENIA,
  metDe,
  planoDeUm,
  planoDoAvulso,
  PLANOS,
  respiracaoDe,
  type Pedido,
} from '../src/dados/gerador.ts'
import { EXERCICIOS } from '../src/dados/exercicios.ts'
import { calorias, fcMaxima, imc, intensidadeIndicada, lerPerfil, poupar, resumoDoPerfil, zonaCardiaca, type Perfil } from '../src/dados/perfil.ts'
import { TECNICAS } from '../src/dados/respiracao.ts'
import { EXERCICIOS_TREINO, montarSessao, segundosDe, type Bloco, type IdExercicio } from '../src/dados/treinos.ts'

const ADULTO: Perfil = { idade: 42, peso: 85, altura: 178 }
const IDOSO: Perfil = { idade: 68, peso: 70, altura: 165 }
const PESADO: Perfil = { idade: 30, peso: 110, altura: 170 }
const PERFIS = [ADULTO, IDOSO, PESADO]
const INTENSIDADES = ['leve', 'moderada', 'forte'] as const

const todos = (focos: (string | undefined)[] = [undefined]) =>
  PERFIS.flatMap((perfil) => DURACOES.flatMap((minutos) => INTENSIDADES.flatMap((intensidade) => focos.map((foco): Pedido => ({ minutos, intensidade, perfil, foco })))))

const rotulo = (p: Pedido) => `${p.minutos} min ${p.intensidade} ${p.perfil.idade} anos ${p.foco ?? ''}`
const exercicios = (plano: Bloco[]) => plano.flatMap((b) => b.exercicios)

test('o perfil lê a altura em metros ou centímetros e recusa o que não faz sentido', () => {
  assert.deepEqual(lerPerfil('42', '85', '1,78'), ADULTO)
  assert.deepEqual(lerPerfil('42', '85,0', '178'), ADULTO)
  for (const [i, p, a] of [['', '85', '178'], ['42', '', '178'], ['42', '85', ''], ['5', '85', '178'], ['42', '500', '178'], ['42', '85', '3'], ['42,5', '85', '178']]) {
    assert.equal(lerPerfil(i, p, a), null, `${i}/${p}/${a}`)
  }
  assert.equal(Math.round(imc(ADULTO) * 10) / 10, 26.8)
  assert.equal(resumoDoPerfil(ADULTO), '42 anos · 85 kg · 1,78 m')
})

test('idade e peso decidem quem precisa poupar e a intensidade indicada', () => {
  assert.equal(poupar(ADULTO), false)
  assert.equal(poupar(IDOSO), true)
  assert.equal(poupar(PESADO), true)
  assert.equal(intensidadeIndicada(ADULTO), 'moderada')
  assert.equal(intensidadeIndicada(IDOSO), 'leve')
  assert.equal(intensidadeIndicada(PESADO), 'leve')
  assert.equal(fcMaxima(45), 177)
  assert.deepEqual(zonaCardiaca(45, 'leve'), [101, 112])
  assert.equal(calorias(5, 92, 30), 242)
})

test('coluna, calistenia e yoga duram o tempo pedido', () => {
  for (const [tipo, montar] of Object.entries(PLANOS)) {
    for (const p of todos(tipo === 'calistenia' ? FOCOS_CALISTENIA.map((f) => f.id) : undefined)) {
      const plano = montar(p)
      const minutos = segundosDe(montarSessao(plano)) / 60
      assert.ok(Math.abs(minutos - p.minutos) <= 2.5, `${tipo} ${rotulo(p)}: ${minutos.toFixed(1)}`)
      for (const id of exercicios(plano)) assert.ok(EXERCICIOS_TREINO[id], id)
      for (const b of plano) {
        assert.ok(b.nome.length <= 22 && b.ritmo.length <= 30, `${b.nome} · ${b.ritmo}`)
        assert.ok(b.trabalho >= 20 && b.voltas >= 1, `${tipo} ${rotulo(p)} ${b.nome}: ${b.trabalho}s x${b.voltas}`)
      }
    }
  }
})

test('quem precisa poupar e a intensidade leve não recebem movimento pesado para as articulações', () => {
  const fora: IdExercicio[] = ['agachamento', 'agachamentoElastico', 'afundo', 'joelhoAlto', 'polichinelo', 'cachorro', 'flexaoFechada']
  for (const montar of Object.values(PLANOS)) {
    for (const p of todos(FOCOS_CALISTENIA.map((f) => f.id)).filter((p) => p.intensidade === 'leve' || poupar(p.perfil))) {
      for (const id of exercicios(montar(p))) assert.ok(!fora.includes(id), `${rotulo(p)}: ${id}`)
    }
  }
})

test('toda calistenia protege a lombar com um bloco de core, e não há repetidos no bloco', () => {
  for (const p of todos(FOCOS_CALISTENIA.map((f) => f.id))) {
    const plano = PLANOS.calistenia(p)
    assert.ok(plano.some((b) => b.id === 'core'), rotulo(p))
    for (const b of plano) assert.equal(new Set(b.exercicios).size, b.exercicios.length, `${rotulo(p)} ${b.nome}`)
  }
  for (const foco of FOCOS_CALISTENIA) assert.ok(CALISTENIA[foco.id], foco.id)
})

test('a ficha montada não carrega a lombar e dura perto do tempo pedido', () => {
  for (const p of todos(FOCOS_ACADEMIA.map((f) => f.id))) {
    const { ficha, aquecimento, minutos } = fichaDe(p)
    assert.ok(Math.abs(minutos - p.minutos) <= 4, `${rotulo(p)}: ${minutos}`)
    assert.ok(Math.abs(segundosDe(montarSessao(aquecimento)) / 60 - (p.minutos / 15 + 2)) <= 1.5, rotulo(p))
    assert.ok(ficha.nome.length <= 22, ficha.nome)
    assert.equal(new Set(ficha.itens.map((i) => i.exercicio)).size, ficha.itens.length, rotulo(p))
    for (const item of ficha.itens) {
      const e = EXERCICIOS_ACADEMIA.find((x) => x.id === item.exercicio)
      assert.ok(e, item.exercicio)
      assert.ok(!e.lombar, `${rotulo(p)}: ${item.exercicio} carrega a lombar`)
      assert.ok(item.series >= 2 && item.series <= 4, `${item.exercicio}: ${item.series}`)
    }
  }
  assert.ok(fichaDe({ minutos: 45, intensidade: 'moderada', perfil: IDOSO }).ficha.itens.every((i) => i.series <= 3))
})

test('corrida e bike somam exatamente o tempo, com frases que cabem em uma linha', () => {
  for (const modalidade of ['corrida', 'bike'] as const) {
    for (const p of todos()) {
      const t = cardioDe(modalidade, p)
      assert.equal(duracaoDe(t), p.minutos * 60, `${modalidade} ${rotulo(p)}`)
      assert.ok(t.trechos.every((x) => x.segundos >= 30 && x.nome.length <= 24), `${modalidade} ${rotulo(p)}`)
      assert.ok(t.nome.length <= 30, t.nome)
      for (const linha of roteiroDe(t)) assert.ok(linha.length <= 40, linha)
    }
  }
  assert.match(cardioDe('corrida', { minutos: 30, intensidade: 'moderada', perfil: PESADO }).nome, /Caminhada/)
})

test('a respiração soma o tempo pedido e poupa do ar preso quem tem 60 anos ou mais', () => {
  for (const p of todos()) {
    const passos = respiracaoDe(p)
    assert.equal(passos.reduce((t, x) => t + x.minutos, 0), p.minutos, rotulo(p))
    for (const passo of passos) assert.ok(TECNICAS.some((t) => t.id === passo.tecnica) && passo.minutos >= 3, passo.tecnica)
    if (p.perfil.idade >= 60) assert.ok(passos.every((x) => x.tecnica !== 'quadrada'), rotulo(p))
  }
})

test('um exercício sozinho vira um minuto de análise; os da biblioteca usam a dose deles', () => {
  assert.equal(Math.round(segundosDe(montarSessao(planoDeUm('flexao'))) / 60), 1)
  for (const e of EXERCICIOS) {
    assert.ok(DO_MOVIMENTO[e.movimento], e.movimento)
    const plano = planoDoAvulso(e)
    assert.equal(plano[0].voltas, e.series)
    assert.equal(EXERCICIOS_TREINO[plano[0].exercicios[0]].movimento, e.movimento)
  }
  assert.ok(metDe('corrida', { minutos: 30, intensidade: 'forte', perfil: PESADO }) < metDe('corrida', { minutos: 30, intensidade: 'forte', perfil: ADULTO }))
})
