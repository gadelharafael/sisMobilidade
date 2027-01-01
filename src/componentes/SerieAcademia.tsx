// Uma série do Personal online: carga e posição do celular, câmera contando e o resultado.
// Dentro de uma ficha, o resultado dá lugar ao descanso cronometrado.
import { useEffect, useRef, useState } from 'react'
import { PADROES, type Padrao } from '../analise/academia.ts'
import { avaliarCarga, estimarReserva, PASSO, type Reserva } from '../analise/carga.ts'
import type { Fala, Situacao } from '../analise/personal.ts'
import { avancarSerie, novaSerie, resumir, type Resumo } from '../analise/serie.ts'
import type { ExercicioAcademia } from '../dados/academia.ts'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import { demoDe } from '../dados/movimentosAcademia.ts'
import { cameraEscolhida, lerDados, registrarTreino } from '../lib/armazenamento.ts'
import { decimal, lerPeso, relogio } from '../lib/formato.ts'
import { useMusica } from '../lib/musica.ts'
import { calar, falar, falarNaVez, falarSeLivre } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Fonte, type Quadro } from '../pose/usePoseCamera.ts'
import { CampoCarga } from './CampoCarga.tsx'
import { Demonstracao } from './Demonstracao.tsx'
import { FontesDaCamera } from './FontesDaCamera.tsx'
import { Icone } from './Icone.tsx'
import { BotaoMusica } from './Musica.tsx'
import { Palco, type Faixa } from './Palco.tsx'

/** O que ficou de uma série da ficha. `resumo` é null quando foi feita sem câmera. */
export type Feita = { resumo: Resumo | null; peso: number; fonte: Fonte['tipo'] | null }

export type NaFicha = {
  /** Qual série é esta: "2/4". */
  serie: string
  /** Repetições ("8 a 12") ou tempo ("30 s") pretendidos. */
  meta: string
  /** A série anterior deste exercício foi filmada: já começa com a mesma câmera. */
  ligarAoAbrir?: 'frontal' | 'traseira'
  aoConcluir: (feita: Feita) => void
  aoPular: () => void
}

type Visao = {
  comecou: boolean
  situacao: Situacao
  aviso: string
  reps: number
  certas: number
  segundos: number
  tempo: number
  progresso: number
}

const VISAO_INICIAL: Visao = { comecou: false, situacao: 'posicao', aviso: '', reps: 0, certas: 0, segundos: 0, tempo: 0, progresso: 0 }

const RESERVAS: { valor: Reserva; nome: string }[] = [
  { valor: 0, nome: 'Nenhuma' },
  { valor: 1.5, nome: '1 ou 2' },
  { valor: 3, nome: '3 ou mais' },
]

const veredito = (nota: number) =>
  nota >= 9 ? 'Execução excelente' : nota >= 8 ? 'Série muito boa' : nota >= 6 ? 'Dá para melhorar' : 'Reveja a técnica'

/** A primeira fala do vídeo ao abrir a série: o toque que abre já pode dizê-la (o iPhone exige). */
export const falaDeEntrada = (e: ExercicioAcademia) =>
  `${e.nome}. ${PADROES[e.padrao].camera}. ${MOVIMENTOS[demoDe(e.id)].chaves[0].legenda}.`

/** A carga da última série salva deste exercício. */
const ultimaCarga = (nome: string) => lerDados().treinos.findLast((t) => t.exercicio === nome && t.peso)?.peso ?? 0

type Props = { exercicio: ExercicioAcademia; aoVoltar: () => void; ficha?: NaFicha; cargaInicial?: number }

