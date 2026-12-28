import assert from 'node:assert/strict'
import test from 'node:test'
import { EXERCICIOS_ACADEMIA } from '../src/dados/academia.ts'
import { DURACOES } from '../src/dados/gerador.ts'
import type { Perfil } from '../src/dados/perfil.ts'
import {
  correcoesDe,
  dataLocal,
  DIAS_POR_SEMANA,
  diasDaSemana,
  FOCOS,
  LOCAIS,
  mesDaSerie,
  nomeDoMes,
  OBJETIVOS,
  preferenciasPadrao,
  serieDoMes,
  type DiaDaSerie,
  type Preferencias,
} from '../src/dados/plano.ts'
import type { IdExercicio } from '../src/dados/treinos.ts'

const ADULTO: Perfil = { idade: 40, peso: 82, altura: 175 }
const IDOSO: Perfil = { idade: 68, peso: 70, altura: 165 }
const PESADO: Perfil = { idade: 30, peso: 115, altura: 170 }
const PERFIS = [ADULTO, IDOSO, PESADO]
const MESES = Array.from({ length: 25 }, (_, i) => `${2027 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`)
const CORRECOES: IdExercicio[] = ['abertura', 'remadaElastico', 'inclinacao', 'gatoCamelo', 'pranchaLateral', 'arvore']

const PREFERENCIAS: Preferencias[] = OBJETIVOS.flatMap(({ id: objetivo }) =>
  DIAS_POR_SEMANA.flatMap((dias) => DURACOES.flatMap((minutos) => LOCAIS.map(({ id: local }) => ({ objetivo, dias, minutos, local })))),
)

const exerciciosDe = (d: DiaDaSerie): string[] =>
  d.tipo === 'blocos' ? d.plano.flatMap((b) => b.exercicios) : [...d.aquecimento.flatMap((b) => b.exercicios), ...d.ficha.itens.map((i) => i.exercicio)]
const assinatura = (d: DiaDaSerie) => [...new Set(exerciciosDe(d))].sort().join(' ')
const principais = (d: DiaDaSerie): string[] =>
  d.tipo === 'ficha' ? d.ficha.itens.map((i) => i.exercicio) : d.plano.filter((b) => b.id === 'musculo').flatMap((b) => b.exercicios)
const rotulo = (p: Perfil, pref: Preferencias, mes: string, d: DiaDaSerie) =>
  `${p.idade} anos ${p.peso} kg, ${pref.local} ${pref.dias} dias ${pref.minutos} min ${pref.objetivo}, ${mes}, ${d.nome}`

test('cada dia da semana tem uma grade diferente, com o corpo todo trabalhado', () => {
  for (const perfil of PERFIS) {
    for (const pref of PREFERENCIAS) {
      const semana = serieDoMes('2027-01', perfil, pref)
      assert.equal(semana.length, 7)
      const grades = semana.map(assinatura)
      assert.equal(new Set(grades).size, 7, `grades repetidas: ${rotulo(perfil, pref, '2027-01', semana[0])}`)
      for (const d of semana) {
        const lista = d.tipo === 'blocos' ? d.plano : d.aquecimento
        for (const b of lista) assert.equal(new Set(b.exercicios).size, b.exercicios.length, `repetido no bloco: ${rotulo(perfil, pref, '2027-01', d)}`)
      }
      assert.equal(semana.filter((d) => !d.leve).length, pref.dias === 3 ? 3 : pref.dias === 4 ? 4 : pref.dias === 5 ? 5 : 6)
    }
  }
})

test('a semana de cinco ou seis dias passa por pernas, glúteos, peito, costas, ombros e braços', () => {
  const grupos: Record<string, IdExercicio[]> = {
    pernas: ['agachamentoElastico', 'afundo', 'agachamento', 'panturrilha', 'sentarLevantar', 'passoElastico', 'degrau'],
    gluteos: ['ponteElastico', 'bomDia', 'ponte'],
    peito: ['flexao', 'empurrar', 'crucifixo'],
    costas: ['remadaElastico', 'puxada', 'abertura'],
    ombros: ['desenvolvimento', 'elevacaoLateral'],
    biceps: ['rosca', 'roscaMartelo'],
    triceps: ['tricepsPorta', 'tricepsFrances', 'flexaoFechada'],
  }
  for (const dias of [5, 6] as const) {
    for (const mes of MESES) {
      const semana = serieDoMes(mes, ADULTO, { objetivo: 'forca', dias, minutos: 30, local: 'casa' })
      const feitos = new Set(semana.flatMap(principais))
      for (const [grupo, ids] of Object.entries(grupos)) assert.ok(ids.some((id) => feitos.has(id)), `${grupo} fora de ${mes} com ${dias} dias`)
    }
  }
})

