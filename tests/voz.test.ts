import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { falaDoTempo } from '../src/dados/treinos.ts'

/* Um iPhone de mentira: a voz, o áudio e a sessão de áudio só anotam o que receberam. */
type Fala = { text: string; lang: string; rate: number; voice: { name: string } | null; onstart?: () => void; onend?: () => void }
const ditas: Fala[] = []
const sintese = {
  speaking: false,
  pending: false,
  speak: (f: Fala) => void ditas.push(f),
  cancel() {
    this.speaking = false
    this.pending = false
  },
  resume() {},
  getVoices: () => [{ lang: 'pt_BR', name: 'Luciana' }],
}
const audios: { paused: boolean; loop: boolean }[] = []
const sessao = { type: 'auto' }

Object.assign(globalThis, {
  window: globalThis,
  speechSynthesis: sintese,
  SpeechSynthesisUtterance: class {
    text: string
    lang = ''
    rate = 1
    voice = null
    constructor(text: string) {
      this.text = text
    }
  },
  Audio: class {
    loop = false
    paused = true
    constructor() {
      audios.push(this)
    }
    play() {
      this.paused = false
      return Promise.resolve()
    }
    pause() {
      this.paused = true
    }
  },
})
const aparelho = (n: object) => Object.defineProperty(globalThis, 'navigator', { value: n, configurable: true })
aparelho({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/140', audioSession: sessao })

const voz = await import('../src/lib/voz.ts')
after(() => voz.soltarSom())

const espera = (ms = 150) => new Promise((ok) => setTimeout(ok, ms))
const textos = () => ditas.map((f) => f.text)

test('no iPhone a fala sai na hora do toque, com áudio mudo tocando junto', () => {
  voz.falar('Começar')
  assert.deepEqual(textos(), ['Começar'])
  assert.equal(ditas[0].lang, 'pt-BR')
  assert.equal(ditas[0].voice, null)
  assert.equal(sessao.type, 'playback')
  assert.equal(audios[0].paused, false)
  assert.equal(audios[0].loop, true)
})

test('cortar e falar espera um instante, e o elogio não atropela', async () => {
  sintese.speaking = true
  voz.falar('Tronco reto')
  assert.equal(textos().length, 1)
  voz.falarSeLivre('Muito bem')
  await espera()
  assert.deepEqual(textos(), ['Começar', 'Tronco reto'])
})

test('fechar uma janela e narrar em seguida não engole a narração', async () => {
  sintese.speaking = true
  voz.calar()
  voz.falar('Vamos começar')
  assert.ok(!textos().includes('Vamos começar'))
  await espera()
  assert.equal(textos().at(-1), 'Vamos começar')
})

test('o botão de volume silencia e devolve o som; ao ligar já fala', async () => {
  await espera()
  voz.alternarVoz()
  const antes = textos().length
  voz.falar('nada')
  assert.equal(textos().length, antes)
  assert.equal(audios[0].paused, true)
  assert.equal(sessao.type, 'auto')
  voz.alternarVoz()
  assert.equal(textos().at(-1), 'Voz ligada.')
  assert.equal(audios[0].paused, false)
})

test('fora do iPhone usa a voz em português instalada', () => {
  aparelho({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140' })
  voz.falar('Olá')
  assert.equal(ditas.at(-1)!.voice?.name, 'Luciana')
})

test('uma fala que nunca avisa que terminou não cala as próximas', async () => {
  sintese.speaking = true
  voz.falarSeLivre('ignorada')
  const real = performance.now.bind(performance)
  performance.now = () => real() + 60_000
  voz.falarSeLivre('destravou')
  performance.now = real
  await espera()
  assert.equal(textos().at(-1), 'destravou')
  assert.ok(!textos().includes('ignorada'))
})

/** Silêncio e nenhuma explicação pendente. */
const recomecar = async () => {
  // Um corte "agora" desfaz o relógio adiantado do teste anterior.
  sintese.speaking = true
  voz.calar()
  await espera()
}

test('a mesma frase já saindo não recomeça, e quem espera é avisado quando ela soa', async () => {
  await recomecar()
  voz.falar('Empurre e suba')
  const antes = textos().length
  sintese.speaking = true
  let soou = false
  voz.falar('Empurre e suba', () => (soou = true))
  assert.equal(textos().length, antes)
  assert.equal(soou, false)
  ditas.at(-1)!.onstart!()
  assert.equal(soou, true)
})

test('a demora para começar é aprendida, para adiantar as falas com hora marcada', async () => {
  await recomecar()
  voz.falar('Puxe o ar')
  await espera(120)
  ditas.at(-1)!.onstart!()
  assert.ok(voz.atrasoDaVoz() > 0 && voz.atrasoDaVoz() <= 800, String(voz.atrasoDaVoz()))
})

test('os números da contagem são ditos mais rápido', async () => {
  await recomecar()
  voz.falar('5')
  assert.equal(ditas.at(-1)!.rate, 1.25)
  await recomecar()
  voz.falar('Faltam 10 segundos.')
  assert.equal(ditas.at(-1)!.rate, 1)
})

test('a explicação vai em frases e só enquanto couber no prazo', async () => {
  await recomecar()
  const longa = 'Uma instrução comprida demais para caber no pouco tempo que ainda sobrou.'
  const resto = voz.narrar(['Descanse.', 'Pés firmes.', longa], performance.now() + 2500)
  assert.equal(textos().at(-1), 'Descanse.')
  await espera(400)
  assert.equal(textos().at(-1), 'Pés firmes.')
  assert.deepEqual(resto, [longa])
})

test('outra fala encerra a explicação, e o elogio não entra no meio dela', async () => {
  await recomecar()
  voz.narrar(['Vai!', 'Cotovelos junto ao corpo.'])
  voz.falarSeLivre('Ótimo!')
  assert.equal(textos().at(-1), 'Vai!')
  voz.falar('1')
  await espera(300)
  assert.equal(textos().at(-1), '1')
})

/** Uma frase saindo agora, sem nada pendente. */
const saindo = async (texto: string) => {
  await recomecar()
  voz.falar(texto)
  sintese.speaking = true
}
const terminou = async () => {
  sintese.speaking = false
  await espera(130)
}

test('a contagem espera a frase acabar, sem cortar', async () => {
  await saindo('Mantenha o tronco reto')
  voz.falarNaVez('7', 'contagem')
  await espera(200)
  assert.equal(textos().at(-1), 'Mantenha o tronco reto')
  assert.equal(voz.vozOcupada(), true)
  await terminou()
  assert.equal(textos().at(-1), '7')
})

test('o que fica velho na espera não é dito', async () => {
  await saindo('Uma frase que demora bastante para acabar')
  voz.falarNaVez('17', 'contagem')
  await espera(900)
  await terminou()
  assert.ok(!textos().includes('17'))
  assert.equal(voz.vozOcupada(), false)
})

test('na vez cabe uma fala: a correção passa na frente da contagem', async () => {
  await saindo('Instrução em andamento')
  for (const n of ['21', '22']) voz.falarNaVez(n, 'contagem')
  voz.falarNaVez('Peito aberto', 'correcao')
  voz.falarNaVez('23', 'contagem')
  await terminou()
  await espera(200)
  assert.equal(textos().at(-1), 'Peito aberto')
  assert.ok(!textos().some((t) => ['21', '22', '23'].includes(t)))
})

test('o urgente só corta quando a frase não vai acabar a tempo', async () => {
  await saindo('Dois')
  ditas.at(-1)!.onstart!()
  voz.falarNaVez('3', 'urgente')
  assert.equal(textos().at(-1), 'Dois')
  await terminou()
  assert.equal(textos().at(-1), '3')

  await saindo('Uma explicação bem comprida que ainda vai demorar bastante para acabar')
  voz.falarNaVez('2', 'urgente')
  await espera()
  assert.equal(textos().at(-1), '2')
})

test('o que entra na vez encerra a explicação na frase atual', async () => {
  await recomecar()
  voz.narrar(['Força!', 'Joelhos para fora.'])
  sintese.speaking = true
  voz.falarNaVez('Desça mais', 'correcao')
  await terminou()
  await espera(300)
  assert.equal(textos().at(-1), 'Desça mais')
  assert.ok(!textos().includes('Joelhos para fora.'))
})

test('a frase que avisou o fim libera a vez, mesmo que o aparelho ainda diga que fala', async () => {
  await saindo('Dois')
  ditas.at(-1)!.onend!()
  voz.falarNaVez('9', 'contagem')
  await espera()
  assert.equal(textos().at(-1), '9')
})

test('o áudio mudo é um WAV de silêncio', () => {
  const wav = voz.wavSilencioso()
  const texto = (i: number) => String.fromCharCode(...wav.slice(i, i + 4))
  assert.equal(texto(0), 'RIFF')
  assert.equal(texto(8), 'WAVE')
  assert.equal(new DataView(wav.buffer).getUint32(40, true), wav.length - 44)
  assert.ok(wav.slice(44).every((b) => b === 128))
})

test('o cronômetro fala os avisos pelo caminho e a contagem final', () => {
  const falas = (tipo: 'preparo' | 'trabalho' | 'descanso', segundos: number, forca = false) =>
    Array.from({ length: segundos + 1 }, (_, i) => falaDoTempo({ tipo, segundos }, segundos - i, forca)).filter(Boolean)
  const fim = ['5', '4', '3', '2', '1']
  assert.deepEqual(falas('trabalho', 40), ['Faltam 30 segundos.', 'Faltam 10 segundos.', ...fim])
  assert.deepEqual(falas('trabalho', 45, true), ['Faltam 30 segundos.', 'Dez segundos. Força!', ...fim])
  assert.deepEqual(falas('trabalho', 70), ['Faltam 30 segundos.', 'Faltam 20 segundos.', 'Faltam 10 segundos.', ...fim])
  assert.deepEqual(falas('trabalho', 180), ['Falta 1 minuto.', 'Faltam 30 segundos.', 'Faltam 10 segundos.', ...fim])
  assert.deepEqual(falas('descanso', 50), ['Faltam 10 segundos.', '3', '2', '1'])
  assert.deepEqual(falas('descanso', 10), ['3', '2', '1'])
  assert.deepEqual(falas('preparo', 10), ['3', '2', '1'])
})

test('com a câmera ligada o áudio mudo não toca: no iOS 27 a fala pararia a imagem', () => {
  aparelho({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/140', audioSession: sessao })
  voz.calar()
  voz.falar('Antes da câmera')
  assert.equal(sessao.type, 'playback')
  voz.cameraEmUso(true)
  assert.equal(sessao.type, 'auto')
  assert.equal(audios[0].paused, true)
  voz.falar('Câmera ligada')
  assert.equal(audios[0].paused, true)
  assert.equal(sessao.type, 'auto')
  voz.cameraEmUso(false)
  voz.calar()
  voz.falar('Sem câmera')
  assert.equal(sessao.type, 'playback')
  assert.equal(audios[0].paused, false)
  voz.calar()
})

test('treino com música: o app não fala e o canal fica para a música, mesmo com a câmera', async () => {
  aparelho({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/140', audioSession: sessao })
  await recomecar()
  voz.calarParaMusica(true)
  assert.equal(sessao.type, 'playback')
  const antes = textos().length
  voz.falar('Agachamento')
  voz.falarNaVez('3', 'urgente')
  voz.narrar(['Descanse.', 'Pés firmes.'])
  voz.falarSeLivre('Muito bem')
  assert.equal(textos().length, antes)
  assert.equal(voz.vozOcupada(), false)
  // A câmera ligando ou um minuto sem falar não tiram o canal da música.
  voz.cameraEmUso(true)
  voz.soltarSom()
  assert.equal(sessao.type, 'playback')
  voz.calarParaMusica(false)
  assert.equal(sessao.type, 'auto')
  voz.falar('Voz de volta')
  assert.equal(textos().at(-1), 'Voz de volta')
  voz.cameraEmUso(false)
})
