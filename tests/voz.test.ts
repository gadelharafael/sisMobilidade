import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { falaDoTempo } from '../src/dados/treinos.ts'

/* Um iPhone de mentira: a voz, o áudio e a sessão de áudio só anotam o que receberam. */
type Fala = { text: string; lang: string; voice: { name: string } | null }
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

const espera = () => new Promise((ok) => setTimeout(ok, 150))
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
