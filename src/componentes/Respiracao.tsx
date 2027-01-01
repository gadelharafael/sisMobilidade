// Respiração guiada em tela cheia: o vídeo ensina, o círculo marca o ritmo, a voz conduz e conta, e
// a câmera confere se os ombros ficam soltos. Uma sessão pode juntar várias técnicas.
import { useEffect, useRef, useState } from 'react'
import { acompanhar, AVALIADORES, novoTreinador, type Situacao } from '../analise/personal.ts'
import { cicloDe, ciclosEm, faseEm, type Tecnica } from '../dados/respiracao.ts'
import { atualizar, registrarTreino, useDados } from '../lib/armazenamento.ts'
import { useMusica } from '../lib/musica.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { alternarVoz, atrasoDaVoz, calar, falar, falarNaVez, falarSeLivre, vozOcupada } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro } from '../pose/usePoseCamera.ts'
import { AvisoSilencioso } from './AvisoSilencioso.tsx'
import { Demonstracao } from './Demonstracao.tsx'
import { TrocarCamera } from './EscolhaDaCamera.tsx'
import { Icone, type NomeIcone } from './Icone.tsx'
import { BotaoMusica } from './Musica.tsx'

export type PassoDaRespiracao = { tecnica: Tecnica; minutos: number }

/** Tempo para se acomodar enquanto a voz explica. */
const PREPARO = 9000
/** Cada técnica tem a sua faixa de marcos de fala, para nenhuma repetir a da anterior. */
const FAIXA = 100_000

const ICONES: Record<Situacao, NomeIcone> = { certo: 'check_circle', corrigir: 'warning', posicao: 'accessibility_new', tempo: 'timer' }

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const duracaoDe = ({ tecnica, minutos }: PassoDaRespiracao) => ciclosEm(tecnica, minutos) * cicloDe(tecnica) * 1000

type Props = { passos: PassoDaRespiracao[]; aoFechar: () => void }

