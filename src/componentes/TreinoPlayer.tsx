// Treino, yoga e análise em tela cheia: vídeo que ensina, voz, cronômetro e o personal com a câmera.
import { useEffect, useRef, useState } from 'react'
import {
  acompanhar,
  AVALIADORES,
  compararLados,
  falaDaSimetria,
  novoTreinador,
  type Avaliador,
  type Fala,
  type Simetria,
  type Situacao,
  type Vista,
} from '../analise/personal.ts'
import type { TemaMusical } from '../dados/musicas.ts'
import { exercicio, falaDoTempo, montarSessao, segundosDe, type Bloco } from '../dados/treinos.ts'
import { atualizar, carimbo, useDados } from '../lib/armazenamento.ts'
import { useMusica } from '../lib/musica.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { alternarVoz, atrasoDaVoz, calar, falarNaVez, falarSeLivre, narrar } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro } from '../pose/usePoseCamera.ts'
import { Demonstracao } from './Demonstracao.tsx'
import { TrocarCamera } from './EscolhaDaCamera.tsx'
import { Icone, type NomeIcone } from './Icone.tsx'
import { BotaoMusica } from './Musica.tsx'

/** `nome` vai para o histórico. Na yoga a voz é mais calma e os minutos não entram na meta;
 * no treino de músculo ela conta as séries e sugere quando aumentar a carga. Com `aoSeguir` é o
 * aquecimento de outro treino: no fim segue para ele, sem salvar (o tempo é contado lá). `tema` é o
 * das músicas, quando não sai de `yoga` e `musculo`. */
type Props = { plano: Bloco[]; nome: string; yoga?: boolean; musculo?: boolean; tema?: TemaMusical; aoFechar: () => void; aoSeguir?: () => void; planoDia?: string }
type Registro = { nome: string; reps: number; certas: number; simetria: Simetria | null }
type Visao = { situacao: Situacao; aviso: string; reps: number; simetria: number | null }

const VISAO_INICIAL: Visao = { situacao: 'tempo', aviso: '', reps: 0, simetria: null }
const ICONES: Record<Situacao, NomeIcone> = { certo: 'check_circle', corrigir: 'warning', posicao: 'accessibility_new', tempo: 'timer' }
const POSICAO: Record<Vista, string> = { frente: 'Fique de frente', lado: 'Fique de lado', qualquer: 'Apareça inteiro' }
/** Como se colocar para a câmera ver o exercício. */
const posicaoDe = (a: Avaliador) => a.posicao ?? POSICAO[a.vista]

/** Lembretes durante as posturas; não marcam o ritmo, para ninguém prender o ar. */
const RESPIROS = ['Respire devagar', 'Solte o ar sem pressa', 'Não prenda o ar', 'Ombros soltos, respire']

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function resumir(registros: Registro[]) {
  const medidos = registros.filter((r) => r.simetria)
  const contar = (lado: 'direito' | 'esquerdo') => medidos.filter((r) => r.simetria!.menor === lado).length
  const direito = contar('direito')
  const esquerdo = contar('esquerdo')
  return {
    reps: registros.reduce((t, r) => t + r.reps, 0),
    certas: registros.reduce((t, r) => t + r.certas, 0),
    simetria: medidos.length ? Math.round(medidos.reduce((t, r) => t + r.simetria!.percentual, 0) / medidos.length) : null,
    desiguais: medidos.filter((r) => r.simetria!.menor).slice(0, 3),
    capriche: direito > esquerdo ? 'direito' : esquerdo > direito ? 'esquerdo' : null,
  }
}