test('a série é a mesma o mês inteiro e muda no mês seguinte', () => {
  for (const local of ['casa', 'academia'] as const) {
    const pref: Preferencias = { objetivo: 'forca', dias: 5, minutos: 30, local }
    for (let i = 0; i + 1 < MESES.length; i++) {
      const agora = serieDoMes(MESES[i], ADULTO, pref)
      assert.deepEqual(serieDoMes(MESES[i], ADULTO, pref), agora)
      const depois = serieDoMes(MESES[i + 1], ADULTO, pref)
      const mudaram = agora.filter((d, n) => !d.leve && principais(d).join() !== principais(depois[n]).join()).length
      assert.ok(mudaram >= 3, `${MESES[i]} → ${MESES[i + 1]} (${local}): só ${mudaram} dias mudaram`)
    }
  }
})

test('cada dia dura o que foi pedido; os de descanso, uns 15 minutos', () => {
  for (const perfil of PERFIS) {
    for (const pref of PREFERENCIAS) {
      for (const correcoes of [[], CORRECOES]) {
        for (const mes of ['2027-01', '2027-07']) {
          for (const d of serieDoMes(mes, perfil, pref, correcoes)) {
            const alvo = d.leve ? 15 : pref.minutos
            const folga = d.leve ? 3 : 2.5
            assert.ok(Math.abs(d.minutos - alvo) <= folga, `${d.minutos} min: ${rotulo(perfil, pref, mes, d)}`)
          }
        }
      }
    }
  }
})

test('quem precisa poupar não recebe salto, agachamento livre nem os aparelhos que exigem demais', () => {
  const evitar = new Set(['agachamento', 'agachamentoElastico', 'afundo', 'flexaoFechada', 'cachorro', 'joelhoAlto', 'polichinelo', 'barra-fixa', 'mergulho', 'bulgaro', 'agachamento-sumo', 'supino-fechado', 'triceps-testa', 'triangulo', 'esfinge'])
  for (const perfil of [IDOSO, PESADO]) {
    for (const pref of PREFERENCIAS) {
      for (const mes of MESES.slice(0, 6)) {
        for (const d of serieDoMes(mes, perfil, pref, CORRECOES)) {
          const achados = exerciciosDe(d).filter((id) => evitar.has(id))
          assert.deepEqual(achados, [], rotulo(perfil, pref, mes, d))
        }
      }
    }
  }
})

test('nenhuma ficha da série leva exercício que carrega a lombar', () => {
  const lombar = new Set(EXERCICIOS_ACADEMIA.filter((e) => e.lombar).map((e) => e.id))
  for (const perfil of PERFIS) {
    for (const mes of MESES) {
      for (const dias of DIAS_POR_SEMANA) {
        for (const d of serieDoMes(mes, perfil, { objetivo: 'forca', dias, minutos: 45, local: 'academia' })) {
          if (d.tipo !== 'ficha') continue
          assert.ok(d.ficha.itens.length >= 3, `ficha curta em ${mes}: ${d.nome}`)
          for (const item of d.ficha.itens) {
            assert.ok(!lombar.has(item.exercicio), `${item.exercicio} em ${mes}`)
            assert.ok(EXERCICIOS_ACADEMIA.some((e) => e.id === item.exercicio), item.exercicio)
          }
          assert.equal(new Set(d.ficha.itens.map((i) => i.exercicio)).size, d.ficha.itens.length, `ficha com repetido: ${d.nome}`)
        }
      }
    }
  }
})