export function Respiracao({ passos, aoFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const treinadorRef = useRef(novoTreinador())
  const pintadoRef = useRef(0)
  const [pos, setPos] = useState({ passo: 0, decorrido: 0 })
  const [pausado, setPausado] = useState(false)
  const [visao, setVisao] = useState<{ situacao: Situacao; aviso: string }>({ situacao: 'posicao', aviso: '' })
  const { voz, personal, musica } = useDados()
  useMusica('respiracao')

  const { tecnica } = passos[pos.passo]
  const ultimo = pos.passo === passos.length - 1
  const ciclos = ciclosEm(tecnica, passos[pos.passo].minutos)
  const total = duracaoDe(passos[pos.passo])
  const ms = pos.decorrido - PREPARO
  const fim = ultimo && ms >= total
  const { indice, ciclo, restante } = faseEm(tecnica, Math.max(0, ms))
  const fase = ms < 0 || ms >= total ? null : tecnica.fases[indice]
  // A voz sai um pouco antes do círculo, no tempo que leva para começar a soar.
  const msFala = ms + atrasoDaVoz()
  const dita = faseEm(tecnica, Math.max(0, msFala))
  // Cresce a cada fase, para nada sair duas vezes.
  const base = pos.passo * FAIXA
  const marco = msFala < 0 ? base : msFala >= total ? base + FAIXA - 1 : base + 1 + dita.ciclo * tecnica.fases.length + dita.indice
  const faladoRef = useRef(0)
  const duracao = passos.reduce((soma, p) => soma + p.minutos, 0)
  const comCamera = personal && !fim

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, q.espelhar)
    if (pausado || fim) return
    const t = treinadorRef.current
    // Quem marca o ritmo é a respiração: correção e elogio só com a voz livre e antes da troca de fase.
    const fala = acompanhar(t, corpo, q.agora, AVALIADORES.respiracao, 0, () => !vozOcupada() && (ms < 0 || restante > 2))
    if (fala) falarSeLivre(fala.texto)
    if (q.agora - pintadoRef.current > 200) {
      pintadoRef.current = q.agora
      setVisao({ situacao: t.situacao, aviso: t.aviso })
    }
  }

  const { hospedar, status, erro, preparando, ligar, parar, desligarCamera } = usePoseCamera(aoReceber, { quadrosPorSegundo: () => 8 })

  useEffect(() => {
    if (comCamera) void ligar()
    else if (personal) parar()
    else desligarCamera()
  }, [comCamera, personal, ligar, parar, desligarCamera])

  useTelaLigada()

  useEffect(() => {
    ref.current?.showModal()
    return () => calar()
  }, [])

  useEffect(() => {
    if (pausado || fim) return
    let antes = performance.now()
    const id = setInterval(() => {
      const agora = performance.now()
      const delta = agora - antes
      antes = agora
      setPos((p) => {
        const novo = p.decorrido + delta
        // O primeiro "Puxe o ar" espera a explicação terminar (no máximo até 20 s).
        const explicando = faladoRef.current <= p.passo * FAIXA && p.decorrido < 20000 && novo + atrasoDaVoz() >= PREPARO && vozOcupada()
        if (explicando) return p
        if (novo >= PREPARO + duracaoDe(passos[p.passo]) && p.passo < passos.length - 1) return { passo: p.passo + 1, decorrido: 0 }
        return { ...p, decorrido: novo }
      })
    }, 100)
    return () => clearInterval(id)
  }, [pausado, fim, passos])

  // A explicação da primeira técnica é falada no toque que abre, para liberar a voz no iPhone.
  useEffect(() => {
    if (marco <= faladoRef.current) return
    faladoRef.current = marco
    if (marco === base + FAIXA - 1) {
      if (ultimo) falar('Muito bem. Respiração concluída.')
      return
    }
    if (marco === base) {
      falar(`Agora: ${tecnica.nome}. ${tecnica.preparo}`)
      return
    }
    const frase = tecnica.fases[dita.indice].voz
    // A cada cinco respirações, a voz diz quantas já foram.
    const conta = dita.indice === 0 && dita.ciclo > 0 && dita.ciclo % 5 === 0 ? `${dita.ciclo} respirações. ` : ''
    if (frase) falarNaVez(conta + frase, 'urgente')
  }, [marco])

  const salvar = () => {
    registrarTreino({
      exercicio: passos.length > 1 ? 'Respiração guiada' : passos[0].tecnica.nome,
      detalhe: `${duracao} min de respiração`,
    })
    aoFechar()
  }

  const semImagem = status === 'erro'
  const acompanhando = !!fase && !semImagem
  const situacao: Situacao = acompanhando ? visao.situacao : semImagem ? 'tempo' : 'posicao'
  const aviso =
    semImagem ? 'Sem câmera: siga o círculo'
    : !fase ? AVALIADORES.respiracao!.posicao!
    : preparando ? 'Preparando a IA…'
    : visao.aviso || 'Ombros soltos'

  return (
    <dialog
      ref={ref}
      className={comCamera ? 'modal player respiracao-player treino-player com-camera' : 'modal player respiracao-player'}
      aria-labelledby="respiracao-titulo"
      onClose={aoFechar}
    >
      <header>
        <div>
          <h2 id="respiracao-titulo">{tecnica.nome}</h2>
          <small>
            {fim ? `${duracao} min` : fase ? `Ciclo ${ciclo + 1} de ${ciclos}` : 'Prepare-se'}
            {passos.length > 1 && !fim ? ` · ${pos.passo + 1} de ${passos.length}` : ''}
          </small>
        </div>
        <span className="botoes-janela">
          {fim ? null : (
            <button
              className="botao-icone"
              onClick={() => atualizar((d) => ({ ...d, personal: !d.personal }))}
              aria-label={personal ? 'Desligar a câmera' : 'Ligar a câmera'}
            >
              <Icone nome={personal ? 'videocam' : 'videocam_off'} />
            </button>
          )}
          {musica ? null : (
            <button className="botao-icone" onClick={alternarVoz} aria-label={voz ? 'Desligar a narração' : 'Ligar a narração'}>
              <Icone nome={voz ? 'volume_up' : 'volume_off'} />
            </button>
          )}
          <BotaoMusica />
          <button className="botao-icone" onClick={aoFechar} aria-label="Sair da respiração">
            <Icone nome="close" />
          </button>
        </span>
      </header>

      {fim ? (
        <div className="player-fim">
          <span className="selo selo--grande">
            <Icone nome="check_circle" tamanho={30} />
          </span>
          <p className="player-titulo">Respiração concluída</p>
          <p className="player-dose">{duracao} min de respiração</p>
          <button className="botao botao--principal botao--largo" onClick={salvar}>
            <Icone nome="save" /> Salvar
          </button>
        </div>
      ) : (
        <>
          {personal ? (
            <div className={acompanhando ? 'personal' : 'personal personal--ensinando'}>
              <div className="hospedeiro" ref={hospedar} />
              <canvas ref={canvasRef} />
              <p className={`aviso-personal aviso-personal--${situacao}`} role="status" aria-live="polite">
                <Icone nome={ICONES[situacao]} tamanho={22} />
                <span>{aviso}</span>
              </p>
              <div className="pip">
                <Demonstracao movimento="respiracao" titulo={tecnica.nome} />
              </div>
              {status === 'ligada' ? <TrocarCamera /> : (
                <div className="personal-vazio">
                  {status === 'erro' ? (
                    <>
                      <p className="erro" role="alert">
                        {erro}
                      </p>
                      <button className="botao botao--principal" onClick={() => void ligar()}>
                        <Icone nome="restart_alt" /> Tentar de novo
                      </button>
                    </>
                  ) : (
                    <p>Preparando a câmera…</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Demonstracao movimento="respiracao" titulo={tecnica.nome} />
          )}

          <div className="respiro">
            <div className="folego" aria-hidden="true">
              <i style={{ transform: `scale(${fase?.folego ?? 0.45})`, transitionDuration: `${fase?.segundos ?? 1}s` }} />
              <b>{fase ? restante : Math.max(0, Math.ceil(-ms / 1000))}</b>
            </div>
            <div>
              <p className="player-titulo" role="status">
                {fase ? fase.tela : 'Fique confortável'}
              </p>
              <p className="player-nota">{fase ? `Faltam ${relogio((total - ms) / 1000)}` : 'Tontura? Respire normal'}</p>
            </div>
          </div>
          <div className="barra barra-total">
            <i style={{ width: `${(Math.min(total, Math.max(0, ms)) / total) * 100}%` }} />
          </div>
          <div className="opcoes">
            <button className="botao botao--principal" onClick={() => setPausado((p) => !p)}>
              <Icone nome={pausado ? 'play_arrow' : 'pause'} /> {pausado ? 'Continuar' : 'Pausar'}
            </button>
          </div>
          <AvisoSilencioso />
        </>
      )}
    </dialog>
  )
}
