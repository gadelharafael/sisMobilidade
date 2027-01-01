// A música do treino. Com ela ligada o app não fala: a orientação fica só na tela. As faixas do tema
// (dados/musicas.ts) tocam uma depois da outra, como numa rádio, enquanto houver um treino aberto.
import { useEffect } from 'react'
import { compassosDe, eventosDoPasso, FAIXAS, type Faixa, type TemaMusical } from '../dados/musicas.ts'
import { assinarDados, atualizar, lerDados } from './armazenamento.ts'
import { anotar } from './diario.ts'
import { criarSala, desmontarMesa, montarMesa, tocarEvento, type Mesa } from './sintetizador.ts'
import { calarParaMusica, falar } from './voz.ts'

// Acima disto os picos das faixas animadas passam do limite e distorcem.
const VOLUME = 0.7
/** Quanto das notas fica agendado à frente (s): cobre os engasgos enquanto a IA olha a câmera. */
const FOLGA = 0.6

type Aparelho = { ctx: AudioContext; mestre: GainNode; entrada: AudioNode; sala: AudioNode }
type Tocando = { tema: TemaMusical; faixa: Faixa; passo: number; quando: number; mesa: Mesa }

let som: Aparelho | null = null
let tocando: Tocando | null = null
let relogio: ReturnType<typeof setInterval> | undefined
let dormir: ReturnType<typeof setTimeout> | undefined
/** Quem está pedindo música, na ordem: vale o tema do último. */
const pedidos = new Map<symbol, TemaMusical>()
/** A próxima faixa de cada tema: cada vez que a música começa, vem outra. */
const vez = new Map<TemaMusical, number>()

const Contexto = () =>
  typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)

function abrirSom(): Aparelho | null {
  if (som) return som
  const Classe = Contexto()
  if (!Classe) return null
  // 'playback' pede blocos de áudio maiores: menos falhas com a câmera e a IA ocupando o aparelho.
  const ctx = new Classe({ latencyHint: 'playback' })
  const mestre = ctx.createGain()
  mestre.gain.value = 0
  mestre.connect(ctx.destination)
  const limite = ctx.createDynamicsCompressor()
  limite.threshold.value = -12
  limite.ratio.value = 5
  limite.connect(mestre)
  som = { ctx, mestre, entrada: limite, sala: criarSala(ctx, limite) }
  ctx.onstatechange = () => anotar(`música: som ${ctx.state}`)
  return som
}

function proximaDe(tema: TemaMusical) {
  const faixas = FAIXAS[tema]
  const i = vez.get(tema) ?? Math.floor(Math.random() * faixas.length)
  vez.set(tema, (i + 1) % faixas.length)
  return faixas[i]
}

function comecarFaixa({ ctx, entrada, sala }: Aparelho, tema: TemaMusical) {
  if (tocando) desmontarMesa(ctx, tocando.mesa)
  const faixa = proximaDe(tema)
  const quando = ctx.currentTime + 0.1
  tocando = { tema, faixa, passo: 0, quando, mesa: montarMesa(ctx, entrada, sala, faixa, quando) }
  anotar(`música: ${faixa.nome}`)
}

/** Agenda as notas dos próximos instantes e, no fim da faixa, passa para a seguinte. */
function agendar() {
  if (!som || !tocando) return
  const { ctx } = som
  // Depois de uma parada (tela apagada, ligação), segue de agora, sem despejar o atrasado.
  if (tocando.quando < ctx.currentTime - 0.05) tocando.quando = ctx.currentTime + 0.05
  while (tocando.quando < ctx.currentTime + FOLGA) {
    const { faixa, mesa, passo, quando } = tocando
    const duracao = 60 / faixa.bpm / 4
    for (const ev of eventosDoPasso(faixa, passo)) tocarEvento(ctx, mesa, ev, quando, duracao)
    tocando.quando += duracao
    tocando.passo++
    if (tocando.passo >= compassosDe(faixa) * 16) comecarFaixa(som, tocando.tema)
  }
}

function volume(s: Aparelho, alvo: number, rapidez: number) {
  s.mestre.gain.cancelScheduledValues(s.ctx.currentTime)
  s.mestre.gain.setTargetAtTime(alvo, s.ctx.currentTime, rapidez)
}

function tocar(tema: TemaMusical) {
  const s = abrirSom()
  if (!s) return
  clearTimeout(dormir)
  void s.ctx.resume().catch(() => {})
  if (tocando?.tema === tema) return
  volume(s, VOLUME, 0.2)
  comecarFaixa(s, tema)
  relogio ??= setInterval(agendar, 100)
  agendar()
}

function parar() {
  if (!som || !tocando) return
  const s = som
  const { mesa } = tocando
  tocando = null
  clearInterval(relogio)
  relogio = undefined
  volume(s, 0, 0.12)
  setTimeout(() => desmontarMesa(s.ctx, mesa), 500)
  // Sem música o áudio do aparelho é devolvido (e poupa bateria).
  dormir = setTimeout(() => void s.ctx.suspend().catch(() => {}), 2500)
  anotar('música: parada')
}

/** Confere se é hora de tocar, trocar de tema ou parar. */
function ajustar() {
  const tema = [...pedidos.values()].at(-1)
  const quer = tema !== undefined && lerDados().musica === true && Contexto() !== undefined
  calarParaMusica(quer)
  if (quer) tocar(tema)
  else parar()
}

/** Música enquanto não se chamar a função devolvida (e só com a música ligada). */
export function pedirMusica(tema: TemaMusical) {
  const quem = Symbol(tema)
  pedidos.set(quem, tema)
  ajustar()
  return () => {
    // A tela seguinte pode pedir logo em seguida: espera um instante antes de parar.
    if (pedidos.delete(quem)) setTimeout(ajustar, 300)
  }
}

/**
 * No toque que começa o treino: o iPhone só libera o som num toque, e a voz já não fala por cima.
 * Vale por uns segundos, até a tela do treino assumir; num botão de escolha, é uma amostra.
 */
export function prepararMusica(tema: TemaMusical, ms = 3000) {
  setTimeout(pedirMusica(tema), ms)
}

/** O botão: música no lugar da voz, ou a voz de volta. */
export function escolherMusica(ligada: boolean) {
  atualizar((d) => ({ ...d, musica: ligada }))
  // No meio do treino, falar no toque libera a voz no iPhone.
  if (!ligada && pedidos.size) falar('Voz ligada.')
}

/** Nas telas de treino: toca a música do tema enquanto a tela está aberta. */
export function useMusica(tema: TemaMusical, ativa = true) {
  useEffect(() => (ativa ? pedirMusica(tema) : undefined), [tema, ativa])
}

if (typeof document !== 'undefined') {
  assinarDados(ajustar)
  // Um toque acorda o som que o aparelho tenha suspendido (ligação, troca de app, bloqueio).
  const acordar = () => {
    if (tocando && som && som.ctx.state !== 'running') void som.ctx.resume().catch(() => {})
  }
  for (const toque of ['touchend', 'click']) document.addEventListener(toque, acordar, true)
  document.addEventListener('visibilitychange', () => {
    if (!som || !tocando) return
    if (document.visibilityState === 'hidden') void som.ctx.suspend().catch(() => {})
    else void som.ctx.resume().catch(() => {})
  })
}