export function SerieAcademia({ exercicio, aoVoltar, ficha, cargaInicial }: Props) {
  const padrao: Padrao = PADROES[exercicio.padrao]
  const sustentar = padrao.tipo === 'sustentar'
  const passo = PASSO[exercicio.equipamento]
  // Nas posturas da ficha, a série acaba sozinha quando o tempo pedido é cumprido.
  const alvoSegundos = ficha && sustentar ? parseInt(ficha.meta, 10) : 0

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const serieRef = useRef(novaSerie())
  const pintadoRef = useRef(0)
  // Série entregue à ficha: ao sair da tela, o resumo falado no descanso não é calado.
  const entregueRef = useRef(false)

  useMusica('academia')
  const [visao, setVisao] = useState(VISAO_INICIAL)
  const [vazia, setVazia] = useState(false)
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [reserva, setReserva] = useState<Reserva | null>(null)
  const [estimada, setEstimada] = useState(false)
  const [salva, setSalva] = useState(false)
  const [carga, setCarga] = useState(() => {
    const inicial = cargaInicial ?? ultimaCarga(exercicio.nome)
    return inicial ? decimal(inicial) : ''
  })
  const peso = passo ? lerPeso(carga) : 0

  useEffect(
    () => () => {
      if (!entregueRef.current) calar()
    },
    [],
  )

  // Correção e contagem entram na vez, sem cortar a frase; o elogio só sai com a voz livre.
  const dizer = (fala: Fala) => {
    if (fala.texto === 'Pode começar') falarNaVez(fala.texto, 'urgente')
    else if (fala.tipo === 'correcao' || fala.tipo === 'contagem') falarNaVez(fala.texto, fala.tipo)
    else falarSeLivre(fala.texto)
  }

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, q.espelhar)
    const s = serieRef.current
    if (s.fim) return
    const tinhaComecado = s.comecou
    // No vídeo gravado não há o que pedir: só contar e corrigir.
    const fala = avancarSerie(s, corpo, q.agora, padrao, camera.fonte === 'video' ? (tipo) => tipo !== 'posicao' : undefined)
    const cumpriu = alvoSegundos > 0 && s.treinador.metades[0].certo >= alvoSegundos * 1000
    if (s.fim || cumpriu) {
      encerrar()
      return
    }
    if (fala) dizer(fala)
    if (s.comecou !== tinhaComecado || q.agora - pintadoRef.current > 150) {
      pintadoRef.current = q.agora
      const t = s.treinador
      setVisao({
        comecou: s.comecou,
        situacao: t.situacao,
        aviso: t.aviso,
        reps: t.reps,
        certas: t.certas,
        segundos: Math.floor(t.metades[0].certo / 1000),
        tempo: s.comecou ? (q.agora - s.inicio) / 1000 : 0,
        progresso: q.progresso ?? 0,
      })
    }
  }

  const camera = usePoseCamera(aoReceber, { aoTerminar: () => encerrar() })
  const { status } = camera
  const ligada = status === 'ligada'
  const doVideo = camera.fonte === 'video'

  const zerar = () => {
    serieRef.current = novaSerie()
    setVisao(VISAO_INICIAL)
    setVazia(false)
    setResumo(null)
    setSalva(false)
  }

  const registrar = (r: Resumo | null) => {
    const detalhe = [
      r ? (sustentar ? `${r.segundos} s` : `${r.reps} reps`) : 'sem câmera',
      peso ? `${decimal(peso)} kg` : '',
      r ? `nota ${r.nota}` : '',
    ]
    registrarTreino({
      exercicio: exercicio.nome,
      detalhe: detalhe.filter(Boolean).join(' · '),
      simetria: r?.simetria ?? undefined,
      peso: peso || undefined,
    })
  }

  const encerrar = () => {
    const r = resumir(serieRef.current, padrao)
    const fonte = camera.fonte
    camera.parar()
    setVisao(VISAO_INICIAL)
    if (sustentar ? !r.segundos : !r.reps) {
      calar()
      setVazia(true)
      return
    }
    if (ficha) {
      // O descanso anuncia o resultado.
      registrar(r)
      entregueRef.current = true
      ficha.aoConcluir({ resumo: r, peso, fonte })
      return
    }
    const sugerida = estimarReserva(r.perda)
    setReserva(sugerida)
    setEstimada(sugerida !== null)
    setResumo(r)
    const quanto = sustentar ? `${r.segundos} segundos` : `${r.reps} ${r.reps === 1 ? 'repetição' : 'repetições'}`
    falarNaVez(`Série encerrada. ${quanto}. Nota ${r.nota}.`, 'urgente')
  }

  const comecar = (fonte: Fonte = { tipo: cameraEscolhida() }, anuncio = `${padrao.camera}. Pare na posição inicial para começar.`) => {
    zerar()
    // A primeira fala precisa sair de um toque (iPhone).
    falar(fonte.tipo === 'video' ? 'Analisando o vídeo.' : anuncio)
    void camera.ligar(fonte)
  }

  useEffect(() => {
    // Sem câmera ligada ao abrir, quem fala é o vídeo que ensina o exercício.
    if (ficha?.ligarAoAbrir) comecar({ tipo: ficha.ligarAoAbrir }, 'Próxima série. Pare na posição inicial.')
    // Só ao abrir a série.
  }, [])

  const cancelar = () => {
    camera.parar()
    calar()
    zerar()
  }

  const semCamera = () => {
    registrar(null)
    ficha!.aoConcluir({ resumo: null, peso, fonte: null })
  }

  const topo = (
    <header className="topo-serie">
      <button
        className="botao-icone"
        onClick={() => {
          calar()
          aoVoltar()
        }}
        aria-label={ficha ? 'Voltar à ficha' : 'Voltar à lista de exercícios'}
      >
        <Icone nome="arrow_back" />
      </button>
      <h2>{exercicio.nome}</h2>
      {ficha ? (
        <span className="meta-serie">
          {ficha.serie} · {ficha.meta}
        </span>
      ) : null}
      <BotaoMusica />
    </header>
  )

  if (resumo) {
    const avaliacao = sustentar
      ? null
      : avaliarCarga({ peso, reps: resumo.reps, reserva, nota: resumo.nota, equipamento: exercicio.equipamento })
    const indicadores = sustentar
      ? [{ valor: `${resumo.segundos} s`, nome: 'no alinhamento' }]
      : [
          { valor: resumo.reps, nome: 'reps' },
          { valor: resumo.certas, nome: 'certas' },
          { valor: resumo.amplitude === null ? '–' : `${resumo.amplitude}%`, nome: 'amplitude' },
          { valor: resumo.simetria === null ? '–' : `${resumo.simetria}%`, nome: 'simetria' },
        ]
    const salvar = () => {
      registrar(resumo)
      setSalva(true)
    }

    return (
      <div className="tela-fim">
        {topo}
        <section className="cartao resultado-serie" aria-label="Resultado da série">
          <div className="placar-serie">
            <p className="nota-serie">
              <b>{resumo.nota}</b> de 10
            </p>
            <h3>{veredito(resumo.nota)}</h3>
            <ul className="kpis-serie" style={{ gridTemplateColumns: `repeat(${indicadores.length}, minmax(0, 1fr))` }}>
              {indicadores.map((i) => (
                <li key={i.nome}>
                  <b>{i.valor}</b>
                  <span>{i.nome}</span>
                </li>
              ))}
            </ul>
            {resumo.forca !== null && resumo.retorno !== null ? (
              <p className="nota">
                Força {decimal(resumo.forca)} s · volta {decimal(resumo.retorno)} s
              </p>
            ) : null}
            {resumo.correcoes.length ? (
              resumo.correcoes.slice(0, 2).map(([texto, vezes]) => (
                <p key={texto} className="ajuste">
                  <Icone nome="warning" tamanho={16} />
                  <span>
                    {texto} ({vezes}×)
                  </span>
                </p>
              ))
            ) : (
              <p className="ajuste">
                <Icone nome="check_circle" tamanho={16} />
                <span>Nenhuma correção</span>
              </p>
            )}
          </div>

          {avaliacao ? (
            <div className="carga-serie">
              <fieldset>
                <legend>Quantas ainda faria?</legend>
                <div className="reserva">
                  {RESERVAS.map((o) => (
                    <button
                      key={o.valor}
                      className="chip"
                      aria-pressed={reserva === o.valor}
                      onClick={() => {
                        setReserva(o.valor)
                        setEstimada(false)
                      }}
                    >
                      {o.nome}
                    </button>
                  ))}
                </div>
              </fieldset>
              {estimada ? <p className="nota">Marcado pelo seu ritmo: confira</p> : null}
              <p className="carga-frase">{avaliacao.frase}</p>
              <p className="nota">
                {avaliacao.maximo ? `Máximo estimado: ${decimal(avaliacao.maximo)} kg` : `Série para ${avaliacao.zona}`}
              </p>
            </div>
          ) : null}
        </section>

        <div className="controles">
          <button className="botao botao--principal" onClick={salvar} disabled={salva}>
            <Icone nome={salva ? 'check_circle' : 'save'} tamanho={18} /> {salva ? 'Salva' : 'Salvar'}
          </button>
          {/* Depois de um vídeo, volta para escolher outro; na câmera, já recomeça. */}
          <button className="botao" onClick={() => (camera.fonte === 'video' ? zerar() : comecar())}>
            <Icone nome="restart_alt" tamanho={18} /> Outra série
          </button>
          <button className="botao" onClick={aoVoltar}>
            <Icone nome="fitness_center" tamanho={18} /> Exercícios
          </button>
        </div>
      </div>
    )
  }

  const faixa: Faixa = !ligada
    ? vazia
      ? { tom: 'alerta', icone: 'warning', texto: 'Nenhuma repetição contada' }
      : { tom: 'guia', icone: 'videocam', texto: padrao.camera }
    : visao.situacao === 'corrigir'
      ? { tom: 'alerta', icone: 'warning', texto: visao.aviso }
      : visao.situacao === 'certo'
        ? { tom: 'ok', icone: 'check_circle', texto: visao.aviso }
        : doVideo
          ? { tom: 'guia', icone: 'video_file', texto: 'Analisando o vídeo' }
          : { tom: 'guia', icone: 'accessibility_new', texto: visao.aviso || 'Apareça na imagem' }

  const cuidados = (
    <>
      {exercicio.apoio ? <p className="cuidado">Use travas ou peça apoio</p> : null}
      {exercicio.lombar ? <p className="cuidado">Abdômen firme protege a lombar</p> : null}
    </>
  )
  const video = demoDe(exercicio.id)
  // Antes de ligar a câmera, o vídeo ensina em voz alta; depois quem fala é o personal.
  const ensinando = !ficha?.ligarAoAbrir && (status === 'desligada' || status === 'erro')

  return (
    <div className="tela-camera tela-serie" data-camera={ligada ? 'ligada' : 'desligada'}>
      {topo}
      <Palco
        hospedar={camera.hospedar}
        canvasRef={canvasRef}
        status={status}
        preparando={camera.preparando}
        erro={camera.erro}
        gravado={doVideo}
        convite={padrao.confere}
        passo={doVideo && visao.progresso ? `${Math.round(visao.progresso * 100)}%` : undefined}
        demo={
          <div className="preparo">
            <Demonstracao
              movimento={video}
              titulo={exercicio.nome}
              narrar={ensinando}
              abertura={`${exercicio.nome}. ${padrao.camera}.`}
              umaVez
            />
            {cuidados}
          </div>
        }
        faixa={faixa}
        aoLigar={() => comecar()}
        opcoes={
          <FontesDaCamera aoEscolher={comecar}>
            {ficha ? (
              <>
                <button className="botao" onClick={semCamera}>
                  <Icone nome="check_circle" tamanho={18} /> Sem câmera
                </button>
                <button className="botao" onClick={ficha.aoPular}>
                  <Icone nome="skip_next" tamanho={18} /> Pular
                </button>
              </>
            ) : null}
          </FontesDaCamera>
        }
      >
        {ligada ? (
          <div className="pip pip--serie">
            <Demonstracao movimento={video} titulo={exercicio.nome} />
          </div>
        ) : null}
        {ligada && visao.comecou ? (
          <div className="marcadores">
            <div className="marcador">
              <span>{sustentar ? 'No alinhamento' : 'Repetições'}</span>
              <b>{sustentar ? visao.segundos : visao.reps}</b>
              <small>{sustentar ? 'segundos' : `${visao.certas} ${visao.certas === 1 ? 'certa' : 'certas'}`}</small>
            </div>
            <div className="marcador">
              <span>Tempo</span>
              <b>{relogio(visao.tempo)}</b>
              <small>{peso ? `${decimal(peso)} kg` : 'da série'}</small>
            </div>
          </div>
        ) : null}
      </Palco>

      <div className="controles">
        {status === 'desligada' || status === 'erro' ? (
          passo ? <CampoCarga equipamento={exercicio.equipamento} passo={passo} valor={carga} aoMudar={setCarga} /> : null
        ) : (
          <>
            <button className="botao botao--principal" onClick={encerrar} disabled={!ligada}>
              <Icone nome="stop_circle" tamanho={18} /> {doVideo ? 'Ver resultado' : 'Encerrar série'}
            </button>
            <button className="botao" onClick={cancelar}>
              <Icone nome="close" tamanho={18} /> Cancelar
            </button>
          </>
        )}
      </div>

      <aside className="lateral lateral--serie">
        <div className="cartao">
          <p className="contador">
            <b>{sustentar ? visao.segundos : visao.reps}</b>
            <span>{sustentar ? 'segundos no alinhamento' : `repetições · ${visao.certas} certas`}</span>
          </p>
        </div>
        <div className="cartao">
          <h3>A câmera confere</h3>
          <p className="nota">{padrao.confere}</p>
          {/* Com a câmera desligada os cuidados já estão sobre a imagem. */}
          {ligada ? cuidados : null}
        </div>
      </aside>
    </div>
  )
}
