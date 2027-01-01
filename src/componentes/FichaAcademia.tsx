// Uma ficha inteira: série a série, cada uma avaliada pela câmera, com descanso cronometrado.
import { useEffect, useRef, useState } from 'react'
import { PADROES } from '../analise/academia.ts'
import { avaliarPelaMeta, PASSO } from '../analise/carga.ts'
import { EXERCICIOS_ACADEMIA, type ExercicioAcademia } from '../dados/academia.ts'
import type { Ficha, ItemFicha } from '../dados/fichas.ts'
import { minutosDoBloco, type Bloco } from '../dados/treinos.ts'
import { registrarTreino } from '../lib/armazenamento.ts'
import { decimal, lerPeso, relogio } from '../lib/formato.ts'
import { prepararMusica, useMusica } from '../lib/musica.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { calar, falar, falarNaVez, falarSeLivre } from '../lib/voz.ts'
import { CampoCarga } from './CampoCarga.tsx'
import { Icone } from './Icone.tsx'
import { BotaoMusica } from './Musica.tsx'
import { falaDeEntrada, SerieAcademia, type Feita } from './SerieAcademia.tsx'
import { TreinoPlayer } from './TreinoPlayer.tsx'

type Registro = Feita & { item: number }
type Fase = 'lista' | 'aquecimento' | 'serie' | 'descanso' | 'fim'
/** `iniciar` pula a lista e já começa (o treino montado mostra a lista antes). `planoDia` é o dia
 * da série do mês que este treino cumpre. */
type Props = { ficha: Ficha; aoVoltar: () => void; aquecimento?: Bloco[]; iniciar?: boolean; planoDia?: string }

const achar = (id: string) => EXERCICIOS_ACADEMIA.find((e) => e.id === id)!

const media = (notas: number[]) => (notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : null)
const notasDe = (feitas: Registro[]) => feitas.flatMap((f) => (f.resumo ? [f.resumo.nota] : []))

