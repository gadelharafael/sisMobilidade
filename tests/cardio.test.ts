import assert from 'node:assert/strict'
import test from 'node:test'
import { avaliarTecnica, coletar, novaColeta, oQueFalta, topos } from '../src/analise/cardio.ts'
import { andar, metrosEntre, novoPercurso, pausarPercurso, quilometros, reduzir, ritmo, soTrajetosRecentes, velocidade, type Posicao, type Trajeto, type Trilha } from '../src/analise/percurso.ts'
import { EXERCICIOS_ACADEMIA } from '../src/dados/academia.ts'
import { duracaoDe, duracaoFalada, NIVEIS, roteiroDe, TREINOS_CARDIO, trechoEm } from '../src/dados/cardio.ts'
import { FICHAS } from '../src/dados/fichas.ts'
import { desenhoDe, estiloDoMapa, limitesDe, linhasDe } from '../src/dados/mapa.ts'
import { lerCorpo, P, type Corpo, type Marco } from '../src/pose/geometria.ts'

type Ponto = [number, number]
const W = 1280
const H = 720
const rad = (g: number) => (g * Math.PI) / 180

/** De lado: os dois lados quase no mesmo lugar, o de trás com um pouco menos de visibilidade. */
function deLado(pontos: { nariz: Ponto; ombro: Ponto; cotovelo: Ponto; punho: Ponto; quadril: Ponto; joelho: [Ponto, Ponto]; pe: [Ponto, Ponto] }): Corpo {
  const lista: Marco[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  const por = (nome: keyof typeof P, [x, y]: Ponto, v: number) => (lista[P[nome]] = { x: x / W, y: y / H, visibility: v })
  por('nariz', pontos.nariz, 0.9)
  for (const [i, l] of (['E', 'D'] as const).entries()) {
    const v = i ? 0.7 : 0.99
    por(`ombro${l}`, pontos.ombro, v)
    por(`cotovelo${l}`, pontos.cotovelo, v)
    por(`punho${l}`, pontos.punho, v)
    por(`quadril${l}`, pontos.quadril, v)
    por(`joelho${l}`, pontos.joelho[i], v)
    por(`tornozelo${l}`, pontos.pe[i], v)
  }
  return lerCorpo(lista, W, H)
}

/** Corredor de perfil, indo para a direita. `alcance` é quanto o pé toca à frente do quadril. */
function corredor(t: number, { cadencia = 170, inclinacao = 6, pulo = 12, alcance = 70, joelho = 20, cotovelo = 90 } = {}): Corpo {
  const passo = (cadencia / 60) * t
  const quadril: Ponto = [640, 360 - pulo * Math.cos(2 * Math.PI * passo)]
  const ombro: Ponto = [quadril[0] + 160 * Math.sin(rad(inclinacao)), quadril[1] - 160 * Math.cos(rad(inclinacao))]
  const chao = 640
  const pes = [0, Math.PI].map((fase): Ponto => {
    // Metade do ciclo no chão (indo para trás), metade no ar (voltando à frente).
    const a = (Math.PI * passo + fase) % (2 * Math.PI)
    const noAr = a > Math.PI
    return [quadril[0] + alcance * Math.cos(a), chao - (noAr ? 90 * Math.sin(a - Math.PI) : 0)]
  }) as [Ponto, Ponto]
  const joelhos = pes.map(([x, y]): Ponto => [(quadril[0] + x) / 2 + joelho, (quadril[1] + y) / 2]) as [Ponto, Ponto]
  const c: Ponto = [ombro[0], ombro[1] + 80]
  const dobra = rad(180 - cotovelo)
  return deLado({
    nariz: [ombro[0] + 30, ombro[1] - 50],
    ombro,
    cotovelo: c,
    punho: [c[0] + 70 * Math.sin(dobra), c[1] + 70 * Math.cos(dobra)],
    quadril,
    joelho: joelhos,
    pe: pes,
  })
}

/** Ciclista de perfil: o joelho vai de `dobrado` a `esticado` a cada volta. */
function ciclista(t: number, { rpm = 80, esticado = 144, dobrado = 75, balanco = 0 } = {}): Corpo {
  const fase = Math.cos(2 * Math.PI * (rpm / 60) * t)
  const angulo = (esticado + dobrado) / 2 + ((esticado - dobrado) / 2) * fase
  const quadril: Ponto = [500, 300 + balanco * fase]
  const joelho: Ponto = [quadril[0] + 150 * Math.cos(rad(30)), quadril[1] + 150 * Math.sin(rad(30))]
  const pe: Ponto = [joelho[0] + 150 * Math.cos(rad(210 - angulo)), joelho[1] + 150 * Math.sin(rad(210 - angulo))]
  const ombro: Ponto = [quadril[0] + 160 * Math.sin(rad(45)), quadril[1] - 160 * Math.cos(rad(45))]
  return deLado({
    nariz: [ombro[0] + 40, ombro[1] - 30],
    ombro,
    cotovelo: [ombro[0] + 70, ombro[1] + 60],
    punho: [ombro[0] + 140, ombro[1] + 90],
    quadril,
    joelho: [joelho, joelho],
    pe: [pe, pe],
  })
}

function coleta(f: (t: number) => Corpo, segundos = 12, porSegundo = 20) {
  const c = novaColeta()
  for (let i = 0; i < segundos * porSegundo; i++) coletar(c, f(i / porSegundo), 1000 + (i * 1000) / porSegundo)
  return c
}
const conselhos = (t: ReturnType<typeof avaliarTecnica>) => t!.itens.flatMap((i) => (i.conselho ? [i.conselho] : []))

test('topos de um sinal que oscila, sem contar tremido', () => {
  assert.deepEqual(topos([0, 5, 10, 9.5, 10.2, 5, 0, 4, 12, 3], 2), [4, 8])
})

test('corrida boa: mede a cadência e não aponta nada', () => {
  const t = avaliarTecnica(coleta((s) => corredor(s)), 'corrida')!
  assert.ok(Math.abs(t.cadencia - 170) <= 8, `cadência ${t.cadencia}`)
  assert.deepEqual(conselhos(t), [])
  assert.equal(t.nota, 10)
  assert.deepEqual(t.itens.map((i) => i.nome), ['Cadência', 'Inclinação do tronco', 'Sobe e desce do quadril', 'Pisada', 'Cotovelos'])
})

test('corrida com problemas: passada lenta e longa, pulo, tronco e braços', () => {
  const ruim = { cadencia: 146, inclinacao: 22, pulo: 24, alcance: 170, joelho: 0, cotovelo: 160 }
  const t = avaliarTecnica(coleta((s) => corredor(s, ruim)), 'corrida')!
  assert.deepEqual(conselhos(t), [
    'Passos mais curtos e rápidos',
    'Deixe o tronco mais reto',
    'Pule menos: vá para a frente',
    'Pise mais perto do corpo',
    'Dobre os braços perto de 90°',
  ])
  assert.ok(Math.abs(t.cadencia - 146) <= 3, `cadência ${t.cadencia}`)
  assert.ok(t.nota <= 2, `nota ${t.nota}`)
})

test('caminhada é reconhecida e não cobra cadência de corrida', () => {
  const t = avaliarTecnica(coleta((s) => corredor(s, { cadencia: 110, pulo: 8 })), 'corrida')!
  assert.equal(t.itens[0].nome, 'Cadência (caminhada)')
  assert.deepEqual(conselhos(t), [])
})

test('bicicleta: selim certo, baixo e alto', () => {
  const certo = avaliarTecnica(coleta((s) => ciclista(s)), 'bike')!
  assert.ok(Math.abs(certo.cadencia - 80) <= 3, `cadência ${certo.cadencia}`)
  assert.deepEqual(conselhos(certo), [])
  assert.equal(certo.nota, 10)
  assert.equal(certo.itens[3].valor, '45° do chão')

  assert.deepEqual(conselhos(avaliarTecnica(coleta((s) => ciclista(s, { esticado: 125 })), 'bike')), ['Selim baixo: suba um pouco'])
  assert.deepEqual(conselhos(avaliarTecnica(coleta((s) => ciclista(s, { esticado: 164 })), 'bike')), ['Selim alto: baixe um pouco'])
})

test('bicicleta: quadril que balança e marcha pesada', () => {
  const t = avaliarTecnica(coleta((s) => ciclista(s, { balanco: 14, rpm: 50 })), 'bike')!
  assert.deepEqual(conselhos(t), ['Alivie a carga e gire mais', 'Quadril firme: baixe o selim'])
})

test('sem movimento, de frente ou fora da imagem: diz o que falta', () => {
  const parado = coleta(() => ciclista(0))
  assert.equal(avaliarTecnica(parado, 'bike'), null)
  assert.equal(oQueFalta(parado), 'Pouco movimento: filme mais')
  assert.equal(oQueFalta(novaColeta()), 'Mostre o corpo inteiro')

  const frente = novaColeta()
  const c = ciclista(0)
  c.ombroE = { ...c.ombroE, x: c.ombroE.x + 120 }
  coletar(frente, c, 1000)
  assert.equal(oQueFalta(frente), 'Filme de lado')
})

test('GPS: soma o caminho, ignora tremido, leitura ruim e salto', () => {
  const em = (metros: number, t: number, precisao = 8): Posicao => ({ lat: -10, lon: -48 + metros / 109_500, precisao, t: t * 1000 })
  assert.ok(Math.abs(metrosEntre(em(0, 0), em(100, 0)) - 100) < 1)

  const p = novoPercurso()
  andar(p, em(0, 0), 0)
  // Parado, o GPS balança poucos metros.
  for (let i = 1; i <= 20; i++) andar(p, em(i % 2 ? 3 : 0, i), i)
  assert.equal(p.metros, 0)
  andar(p, em(500, 21, 80), 21)
  assert.equal(p.metros, 0, 'leitura imprecisa não conta')

  let km: number | null = null
  for (let i = 1; i <= 101; i++) km = andar(p, em(i * 10, 21 + i * 4), i * 4) ?? km
  assert.ok(Math.abs(p.metros - 1010) < 15, `metros ${p.metros}`)
  assert.equal(km, 1)
  assert.equal(p.quilometros.length, 1)

  const antes = p.metros
  andar(p, em(3000, 430), 430)
  assert.equal(p.metros, antes, 'salto não conta')
})

test('GPS: o trajeto segue o caminho e marca cada quilômetro', () => {
  const em = (metros: number, t: number): Posicao => ({ lat: -10, lon: -48 + metros / 109_500, precisao: 8, t: t * 1000 })
  const p = novoPercurso()
  for (let i = 0; i <= 110; i++) andar(p, em(i * 10, i * 4), i * 4)
  assert.equal(p.trilha.length, 1)
  assert.equal(p.trilha[0].length, 111)
  assert.equal(p.marcos.length, 1)
  assert.deepEqual(p.marcos[0], p.trilha[0][100])

  // Parado no sinal por um minuto, a linha continua a mesma.
  for (let i = 1; i <= 60; i++) andar(p, em(1100, 440 + i), 440 + i)
  andar(p, em(1110, 504), 504)
  assert.equal(p.trilha.length, 1)

  // Tela apagada: volta longe minutos depois, e o mapa não risca a reta.
  andar(p, em(1500, 900), 900)
  assert.equal(p.trilha.length, 2)
  // Pausa e salto impossível também abrem outro trecho.
  pausarPercurso(p)
  andar(p, em(1600, 1000), 1000)
  andar(p, em(4000, 1002), 1002)
  assert.equal(p.trilha.length, 4)
})

test('trajeto guardado: menos pontos, só os mais novos', () => {
  const reta: Trilha = [Array.from({ length: 101 }, (_, i) => [-48 + (i * 3) / 109_500, -10] as [number, number]), [[-48, -10]]]
  const [curta, ...resto] = reduzir(reta)
  assert.equal(resto.length, 0, 'trecho de um ponto só não é linha')
  assert.ok(curta.length < 40 && curta.length > 20, `${curta.length} pontos`)
  assert.deepEqual([curta[0], curta.at(-1)], [reta[0][0], reta[0].at(-1)])

  const trajeto: Trajeto = { modalidade: 'corrida', trilha: [curta], marcos: [], metros: 300, segundos: 120, quilometros: [] }
  const treinos = Array.from({ length: 5 }, (_, i) => ({ id: i, trajeto: i === 1 ? undefined : trajeto }))
  assert.deepEqual(
    soTrajetosRecentes(treinos, 2).map((t) => !!t.trajeto),
    [false, false, false, true, true],
  )
  assert.equal(soTrajetosRecentes(treinos, 2).length, 5)
})

test('mapa: linhas, enquadramento e traçado sem internet', () => {
  const trilha: Trilha = [[[-48, -10], [-47.99, -10]], [[-47.98, -10]]]
  assert.equal(linhasDe(trilha).features.length, 1)
  assert.deepEqual(limitesDe(trilha)[0][0], -48)
  // Um ponto só ainda dá um quadro com uns cem metros.
  const [[oeste, sul], [leste, norte]] = limitesDe([[[-48, -10]]])
  assert.ok(leste - oeste > 0.0009 && norte - sul > 0.0009)
  const desenho = desenhoDe(trilha)
  assert.match(desenho.viewBox, /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/)
  assert.equal(desenho.linhas.length, 2)
  const estilo = estiloDoMapa()
  assert.ok(estilo.layers.some((c) => c.id === 'percurso'))
  assert.ok(estilo.sources.percurso.type === 'geojson' && estilo.sources.percurso.lineMetrics)
})

test('GPS: ritmo, velocidade e distância na escrita daqui', () => {
  assert.equal(ritmo(1000, 372), '6:12')
  assert.equal(ritmo(10, 372), null)
  assert.equal(velocidade(5000, 720), 25)
  assert.equal(quilometros(2350), '2,35')
})

test('treinos de cardio: trechos com tempo, textos em uma linha e ids únicos', () => {
  assert.equal(new Set(TREINOS_CARDIO.map((t) => t.id)).size, TREINOS_CARDIO.length)
  for (const t of TREINOS_CARDIO) {
    const minutos = t.trechos.reduce((s, x) => s + x.segundos, 0) / 60
    assert.equal(Math.round(minutos), Number(t.resumo.match(/^\d+/)![0]), `${t.nome}: ${minutos} min`)
    assert.ok(t.nome.length <= 24 && t.resumo.length <= 28, t.nome)
    for (const x of t.trechos) assert.ok(x.nome.length <= 24 && x.segundos >= 30 && NIVEIS[x.nivel], `${t.nome}: ${x.nome}`)
  }
  for (const m of ['corrida', 'bike'] as const) assert.ok(TREINOS_CARDIO.filter((t) => t.modalidade === m).length >= 4)
})

test('treinos de cardio: onde está no tempo, resumo e fala', () => {
  const caminhada = TREINOS_CARDIO.find((t) => t.id === 'caminhada-corrida')!
  assert.equal(duracaoDe(caminhada), 25 * 60)
  assert.deepEqual(trechoEm(caminhada, 0), { indice: 0, resta: 300, fim: 300 })
  assert.deepEqual(trechoEm(caminhada, 330), { indice: 1, resta: 30, fim: 360 })
  assert.equal(trechoEm(caminhada, 25 * 60), null)
  assert.deepEqual(roteiroDe(caminhada), ['Caminhe para aquecer · 5 min', '6 × (corrida 1 min + caminhada 1,5 min)', 'Caminhe para soltar · 5 min'])
  assert.deepEqual(roteiroDe(TREINOS_CARDIO.find((t) => t.id === 'tiros')!)[1], '10 × (tiro 30 s + trote 30 s)')
  for (const t of TREINOS_CARDIO) assert.ok(roteiroDe(t).every((l) => l.length <= 40), roteiroDe(t).join(' | '))
  assert.equal(duracaoFalada(90), '1 minuto e 30 segundos')
  assert.equal(duracaoFalada(30), '30 segundos')
  assert.equal(duracaoFalada(300), '5 minutos')
})

test('fichas: só exercícios do catálogo, com séries, meta e descanso', () => {
  const ids = new Set(EXERCICIOS_ACADEMIA.map((e) => e.id))
  assert.equal(new Set(FICHAS.map((f) => f.id)).size, FICHAS.length)
  for (const f of FICHAS) {
    assert.ok(f.nome.length <= 24 && f.resumo.length <= 34, f.nome)
    for (const i of f.itens) {
      assert.ok(ids.has(i.exercicio), `${f.id}: ${i.exercicio}`)
      assert.ok(i.series >= 2 && i.descanso >= 30 && /^\d+( a \d+| s)$/.test(i.reps), `${f.id}: ${i.exercicio}`)
    }
  }
})
