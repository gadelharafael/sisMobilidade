import assert from 'node:assert/strict'
import test from 'node:test'
import {
  achar,
  ajustes,
  avancarRaioX,
  exercicioDe,
  medirFrente,
  medirLado,
  notaDe,
  novaCaptura,
  sugeridos,
  type Captura,
} from '../src/analise/postura.ts'
import { DO_MOVIMENTO } from '../src/dados/gerador.ts'
import { MOVIMENTOS } from '../src/dados/movimentos.ts'
import { lerCorpo, P, type Corpo, type Marco } from '../src/pose/geometria.ts'

const W = 480
const H = 640
type Pontos = Partial<Record<keyof typeof P, [number, number, number?]>>

function corpo(pontos: Pontos): Corpo {
  const lista: Marco[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  for (const [nome, [x, y, v = 0.99]] of Object.entries(pontos) as [keyof typeof P, [number, number, number?]][]) {
    lista[P[nome]] = { x: x / W, y: y / H, visibility: v }
  }
  return lerCorpo(lista, W, H)
}

// De frente para a câmera, o lado esquerdo da pessoa aparece à direita da imagem.
const DE_FRENTE: Pontos = {
  nariz: [240, 140],
  orelhaE: [260, 138],
  orelhaD: [220, 138],
  ombroE: [290, 208],
  ombroD: [190, 208],
  quadrilE: [268, 340],
  quadrilD: [212, 340],
  joelhoE: [270, 458],
  joelhoD: [210, 458],
  tornozeloE: [272, 572],
  tornozeloD: [208, 572],
}

/** De perfil; `olhando` = 1 para a direita da imagem, -1 para a esquerda. */
function deLado(cabeca = 0, olhando = 1, tronco = 0): Pontos {
  const x = (desvio: number) => 240 + desvio * olhando
  const pontos: Pontos = {
    nariz: [x(cabeca + tronco + 30), 140],
    orelhaE: [x(cabeca + tronco), 138],
    ombroE: [x(tronco), 208],
    quadrilE: [x(0), 340],
    joelhoE: [x(0), 458],
    tornozeloE: [x(0), 572],
  }
  // O lado de trás existe para o modelo, mas quase não aparece.
  for (const parte of ['orelha', 'ombro', 'quadril', 'joelho', 'tornozelo'] as const) {
    const [px, py] = pontos[`${parte}E`]!
    pontos[`${parte}D`] = [px + 2, py, 0.2]
  }
  return pontos
}

const perto = (valor: number, esperado: number, folga = 1) => assert.ok(Math.abs(valor - esperado) <= folga, `${valor} ≠ ${esperado}`)

test('de frente, alinhado, não acusa nada', () => {
  const m = medirFrente(corpo(DE_FRENTE))
  for (const [nome, valor] of Object.entries(m)) assert.ok(Math.abs(valor) < 2, `${nome} = ${valor}`)
})

test('ombro direito mais alto e joelhos para dentro aparecem com o lado certo', () => {
  const torto = corpo({ ...DE_FRENTE, ombroD: [190, 196], joelhoE: [252, 458], joelhoD: [228, 458] })
  const m = medirFrente(torto)
  perto(m.ombros, 6.8)
  assert.ok(m.joelhos > 12, String(m.joelhos))
  const fora = medirFrente(corpo({ ...DE_FRENTE, joelhoE: [290, 458], joelhoD: [190, 458] }))
  assert.ok(fora.joelhos < -12, String(fora.joelhos))
})

test('cabeça à frente vale para quem olha à esquerda ou à direita', () => {
  for (const olhando of [1, -1]) {
    const m = medirLado(corpo(deLado(26, olhando)))
    perto(m.cabecaFrente, 20.4)
    perto(m.troncoFrente, 0)
    perto(m.quadrilFrente, 0)
    assert.equal(m.joelhoTravado, 0)
  }
  perto(medirLado(corpo(deLado(0, -1, 30))).troncoFrente, 12.8)
})

test('quadril à frente e joelho travado', () => {
  const pontos = deLado()
  pontos.quadrilE = [272, 340]
  pontos.joelhoE = [228, 458]
  const m = medirLado(corpo(pontos))
  assert.ok(m.quadrilFrente > 8, String(m.quadrilFrente))
  assert.ok(m.joelhoTravado > 10, String(m.joelhoTravado))
})

test('achados, nota e exercícios com vídeo', () => {
  const reto = { cabeca: 0, ombros: 0, quadris: 0, tronco: 0, joelhos: 0, cabecaFrente: -4, troncoFrente: 1, quadrilFrente: 0, joelhoTravado: 0 }
  assert.equal(notaDe(achar(reto)), 10)
  assert.equal(sugeridos(achar(reto)).length, 3)

  const lista = achar({ ...reto, cabecaFrente: 25, ombros: -3, quadrilFrente: 9 })
  assert.deepEqual(
    ajustes(lista).map((a) => [a.nome, a.nivel]),
    [['Cabeça à frente', 'forte'], ['Quadril empurrado à frente', 'forte'], ['Ombro esquerdo mais alto', 'leve']],
  )
  assert.equal(notaDe(lista), 5)
  assert.deepEqual(sugeridos(lista).map((e) => e.movimento), ['abertura', 'flexor', 'inclinacao'])
  for (const a of achar({ ...reto, cabeca: 9, ombros: 9, quadris: 9, tronco: 9, joelhos: -20, cabecaFrente: 30, troncoFrente: -20, quadrilFrente: -9, joelhoTravado: 20 })) {
    assert.ok(a.nome.length <= 30, a.nome)
    for (const m of a.movimentos) {
      assert.ok(MOVIMENTOS[m], m)
      assert.ok(exercicioDe(m).nome.length <= 16, exercicioDe(m).nome)
      // Todo exercício sugerido abre no personal, com a câmera.
      assert.ok(DO_MOVIMENTO[m], m)
    }
  }
})

/** Roda a captura com o mesmo corpo, quadro a quadro, por `ms` milissegundos. */
function manter(estado: Captura, c: Corpo | null, de: number, ms: number) {
  let s = estado
  for (let t = de; t <= de + ms; t += 50) s = avancarRaioX(s, c, t)
  return s
}

test('captura: parado de frente, depois de lado', () => {
  let s = manter(novaCaptura(), corpo(DE_FRENTE), 0, 2000)
  assert.equal(s.fase, 'frente')
  assert.equal(s.contagem, 2)
  s = manter(s, corpo(DE_FRENTE), 2050, 2000)
  assert.equal(s.fase, 'lado')
  assert.ok(s.frente)

  s = manter(s, corpo(DE_FRENTE), 4100, 5000)
  assert.equal(s.fase, 'lado')
  assert.equal(s.aviso, 'de-lado')

  s = manter(s, corpo(deLado(26)), 10000, 4000)
  assert.equal(s.fase, 'fim')
  perto(s.lado!.cabecaFrente, 20.4)
})

test('captura: quem se mexe ou sai do quadro recomeça a contagem', () => {
  let s = manter(novaCaptura(), corpo(DE_FRENTE), 0, 3000)
  const andou = Object.fromEntries(Object.entries(DE_FRENTE).map(([nome, [x, y]]) => [nome, [x + 30, y]])) as Pontos
  s = avancarRaioX(s, corpo(andou), 3050)
  assert.equal(s.aviso, 'parado')
  assert.equal(s.contagem, null)
  const semPes: Pontos = { ...DE_FRENTE, tornozeloE: [272, 572, 0.1] }
  assert.equal(avancarRaioX(s, corpo(semPes), 3100).aviso, 'corpo')
  assert.equal(avancarRaioX(s, null, 3150).aviso, 'corpo')
})