export function TreinoPlayer({ plano, nome, yoga = false, musculo = false, tema, aoFechar, aoSeguir, planoDia }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [etapas] = useState(() => montarSessao(plano))
  const [passo, setPasso] = useState({ indice: 0, decorrido: 0 })
  const [pausado, setPausado] = useState(false)
  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const [visao, setVisao] = useState(VISAO_INICIAL)
  const [registros, setRegistros] = useState<Registro[]>([])
  const { voz, personal, musica } = useDados()
  // Antes da narração: com a música ligada, a voz já começa calada.
  useMusica(tema ?? (yoga ? 'yoga' : musculo ? 'calistenia' : 'leve'))

  const etapa = etapas[passo.indice]
  const fim = !etapa
  const ex = etapa ? exercicio(etapa.exercicio) : null
  const avaliador = etapa ? AVALIADORES[etapa.exercicio] : undefined
  const restante = etapa ? Math.ceil(etapa.segundos - passo.decorrido / 1000) : 0
  const total = segundosDe(etapas)
  const feito = segundosDe(etapas.slice(0, passo.indice)) + (etapa ? passo.decorrido / 1000 : 0)
  const metade = etapa?.tipo === 'trabalho' && passo.decorrido >= etapa.segundos * 500
  const serie = musculo && etapa?.bloco.id === 'musculo'
  // O instante em que uma fala pedida agora vai ser ouvida: a voz sai esse tanto antes da tela.
  const ouvido = passo.decorrido + atrasoDaVoz()
  const restanteFala = etapa ? Math.ceil(etapa.segundos - ouvido / 1000) : 0
  const alvo = etapa && ouvido >= etapa.segundos * 1000 ? passo.indice + 1 : passo.indice
  const metadeFala = etapa?.tipo === 'trabalho' && ouvido >= etapa.segundos * 500
  const tempo = etapa ? falaDoTempo(etapa, restanteFala, serie) : null
  const comCamera = personal && !fim

  const treinadorRef = useRef(novoTreinador())
  // Quando foi o último aviso de tempo, para o personal não falar logo em cima dele.
  const avisoRef = useRef({ indice: -1, restante: 0 })
  // Etapa já narrada e as frases da explicação que não couberam no descanso.
  const narradoRef = useRef({ indice: -1, alvo: -1 })
  const sobrasRef = useRef<{ exercicio: string; frases: string[] } | null>(null)
  const metadeRef = useRef(false)
  const registrosRef = useRef<Registro[]>([])
  const anteriorRef = useRef(0)
  const pintadoRef = useRef(0)
  const personalRef = useRef(personal)
  useEffect(() => {
    personalRef.current = personal
  }, [personal])

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, q.espelhar)
    if (!etapa || etapa.tipo !== 'trabalho' || pausado) return

    const decorrido = passo.decorrido / 1000
    const meio = etapa.segundos / 2
    const t = treinadorRef.current
    // Silêncio perto do "Vai!", da troca de lado e da contagem final.
    const livre = decorrido > 2.5 && restanteFala > 5 && !(ex?.porLado && Math.abs(decorrido - meio) < 2.5)
    // Logo após um aviso de tempo, só a correção passa (ela espera o aviso terminar).
    const avisou = avisoRef.current.indice === passo.indice && avisoRef.current.restante - restanteFala < 2
    // O que não pode sair agora não é dado como dito: volta assim que houver brecha.
    const pode = (tipo: Fala['tipo']) => livre && (!avisou || tipo === 'correcao')
    const fala = acompanhar(t, corpo, q.agora, avaliador, ex?.porLado && decorrido >= meio ? 1 : 0, pode)
    if (fala) {
      // Correção e contagem entram na vez, sem cortar a frase; o elogio só sai com a voz livre.
      if (fala.tipo === 'correcao' || fala.tipo === 'contagem') falarNaVez(fala.texto, fala.tipo)
      else falarSeLivre(fala.texto)
    }

    if (q.agora - pintadoRef.current > 150) {
      pintadoRef.current = q.agora
      const simetria = compararLados(t, avaliador, !!ex?.porLado)?.percentual ?? null
      setVisao({ situacao: t.situacao, aviso: t.aviso, reps: t.reps, simetria })
    }
  }

  // No descanso e no que não se avalia, a análise fica lenta, para o celular não esquentar.
  const { hospedar, status, erro, preparando, ligar, parar, desligarCamera } = usePoseCamera(aoReceber, {
    quadrosPorSegundo: () => (etapa?.tipo !== 'trabalho' || !avaliador ? 8 : window.matchMedia('(pointer: coarse)').matches ? 20 : 30),
  })

  useEffect(() => {
    if (comCamera) void ligar()
    else if (personal) parar()
    else desligarCamera()
  }, [comCamera, personal, ligar, parar, desligarCamera])

  useTelaLigada()

  useEffect(() => {
    ref.current?.showModal()
    return () => {
      calar()
      narradoRef.current = { indice: -1, alvo: -1 }
    }
  }, [])

  useEffect(() => {
    if (pausado || fim) return
    let antes = performance.now()
    const id = setInterval(() => {
      const agora = performance.now()
      const delta = agora - antes
      antes = agora
      setPasso((p) => {
        const atual = etapas[p.indice]
        if (!atual) return p
        const decorrido = p.decorrido + delta
        return decorrido >= atual.segundos * 1000 ? { indice: p.indice + 1, decorrido: 0 } : { ...p, decorrido }
      })
    }, 100)
    return () => clearInterval(id)
  }, [pausado, fim, etapas])

  /** O que a câmera mediu no exercício que está terminando; null se não mediu nada. */
  const medido = (indice: number): Registro | null => {
    const e = etapas[indice]
    if (e?.tipo !== 'trabalho') return null
    const { nome, porLado } = exercicio(e.exercicio)
    const t = treinadorRef.current
    const simetria = compararLados(t, AVALIADORES[e.exercicio], !!porLado)
    return t.reps > 0 || simetria ? { nome, reps: t.reps, certas: t.certas, simetria } : null
  }

  /** Narra a etapa `indice`, começando pelo que saiu do exercício que está acabando. */
  const narrarEtapa = (indice: number) => {
    const saindo = anteriorRef.current
    const registro = saindo === indice ? null : medido(saindo)
    const comentario: string[] = []
    const anterior = etapas[saindo]
    // Na força, diz quantas saíram; muitas repetições pedem mais resistência.
    if (registro && registro.reps > 0 && musculo && anterior.bloco.id === 'musculo') {
      const { porLado, progredir } = exercicio(anterior.exercicio)
      comentario.push(`${registro.reps} repetições.`)
      if ((porLado ? registro.reps / 2 : registro.reps) >= 15) comentario.push(progredir ?? 'Sobrou força? Use um elástico mais forte.')
    }
    if (registro?.simetria) comentario.push(falaDaSimetria(registro.simetria))

    const e = etapas[indice]
    if (!e) {
      const { capriche } = resumir(registro ? [...registrosRef.current, registro] : registrosRef.current)
      const final = aoSeguir ? 'Aquecido. Agora as séries.' : yoga ? 'Prática concluída. Muito bem.' : 'Treino concluído. Parabéns!'
      narrar([...comentario, final, ...(capriche ? [`Capriche no lado ${capriche} na próxima.`] : [])])
      return
    }
    const { nome: proximo, dicas, porLado } = exercicio(e.exercicio)
    const a = AVALIADORES[e.exercicio]
    const posicao = personalRef.current && a ? [a.posicao ? `${a.posicao}.` : `${POSICAO[a.vista]} para a câmera.`] : []
    const explicacao = [...posicao, ...dicas.map((d) => `${d}.`)]
    if (e.tipo === 'trabalho') {
      // "Vai!" vem primeiro, para soar junto com o cronômetro; depois o que não coube no descanso.
      const sobras = sobrasRef.current?.exercicio === e.exercicio ? sobrasRef.current.frases.filter((f) => explicacao.includes(f)) : []
      const lado = porLado ? ['Comece pelo lado direito.'] : []
      narrar([...comentario, yoga ? 'Pode começar.' : 'Vai!', `${proximo}.`, ...lado, ...sobras])
      return
    }
    const abertura = e.tipo === 'preparo' ? `Vamos começar. Primeiro: ${proximo}.` : `${yoga ? 'Respire' : 'Descanse'}. A seguir: ${proximo}.`
    // A explicação vai até onde couber antes da contagem "3, 2, 1". Narrada sem adiantamento
    // (primeira etapa ou "Pular"), a etapa já começou a correr.
    const prazo = (e.segundos - 3) * 1000 - (indice === passo.indice ? ouvido : 0)
    const frases = narrar([...comentario, abertura, ...explicacao], performance.now() + prazo)
    sobrasRef.current = { exercicio: e.exercicio, frases }
  }

  // A narração sai um pouco antes da troca, no tempo que a voz leva para começar.
  useEffect(() => {
    const antes = narradoRef.current
    // Já narrada, ou a estimativa de atraso recuou um instante: não repete.
    const repetida = alvo === antes.alvo || (passo.indice === antes.indice && alvo < antes.alvo)
    narradoRef.current = { indice: passo.indice, alvo: repetida ? antes.alvo : alvo }
    if (!repetida) narrarEtapa(alvo)
  }, [alvo, passo.indice])

  // A cada etapa: guarda o resultado do exercício anterior e zera o personal.
  useEffect(() => {
    const registro = anteriorRef.current === passo.indice ? null : medido(anteriorRef.current)
    if (registro) registrosRef.current = [...registrosRef.current, registro]
    anteriorRef.current = passo.indice
    treinadorRef.current = novoTreinador()
    avisoRef.current = { indice: -1, restante: 0 }
    metadeRef.current = false
    setVisao(VISAO_INICIAL)
    if (!etapas[passo.indice]) setRegistros(registrosRef.current)
  }, [passo.indice, etapas])

  useEffect(() => {
    if (!metadeFala || !ex || metadeRef.current) return
    metadeRef.current = true
    // A troca de lado não pode se perder; o lembrete da metade só sai com a voz livre.
    if (ex.porLado) falarNaVez('Agora o lado esquerdo.', 'urgente')
    else falarSeLivre(`Metade. ${ex.dicas[2]}.`)
  }, [metadeFala])

  // O cronômetro em voz alta: avisos pelo caminho e a contagem final, número por número.
  useEffect(() => {
    if (!tempo || pausado) return
    // A estimativa de atraso pode oscilar 1 s: cada número sai uma vez só. Um salto maior é a
    // etapa recomeçando ("Voltar" no preparo), e aí a contagem vale de novo.
    const recuo = restanteFala - avisoRef.current.restante
    if (avisoRef.current.indice === passo.indice && recuo >= 0 && recuo <= 1) return
    avisoRef.current = { indice: passo.indice, restante: restanteFala }
    // A contagem final tem hora certa; os avisos esperam a frase acabar e, no descanso, a explicação.
    if (/^\d+$/.test(tempo)) falarNaVez(tempo, 'urgente')
    else if (etapa!.tipo === 'trabalho') falarNaVez(tempo, 'aviso')
    else falarSeLivre(tempo)
  }, [passo.indice, restanteFala])

  // Na yoga, um lembrete de respiração de tempos em tempos, quando a voz está livre.
  const respiro = yoga && etapa?.tipo === 'trabalho' ? Math.floor(passo.decorrido / 1000 / 20) : 0
  useEffect(() => {
    if (respiro > 0 && restante > 6 && !(ex?.porLado && Math.abs(passo.decorrido / 1000 - etapa!.segundos / 2) < 4)) {
      falarSeLivre(RESPIROS[(passo.indice + respiro) % RESPIROS.length])
    }
  }, [respiro])

  // Na caminhada longa, um lembrete a cada 5 minutos.
  const blocoDe5Min = etapa?.tipo === 'trabalho' && etapa.segundos > 300 ? Math.floor(passo.decorrido / 1000 / 300) : 0
  useEffect(() => {
    if (blocoDe5Min > 0) falarNaVez(`Muito bem. Faltam ${Math.ceil(restante / 60)} minutos.`, 'aviso')
  }, [blocoDe5Min])

  const ir = (indice: number) => setPasso({ indice: Math.max(0, Math.min(etapas.length, indice)), decorrido: 0 })
  /** Vai ao trabalho anterior ou seguinte, pulando os descansos. */
  const vizinho = (sentido: 1 | -1) => {
    let i = passo.indice + sentido
    while (etapas[i] && etapas[i].tipo === 'descanso') i += sentido
    ir(i)
  }

  const fechar = () => {
    if (fim || confirmarSaida) aoFechar()
    else setConfirmarSaida(true)
  }

  const minutos = Math.max(1, Math.round(total / 60))
  const resumo = resumir(registros)
  const salvar = () => {
    atualizar((d) => ({
      ...d,
      treinos: [
        ...d.treinos,
        {
          ...carimbo(),
          exercicio: nome,
          detalhe: [`${minutos} min`, musculo && resumo.reps ? `${resumo.reps} reps` : '', resumo.simetria === null ? '' : `simetria ${resumo.simetria}%`].filter(Boolean).join(' · '),
          // A meta de 150 minutos é de atividade moderada; a yoga suave é leve.
          minutos: yoga ? undefined : minutos,
          simetria: resumo.simetria ?? undefined,
          planoDia,
        },
      ],
    }))
    aoFechar()
  }

  const titulo =
    !etapa ? ''
    : etapa.tipo === 'descanso' ? 'Descanse'
    : etapa.tipo === 'preparo' ? 'Prepare-se'
    : !ex?.porLado ? 'Trabalhe'
    : metade ? 'Lado esquerdo'
    : 'Lado direito'

  // Sem câmera (bloqueada ou ausente), o vídeo que ensina continua grande e o tempo conduz.
  const semImagem = status === 'erro'
  const acompanhando = etapa?.tipo === 'trabalho' && !semImagem
  const situacao: Situacao = acompanhando ? visao.situacao : semImagem ? 'tempo' : 'posicao'
  const aviso =
    !etapa ? ''
    : semImagem ? 'Sem câmera: siga o vídeo'
    : etapa.tipo === 'preparo' ? (avaliador?.posicao ?? `${POSICAO[avaliador?.vista ?? 'qualquer']}, a 2 metros`)
    : etapa.tipo === 'descanso' ? (avaliador ? (avaliador.posicao ?? `Próximo: ${posicaoDe(avaliador).toLowerCase()}`) : 'Descanse')
    : !avaliador ? 'Acompanhando pelo tempo'
    : preparando ? 'Preparando a IA…'
    : visao.aviso || 'Acompanhando você'

  return (
    <dialog
      ref={ref}
      className={comCamera ? 'modal player treino-player com-camera' : 'modal player treino-player'}
      aria-labelledby="treino-titulo"
      onCancel={(e) => {
        e.preventDefault()
        fechar()
      }}
      onClose={aoFechar}
    >
      <header>
        <div>
          <h2 id="treino-titulo">{etapa ? etapa.bloco.nome : nome}</h2>
          {etapa && etapa.bloco.voltas > 1 ? (
            <small>
              {serie ? 'Série' : 'Volta'} {etapa.volta} de {etapa.bloco.voltas}
            </small>
          ) : null}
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
          <button className={confirmarSaida && !fim ? 'botao botao--perigo' : 'botao-icone'} onClick={fechar} aria-label="Sair do treino">
            {confirmarSaida && !fim ? 'Sair?' : <Icone nome="close" />}
          </button>
        </span>
      </header>

      {!etapa || !ex ? (
        <div className="player-fim">
          <span className="selo selo--grande">
            <Icone nome="check_circle" tamanho={30} />
          </span>
          <p className="player-titulo">{aoSeguir ? 'Aquecimento concluído' : yoga ? 'Prática concluída' : 'Treino concluído'}</p>
          <p className="player-dose">{minutos} min de atividade</p>
          {resumo.reps ? (
            <p className="player-nota">
              {resumo.reps} reps · {resumo.certas} certas
            </p>
          ) : null}
          {resumo.simetria !== null ? <p className="player-dose">Simetria: {resumo.simetria}%</p> : null}
          {resumo.desiguais.map((r, i) => (
            <p key={i} className="player-nota">
              {r.nome}: {r.simetria!.menor} menos
            </p>
          ))}
          {aoSeguir ? (
            <button className="botao botao--principal botao--largo" onClick={aoSeguir}>
              <Icone nome="play_arrow" /> Ir para as séries
            </button>
          ) : (
            <button className="botao botao--principal botao--largo" onClick={salvar}>
              <Icone nome="save" /> {yoga ? 'Salvar prática' : 'Salvar treino'}
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            className="barra barra-total"
            role="progressbar"
            aria-label="Andamento do treino"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.round(feito)}
          >
            <i style={{ width: `${(feito / total) * 100}%` }} />
          </div>

          {personal ? (
            // Antes e entre os exercícios o vídeo que ensina fica grande; a câmera, embaixo.
            <div className={acompanhando ? 'personal' : 'personal personal--ensinando'}>
              {/* A imagem da câmera nunca é escondida enquanto ligada (bug do Safari). */}
              <div className="hospedeiro" ref={hospedar} />
              <canvas ref={canvasRef} />
              <p className={`aviso-personal aviso-personal--${situacao}`} role="status" aria-live="polite">
                <Icone nome={ICONES[situacao]} tamanho={22} />
                <span>{aviso}</span>
              </p>
              <div className="pip">
                <Demonstracao key={etapa.exercicio} movimento={ex.movimento} titulo={ex.nome} />
              </div>
              {acompanhando && avaliador ? (
                <div className="placar-personal">
                  {avaliador.tipo === 'sustentar' ? <i /> : (
                    <span>
                      <b>{visao.reps}</b> reps
                    </span>
                  )}
                  {visao.simetria !== null ? <span>Simetria {visao.simetria}%</span> : null}
                </div>
              ) : null}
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
            <Demonstracao key={etapa.exercicio} movimento={ex.movimento} titulo={ex.nome} />
          )}

          <p className="player-titulo">{ex.nome}</p>
          {personal && etapa.tipo === 'trabalho' ? null : (
            <ul className="dicas">
              {ex.dicas.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
          <div className={etapa.tipo === 'trabalho' ? 'player-tempo' : 'player-tempo player-tempo--pausa'}>
            <b role="timer">{relogio(restante)}</b>
            <span>
              <strong>{titulo}</strong>
              <small>{etapa.tipo === 'trabalho' ? etapa.bloco.ritmo : `Faltam ${relogio(total - feito)}`}</small>
            </span>
          </div>
          <div className="opcoes">
            <button className="botao" onClick={() => vizinho(-1)} aria-label="Exercício anterior">
              <Icone nome="skip_previous" /> Voltar
            </button>
            <button className="botao botao--principal" onClick={() => setPausado((p) => !p)}>
              <Icone nome={pausado ? 'play_arrow' : 'pause'} /> {pausado ? 'Continuar' : 'Pausar'}
            </button>
            <button className="botao" onClick={() => vizinho(1)} aria-label="Próximo exercício">
              <Icone nome="skip_next" /> Pular
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