export function FichaAcademia({ ficha, aoVoltar, aquecimento, iniciar = false, planoDia }: Props) {
  const [fase, setFase] = useState<Fase>(!iniciar ? 'lista' : aquecimento ? 'aquecimento' : 'serie')
  const [pos, setPos] = useState({ item: 0, serie: 0 })
  const [feitas, setFeitas] = useState<Registro[]>([])
  const [cargas, setCargas] = useState<Record<string, number>>({})
  const [minutos, setMinutos] = useState(0)
  const inicioRef = useRef(0)
  const aquecidoRef = useRef(false)

  const item = ficha.itens[Math.min(pos.item, ficha.itens.length - 1)]
  const exercicio = achar(item.exercicio)
  const ultima = feitas.at(-1)
  // A música acompanha o treino inteiro, do aquecimento ao resumo; a lista ainda é sem som.
  useMusica('academia', fase !== 'lista')

  // Chegando direto ao treino, o relógio começa na abertura.
  useEffect(() => {
    if (iniciar) inicioRef.current ||= Date.now()
  }, [iniciar])

  const comecar = () => {
    inicioRef.current ||= Date.now()
    prepararMusica('academia')
    if (aquecimento && !aquecidoRef.current) {
      falar('Vamos aquecer.')
      setFase('aquecimento')
      return
    }
    falar(falaDeEntrada(exercicio))
    setFase('serie')
  }

  const aqueceu = () => {
    aquecidoRef.current = true
    falar(falaDeEntrada(exercicio))
    setFase('serie')
  }

  const terminar = (todas: Registro[]) => {
    if (!todas.length) {
      aoVoltar()
      return
    }
    const total = Math.min(120, Math.max(1, Math.round((Date.now() - inicioRef.current) / 60_000)))
    const nota = media(notasDe(todas))
    registrarTreino({
      exercicio: `Ficha ${ficha.nome}`,
      detalhe: [`${todas.length} séries`, `${total} min`, nota === null ? '' : `nota ${nota}`].filter(Boolean).join(' · '),
      minutos: total,
      planoDia,
    })
    setMinutos(total)
    setFase('fim')
  }

  // Falado depois que a última série sai da tela (ela cala a voz ao sair).
  useEffect(() => {
    if (fase === 'fim') falar('Treino concluído. Muito bem!')
  }, [fase])

  const concluir = (feita: Feita) => {
    const todas = [...feitas, { ...feita, item: pos.item }]
    setFeitas(todas)
    setCargas((c) => ({ ...c, [exercicio.id]: feita.peso }))
    const proxima = pos.serie + 1 < item.series ? { item: pos.item, serie: pos.serie + 1 } : { item: pos.item + 1, serie: 0 }
    setPos(proxima)
    if (proxima.item >= ficha.itens.length) terminar(todas)
    else setFase('descanso')
  }

  const pular = () => {
    const proximo = pos.item + 1
    setPos({ item: proximo, serie: 0 })
    if (proximo >= ficha.itens.length) terminar(feitas)
    else falar(falaDeEntrada(achar(ficha.itens[proximo].exercicio)))
  }

  // Sair do aquecimento volta à lista; no fim dele, segue para as séries.
  if (fase === 'aquecimento' && aquecimento)
    return <TreinoPlayer plano={aquecimento} nome="Aquecimento" tema="academia" aoFechar={() => setFase('lista')} aoSeguir={aqueceu} />

  if (fase === 'serie')
    return (
      <SerieAcademia
        key={`${pos.item}-${pos.serie}`}
        exercicio={exercicio}
        aoVoltar={() => setFase('lista')}
        cargaInicial={cargas[exercicio.id]}
        ficha={{
          serie: `${pos.serie + 1}/${item.series}`,
          meta: item.reps,
          ligarAoAbrir: ultima?.item === pos.item && ultima.fonte && ultima.fonte !== 'video' ? ultima.fonte : undefined,
          aoConcluir: concluir,
          aoPular: pular,
        }}
      />
    )

  if (fase === 'descanso' && ultima) {
    const anterior = ficha.itens[ultima.item]
    return (
      <Descanso
        segundos={anterior.descanso}
        feita={ultima}
        exercicio={achar(anterior.exercicio)}
        meta={anterior.reps}
        aSeguir={`${exercicio.nome} · série ${pos.serie + 1} de ${item.series}`}
        // A carga só se ajusta aqui quando a próxima série é do mesmo exercício.
        aoMudarCarga={ultima.item === pos.item ? (peso) => setCargas((c) => ({ ...c, [exercicio.id]: peso })) : undefined}
        aoSeguir={() => setFase('serie')}
        aoSair={() => setFase('lista')}
      />
    )
  }

  if (fase === 'fim') {
    const nota = media(notasDe(feitas))
    const porExercicio = ficha.itens.flatMap((it, i) => {
      const dele = feitas.filter((f) => f.item === i)
      return dele.length ? [{ nome: achar(it.exercicio).nome, series: dele.length, nota: media(notasDe(dele)) }] : []
    })
    return (
      <div className="tela-fim">
        <Topo titulo={ficha.nome} aoVoltar={aoVoltar} />
        <section className="cartao resultado-serie" aria-label="Resultado do treino">
          <div className="placar-serie">
            <p className="nota-serie">
              <b>{nota ?? '–'}</b> de 10
            </p>
            <h3>Treino concluído</h3>
            <ul className="kpis-serie" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <li>
                <b>{feitas.length}</b>
                <span>séries</span>
              </li>
              <li>
                <b>{porExercicio.length}</b>
                <span>exercícios</span>
              </li>
              <li>
                <b>{minutos}</b>
                <span>min</span>
              </li>
            </ul>
            <ul className="linhas">
              {porExercicio.map((e) => (
                <li key={e.nome}>
                  <span>{e.nome}</span>
                  <b>{e.nota === null ? `${e.series} séries` : `nota ${e.nota}`}</b>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <div className="controles">
          <button className="botao botao--principal" onClick={aoVoltar}>
            <Icone nome="check_circle" tamanho={18} /> Concluir
          </button>
        </div>
      </div>
    )
  }

  const emAndamento = feitas.length > 0
  return (
    <div className="tela-fim">
      {/* Com o treino começado, sair passa pelo resumo para não perder o registro. */}
      <Topo titulo={ficha.nome} aoVoltar={() => (emAndamento ? terminar(feitas) : aoVoltar())} />
      <p className="nota centro">Cada série é filmada e avaliada</p>
      <ul className="linhas linhas--ficha">
        {aquecimento ? (
          <li className={aquecidoRef.current ? 'feito' : undefined}>
            <Icone nome={aquecidoRef.current ? 'check_circle' : 'accessibility_new'} tamanho={16} />
            <span>Aquecimento guiado</span>
            <b>{aquecimento.reduce((t, b) => t + minutosDoBloco(b), 0)} min</b>
          </li>
        ) : null}
        {ficha.itens.map((it: ItemFicha, i) => (
          <li key={it.exercicio} className={i < pos.item ? 'feito' : emAndamento && i === pos.item ? 'atual' : undefined}>
            <Icone nome={i < pos.item ? 'check_circle' : 'fitness_center'} tamanho={16} />
            <span>{achar(it.exercicio).nome}</span>
            <b>
              {it.series} × {it.reps}
            </b>
          </li>
        ))}
      </ul>
      <div className="controles">
        <button className="botao botao--principal" onClick={comecar}>
          <Icone nome="play_arrow" tamanho={18} /> {emAndamento ? 'Continuar' : 'Começar treino'}
        </button>
        {emAndamento ? (
          <button className="botao" onClick={() => terminar(feitas)}>
            <Icone nome="stop_circle" tamanho={18} /> Encerrar
          </button>
        ) : null}
      </div>
    </div>
  )
}

function Topo({ titulo, aoVoltar }: { titulo: string; aoVoltar: () => void }) {
  return (
    <header className="topo-serie">
      <button
        className="botao-icone"
        onClick={() => {
          calar()
          aoVoltar()
        }}
        aria-label="Voltar"
      >
        <Icone nome="arrow_back" />
      </button>
      <h2>{titulo}</h2>
      <BotaoMusica />
    </header>
  )
}

type PropsDescanso = {
  segundos: number
  feita: Registro
  /** O exercício da série que acabou. */
  exercicio: ExercicioAcademia
  meta: string
  aSeguir: string
  aoMudarCarga?: (peso: number) => void
  aoSeguir: () => void
  aoSair: () => void
}

/** O resultado da série e a contagem até a próxima, que começa sozinha. */
function Descanso({ segundos, feita, exercicio, meta, aSeguir, aoMudarCarga, aoSeguir, aoSair }: PropsDescanso) {
  const sustentar = PADROES[exercicio.padrao].tipo === 'sustentar'
  const passo = PASSO[exercicio.equipamento]
  const { resumo, peso } = feita
  const [fim, setFim] = useState(() => Date.now() + segundos * 1000)
  const [resta, setResta] = useState(segundos)
  const [carga, setCarga] = useState(() => (peso ? decimal(peso) : ''))
  const avisadoRef = useRef(false)
  const seguirRef = useRef(aoSeguir)
  useTelaLigada()

  useEffect(() => {
    seguirRef.current = aoSeguir
  })

  useEffect(() => {
    const serie = !resumo
      ? ''
      : sustentar
        ? `${resumo.segundos} segundos. Nota ${resumo.nota}. `
        : `${resumo.reps} ${resumo.reps === 1 ? 'repetição' : 'repetições'}. Nota ${resumo.nota}. `
    // A última contagem da série pode terminar antes.
    falarNaVez(`${serie}Descanse ${segundos} segundos.`, 'urgente')
    // Só ao começar o descanso.
  }, [])

  useEffect(() => {
    const contar = () => {
      const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000))
      setResta(s)
      if (s === 10 && !avisadoRef.current) {
        avisadoRef.current = true
        falarSeLivre('10 segundos')
      }
      if (s === 0) {
        clearInterval(relogioId)
        seguirRef.current()
      }
    }
    const relogioId = window.setInterval(contar, 250)
    return () => clearInterval(relogioId)
  }, [fim])

  const carregada =
    resumo && !sustentar
      ? avaliarPelaMeta({ peso, reps: resumo.reps, meta, nota: resumo.nota, equipamento: exercicio.equipamento })
      : null
  const correcao = resumo?.correcoes[0]

  return (
    <div className="tela-fim">
      <Topo titulo="Descanso" aoVoltar={aoSair} />
      <section className="cartao resultado-serie" aria-label="Descanso">
        <div className="placar-serie">
          <p className="relogio-grande" role="timer" aria-live="off">
            {relogio(resta)}
          </p>
          {resumo ? (
            <>
              <p className="ajuste">
                <span>
                  {sustentar ? `${resumo.segundos} s` : `${resumo.reps} reps · ${resumo.certas} certas`} · nota {resumo.nota}
                </span>
              </p>
              <p className="ajuste">
                <Icone nome={correcao ? 'warning' : 'check_circle'} tamanho={16} />
                <span>{correcao ? correcao[0] : 'Nenhuma correção'}</span>
              </p>
            </>
          ) : (
            <p className="ajuste">
              <Icone nome="check_circle" tamanho={16} />
              <span>Série feita</span>
            </p>
          )}
          {carregada ? <p className="carga-frase">{carregada}</p> : null}
          {passo && aoMudarCarga ? (
            <CampoCarga
              equipamento={exercicio.equipamento}
              passo={passo}
              valor={carga}
              aoMudar={(v) => {
                setCarga(v)
                aoMudarCarga(lerPeso(v))
              }}
            />
          ) : null}
          <p className="nota">A seguir: {aSeguir}</p>
        </div>
      </section>
      <div className="controles">
        <button className="botao" onClick={() => setFim((f) => f + 15_000)}>
          <Icone nome="add" tamanho={18} /> 15 s
        </button>
        <button className="botao botao--principal" onClick={aoSeguir}>
          <Icone nome="skip_next" tamanho={18} /> Começar já
        </button>
      </div>
    </div>
  )
}