test('o que a avaliação pede entra em todos os dias de treino', () => {
  const pref: Preferencias = { objetivo: 'postura', dias: 5, minutos: 30, local: 'casa' }
  const sem = serieDoMes('2027-01', ADULTO, pref)
  const com = serieDoMes('2027-01', ADULTO, pref, CORRECOES)
  assert.ok(sem.every((d) => d.tipo !== 'blocos' || d.plano.every((b) => b.id !== 'correcao')))
  for (const d of com.filter((d) => !d.leve)) {
    assert.ok(d.tipo === 'blocos')
    const correcao = d.plano.find((b) => b.id === 'correcao')
    assert.ok(correcao, d.nome)
    assert.ok(correcao.exercicios.length >= 2)
    for (const id of correcao.exercicios) assert.ok(CORRECOES.includes(id), id)
  }
  // Na academia, a correção vem antes da ficha.
  const naAcademia = serieDoMes('2027-01', ADULTO, { ...pref, local: 'academia' }, CORRECOES)
  for (const d of naAcademia.filter((d) => d.tipo === 'ficha')) {
    assert.ok(d.tipo === 'ficha' && d.aquecimento.some((b) => b.id === 'correcao'), d.nome)
  }
})

test('as correções saem das avaliações mais novas', () => {
  const vazio = { raiox: [], testes: [], sensores: [] }
  assert.deepEqual(correcoesDe(vazio), { exercicios: [], origem: [] })

  const desigual = { id: 't', data: '2027-01-05T10:00:00.000Z', esquerda: 45, direita: 25, ombros: 0, quadris: 0 }
  assert.deepEqual(correcoesDe({ ...vazio, testes: [desigual] }), { exercicios: ['inclinacao', 'gatoCamelo', 'pranchaLateral'], origem: ['simetria'] })
  // O teste mais novo equilibrado encerra o pedido.
  const igual = { ...desigual, id: 'u', direita: 44 }
  assert.deepEqual(correcoesDe({ ...vazio, testes: [desigual, igual] }), { exercicios: [], origem: [] })

  const sensores = [
    { id: 'a', data: '2027-01-05T10:00:00.000Z', tipo: 'equilibrio' as const, direita: 2.4, esquerda: 1.2 },
    { id: 'b', data: '2027-01-05T10:00:00.000Z', tipo: 'caminhada' as const, assimetria: 18 },
  ]
  assert.deepEqual(correcoesDe({ ...vazio, sensores }), { exercicios: ['arvore', 'panturrilha', 'ponte', 'perdigueiro'], origem: ['teste D×E', 'caminhada'] })

  // Raio-X: o que a foto achou vira movimento.
  const raiox = {
    id: 'r',
    data: '2027-01-05T10:00:00.000Z',
    nota: 7,
    medidas: { ombros: 4, quadril: 0, tronco: 0, cabecaLado: 0, cabeca: 62, ombroFrente: 0, inclinacao: 0, joelho: 0 },
  }
  const doRaio = correcoesDe({ ...vazio, raiox: [raiox] })
  assert.deepEqual(doRaio.origem, ['raio-X'])
  assert.ok(doRaio.exercicios.length >= 2)
})

test('a semana vai de segunda a domingo e a série muda na primeira segunda do mês', () => {
  for (const hoje of [new Date(2026, 11, 28, 9), new Date(2027, 0, 3, 23, 30)]) {
    const dias = diasDaSemana(hoje)
    assert.deepEqual(dias.map(dataLocal), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    assert.equal(mesDaSerie(dias), '2026-12')
    assert.equal(mesDaSerie(diasDaSemana(hoje, 1)), '2027-01')
    assert.equal(dataLocal(diasDaSemana(hoje, -1)[0]), '2026-12-21')
  }
  assert.equal(nomeDoMes('2027-01'), 'janeiro')
})

test('sem escolha, são cinco dias de 30 minutos em casa', () => {
  assert.deepEqual(preferenciasPadrao(ADULTO), { objetivo: 'forca', dias: 5, minutos: 30, local: 'casa' })
  assert.equal(preferenciasPadrao(PESADO).objetivo, 'emagrecer')
})

test('os nomes da série cabem em uma linha', () => {
  for (const { nome } of Object.values(FOCOS)) assert.ok(nome.length <= 22, nome)
  for (const local of ['casa', 'academia'] as const) {
    for (const d of serieDoMes('2027-03', ADULTO, { objetivo: 'postura', dias: 6, minutos: 45, local }, CORRECOES)) {
      for (const b of d.tipo === 'blocos' ? d.plano : d.aquecimento) {
        assert.ok(b.nome.length <= 22, b.nome)
        assert.ok(b.ritmo.length <= 30, b.ritmo)
      }
    }
  }
})
