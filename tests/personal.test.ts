import assert from 'node:assert/strict'
import test from 'node:test'
import { acompanhar, AVALIADORES, compararLados, novoTreinador, type Fala, type Treinador } from '../src/analise/personal.ts'
import { EXERCICIOS_TREINO } from '../src/dados/treinos.ts'
import { lerCorpo, P, type Corpo, type Marco } from '../src/pose/geometria.ts'

type Pontos = Partial<Record<keyof typeof P, [number, number, number?]>>
const W = 720
const H = 1280

function corpo(pontos: Pontos): Corpo {
  const lista: Marco[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  for (const [nome, [x, y, v = 0.99]] of Object.entries(pontos) as [keyof typeof P, [number, number, number?]][]) {
    lista[P[nome]] = { x: x / W, y: y / H, visibility: v }
  }
  return lerCorpo(lista, W, H)
}

/** De frente. A esquerda da pessoa fica à direita da imagem. */
const frente = ({ desce = 0, joelhos = 20, punhoE = [455, 640] as [number, number], punhoD = [265, 640] as [number, number], sobeE = 0, sobeD = 0 }) =>
  corpo({
    nariz: [360, 320],
    ombroE: [430, 400 + 120 * desce],
    ombroD: [290, 400 + 120 * desce],
    cotoveloE: [(430 + punhoE[0]) / 2, (400 + punhoE[1]) / 2],
    cotoveloD: [(290 + punhoD[0]) / 2, (400 + punhoD[1]) / 2],
    punhoE,
    punhoD,
    quadrilE: [400, 660 + 130 * desce],
    quadrilD: [320, 660 + 130 * desce],
    joelhoE: [400 + joelhos * desce, 900 + 30 * desce - 200 * sobeE],
    joelhoD: [320 - joelhos * desce, 900 + 30 * desce - 200 * sobeD],
    tornozeloE: [405, 1150],
    tornozeloD: [315, 1150],
  })

/** Roda quadros a 30 por segundo e junta o que o personal falou. */
function treinar(id: keyof typeof AVALIADORES, quadros: Corpo[], parteDe: (i: number) => 0 | 1 = () => 0) {
  const t: Treinador = novoTreinador()
  const falas: Fala[] = []
  quadros.forEach((c, i) => {
    const fala = acompanhar(t, c, 1000 + i * 33, AVALIADORES[id], parteDe(i))
    if (fala) falas.push(fala)
  })
  return { t, falas, textos: falas.map((f) => f.texto) }
}

const vaiEVolta = (passos: number, pausa: number, f: (p: number) => Corpo) => [
  ...Array.from({ length: passos }, (_, i) => f(i / (passos - 1))),
  ...Array.from({ length: pausa }, () => f(1)),
  ...Array.from({ length: passos }, (_, i) => f(1 - i / (passos - 1))),
  ...Array.from({ length: pausa }, () => f(0)),
]

test('conta agachamentos certos e incentiva', () => {
  const quadros = [...Array.from({ length: 30 }, () => frente({})), ...[0, 1, 2, 3].flatMap(() => vaiEVolta(30, 15, (p) => frente({ desce: p })))]
  const { t, textos } = treinar('agachamentoElastico', quadros)
  assert.equal(t.reps, 4)
  assert.equal(t.certas, 4)
  assert.ok(textos.some((x) => /^4\. /.test(x)), `sem elogio: ${textos.join(' | ')}`)
})

test('corrige joelhos caindo para dentro e não conta como certa', () => {
  const quadros = [...Array.from({ length: 30 }, () => frente({})), ...vaiEVolta(30, 60, (p) => frente({ desce: p, joelhos: -30 }))]
  const { t, textos } = treinar('agachamentoElastico', quadros)
  assert.ok(textos.includes('Joelhos para fora'), textos.join(' | '))
  assert.equal(t.certas, 0)
})

test('percebe quando um braço abre menos que o outro', () => {
  const quadros = [0, 1, 2].flatMap(() =>
    vaiEVolta(30, 45, (p) => frente({ punhoE: [380 + 90 * p, 420], punhoD: [340 - 190 * p, 420] })),
  )
  const { t, textos } = treinar('abertura', quadros)
  assert.ok(textos.includes('Abra os dois lados igual'), textos.join(' | '))
  assert.equal(compararLados(t, AVALIADORES.abertura, false)!.menor, 'esquerdo')
})

test('na marcha, conta cada joelho e aponta o lado que sobe menos', () => {
  const quadros = [0, 1, 2].flatMap(() => [
    ...vaiEVolta(12, 2, (p) => frente({ sobeE: 0.9 * p })),
    ...vaiEVolta(12, 2, (p) => frente({ sobeD: 0.55 * p })),
  ])
  const { t } = treinar('marcha', quadros)
  assert.equal(t.reps, 6)
  assert.equal(compararLados(t, AVALIADORES.marcha, false)!.menor, 'direito')
})

/** Prancha lateral vista de lado, com o quadril na altura pedida. */
const naPrancha = (queda: number) =>
  corpo({ ombroE: [200, 700], quadrilE: [360, 700 + queda], joelhoE: [520, 700], tornozeloE: [600, 700], cotoveloE: [200, 800], punhoE: [260, 800] })

test('na prancha, pede para subir o quadril e compara os dois lados', () => {
  const meio = 300
  const quadros = [...Array.from({ length: meio }, () => naPrancha(0)), ...Array.from({ length: meio }, (_, i) => naPrancha(i < meio / 2 ? 0 : 90))]
  const { t, textos } = treinar('pranchaLateral', quadros, (i) => (i < meio ? 0 : 1))
  assert.ok(textos.some((x) => ['Muito bem, continue', 'Isso, está correto', 'Ótimo, continue assim', 'Perfeito, mantenha'].includes(x)), 'sem incentivo')
  assert.ok(textos.includes('Suba o quadril'), textos.join(' | '))
  assert.equal(compararLados(t, AVALIADORES.pranchaLateral, true)!.menor, 'esquerdo')
})

test('sem o corpo na imagem, pede para se posicionar em vez de aprovar', () => {
  const { t, textos } = treinar('agachamentoElastico', Array.from({ length: 120 }, () => corpo({})))
  assert.deepEqual(textos, ['Fique de frente, inteiro'])
  assert.equal(t.situacao, 'posicao')
})

test('exercício sem avaliação vai pelo tempo, sem dizer que está certo', () => {
  const t = novoTreinador()
  for (let i = 0; i < 300; i++) assert.equal(acompanhar(t, frente({}), 1000 + i * 33, undefined), null)
  assert.equal(t.situacao, 'tempo')
})

test('todo exercício do app é acompanhado pela câmera', () => {
  for (const id of Object.keys(EXERCICIOS_TREINO)) assert.ok(AVALIADORES[id as keyof typeof AVALIADORES], `${id} sem avaliação`)
})

/** Postura em pé vista de frente; troca só o que cada caso precisa. */
const emPe = (troca: Pontos) =>
  corpo({
    ombroE: [430, 500],
    ombroD: [290, 500],
    punhoE: [620, 500],
    punhoD: [100, 500],
    quadrilE: [400, 760],
    quadrilD: [320, 760],
    joelhoE: [600, 880],
    joelhoD: [220, 930],
    tornozeloE: [600, 1100],
    tornozeloD: [120, 1100],
    ...troca,
  })
const parado = (c: Corpo) => Array.from({ length: 200 }, () => c)

test('no guerreiro 2, aprova a postura e pede para dobrar o joelho', () => {
  const certo = treinar('guerreiro2', parado(emPe({})))
  assert.equal(certo.t.situacao, 'certo')
  assert.equal(certo.falas.filter((f) => f.tipo === 'correcao').length, 0)
  assert.ok(certo.falas.some((f) => f.tipo === 'elogio'))

  assert.ok(treinar('guerreiro2', parado(emPe({ joelhoE: [500, 930] }))).textos.includes('Dobre mais o joelho'))
  assert.ok(treinar('guerreiro2', parado(emPe({ punhoE: [450, 760], punhoD: [270, 760] }))).textos.includes('Braços na linha do ombro'))
})

test('na árvore, só aprova com um pé fora do chão', () => {
  const pernas: Pontos = { joelhoD: [320, 930], tornozeloD: [320, 1100] }
  assert.ok(treinar('arvore', parado(emPe({ ...pernas, joelhoE: [400, 930], tornozeloE: [400, 1100] }))).textos.includes('Suba um pé'))
  assert.equal(treinar('arvore', parado(emPe({ ...pernas, joelhoE: [480, 900], tornozeloE: [335, 960] }))).t.situacao, 'certo')
})

/** De perfil, olhando para a direita: o punho gira em volta do cotovelo. */
const noTriceps = (p: number, cotovelo: [number, number] = [370, 520]) => {
  const angulo = ((-25 + 110 * p) * Math.PI) / 180
  return corpo({
    nariz: [400, 330],
    ombroE: [360, 400],
    cotoveloE: cotovelo,
    punhoE: [cotovelo[0] + 115 * Math.cos(angulo), cotovelo[1] + 115 * Math.sin(angulo)],
    quadrilE: [360, 660],
  })
}

test('no tríceps, conta as repetições e pede o cotovelo junto ao corpo', () => {
  const bom = treinar('tricepsPorta', [0, 1, 2, 3].flatMap(() => vaiEVolta(30, 15, (p) => noTriceps(p))))
  assert.equal(bom.t.reps, 4)
  assert.equal(bom.t.certas, 4)
  const solto = treinar('tricepsPorta', vaiEVolta(30, 60, (p) => noTriceps(p, [480, 500])))
  assert.ok(solto.textos.includes('Cotovelos junto ao corpo'), solto.textos.join(' | '))
})

test('no desenvolvimento, conta cada vez que os dois braços chegam ao alto', () => {
  const quadros = [0, 1, 2].flatMap(() =>
    vaiEVolta(30, 15, (p) => frente({ punhoE: [470 - 30 * p, 400 - 230 * p], punhoD: [250 + 30 * p, 400 - 230 * p] })),
  )
  const { t } = treinar('desenvolvimento', quadros)
  assert.equal(t.reps, 3)
  assert.equal(t.certas, 3)
})

test('a correção que não pode sair agora volta assim que houver brecha', () => {
  const t = novoTreinador()
  const torto = emPe({ joelhoE: [500, 930] })
  const ditas: number[] = []
  for (let i = 0; i < 200; i++) {
    // A voz só aceita a partir do quadro 90 (3 s), como depois de um aviso de tempo.
    const fala = acompanhar(t, torto, 1000 + i * 33, AVALIADORES.guerreiro2, 0, () => i >= 90)
    if (fala?.tipo === 'correcao') ditas.push(i)
  }
  assert.equal(ditas[0], 90)
})

test('toda frase do personal cabe em uma linha', () => {
  for (const id of Object.keys(AVALIADORES)) {
    assert.ok(id in EXERCICIOS_TREINO, `${id} não existe no treino`)
    const incompleta = AVALIADORES[id as keyof typeof AVALIADORES]!.incompleta
    if (incompleta) assert.ok(incompleta.length <= 28, incompleta)
  }
})
