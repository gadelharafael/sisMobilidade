// Um tema de treino: escolha o tempo e a intensidade e o app monta o treino completo pelo perfil
// (idade, peso e altura). Cada tema também guarda o que já vem pronto. A lombar é protegida pela
// escolha dos exercícios, sem perguntar nada.
import { useState } from 'react'
import { PADROES } from '../analise/academia.ts'
import { AvisoSilencioso } from '../componentes/AvisoSilencioso.tsx'
import { CardioPlayer } from '../componentes/CardioPlayer.tsx'
import { DadosDoCorpo } from '../componentes/DadosDoCorpo.tsx'
import { Demonstracao } from '../componentes/Demonstracao.tsx'
import { FichaAcademia } from '../componentes/FichaAcademia.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { falarPrevia, PreviaVideos, type ItemPrevia, type Previa } from '../componentes/PreviaVideos.tsx'
import { Respiracao, type PassoDaRespiracao } from '../componentes/Respiracao.tsx'
import { falaDeEntrada, SerieAcademia } from '../componentes/SerieAcademia.tsx'
import { TecnicaCardio } from '../componentes/TecnicaCardio.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { EXERCICIOS_ACADEMIA, GRUPOS, type ExercicioAcademia, type Grupo } from '../dados/academia.ts'
import { duracaoDe, roteiroDe, TREINOS_CARDIO, type Modalidade, type TreinoCardio } from '../dados/cardio.ts'
import { FICHAS, type Ficha } from '../dados/fichas.ts'
import {
  cardioDe,
  DURACOES,
  fichaDe,
  FOCOS_ACADEMIA,
  FOCOS_CALISTENIA,
  metDe,
  PLANOS,
  respiracaoDe,
  type Duracao,
  type Pedido,
  type Tipo,
} from '../dados/gerador.ts'
import { demoDe } from '../dados/movimentosAcademia.ts'
import { calorias, INTENSIDADES, intensidadeIndicada, poupar, zonaCardiaca, type Intensidade } from '../dados/perfil.ts'
import { TECNICAS } from '../dados/respiracao.ts'
import { exercicio, minutosDoBloco, montarSessao, segundosDe, type Bloco, type IdBloco } from '../dados/treinos.ts'
import { atualizar, useDados } from '../lib/armazenamento.ts'
import { falar } from '../lib/voz.ts'
import { carregarModelo } from '../pose/modelo.ts'
import { Exercicios } from './Exercicios.tsx'

export type Secao = 'montar' | 'exercicios' | 'fichas' | 'tecnicas' | 'prontos'

type Info = { titulo: string; secoes: [Secao, string][]; fontes: string; base: string[] }

const TEMAS: Record<Tipo, Info> = {
  lombar: {
    titulo: 'Treino lombar',
    secoes: [['montar', 'Montar treino'], ['exercicios', 'Exercícios']],
    fontes: 'Fontes: McGill, OMS, ACSM',
    base: ['Core firme protege a coluna', 'McGill: 3 exercícios-base', 'Devagar e sem prender o ar', 'Caminhar também ajuda', 'Constância vale mais que força'],
  },
  calistenia: {
    titulo: 'Calistenia',
    secoes: [],
    fontes: 'Fontes: OMS, ACSM 2026',
    base: ['OMS: 150 a 300 min por semana', 'Força 2 vezes ou mais/semana', 'Peso do corpo vale', 'Não precisa treinar até falhar', 'Intervalos poupam tempo'],
  },
  yoga: {
    titulo: 'Yoga',
    secoes: [],
    fontes: 'Fonte: revisão Cochrane, 2022',
    base: ['Posturas sem forçar o fim', 'Não prenda a respiração', 'Árvore: pé nunca no joelho', 'Cachorro: pode dobrar o joelho', 'Não conta nos 150 min da OMS'],
  },
  academia: {
    titulo: 'Academia',
    secoes: [['montar', 'Montar treino'], ['fichas', 'Fichas'], ['exercicios', 'Exercícios']],
    fontes: 'Fontes: ACSM 2026, Morton 2018',
    base: ['Músculo: ~10 séries/semana', 'Cada grupo 2 vezes por semana', 'Aumente a carga aos poucos', 'Proteína: 1,6 g/kg por dia', 'Doença nos rins? Pergunte'],
  },
  respiracao: {
    titulo: 'Respiração',
    secoes: [['montar', 'Montar sessão'], ['tecnicas', 'Técnicas']],
    fontes: 'Fontes: Balban 2023, Laborde',
    base: ['Suspiro 5 min/dia: bom humor', 'Lenta: ajuda a desacelerar', 'Tontura? Respire normal', 'Nunca dirigindo ou na água', 'Doença no pulmão? Pergunte'],
  },
  corrida: {
    titulo: 'Corrida',
    secoes: [['montar', 'Montar treino'], ['prontos', 'Prontos']],
    fontes: 'Fontes: OMS, ACSM, Tanaka',
    base: ['Zonas pela idade (Tanaka)', 'Aumente 10% por semana', 'Cadência perto de 170 a 180', 'Tênis confortável ajuda', 'Falta de ar fora do normal: pare'],
  },
  bike: {
    titulo: 'Bike',
    secoes: [['montar', 'Montar treino'], ['prontos', 'Prontos']],
    fontes: 'Fontes: OMS, ACSM, Tanaka',
    base: ['Zonas pela idade (Tanaka)', 'Selim na altura do quadril', 'Cadência de 70 a 90 rpm', 'Capacete sempre na rua', 'Falta de ar fora do normal: pare'],
  },
}

const ICONES_BLOCO: Record<IdBloco, NomeIcone> = {
  aquecimento: 'accessibility_new',
  coluna: 'orthopedics',
  musculo: 'fitness_center',
  queima: 'local_fire_department',
  core: 'self_improvement',
  caminhada: 'directions_walk',
  volta: 'airline_seat_flat',
  chegada: 'air',
  emPe: 'accessibility_new',
  chao: 'spa',
  relaxar: 'bedtime',
  analise: 'motion_sensor_active',
}

const achar = (id: string) => EXERCICIOS_ACADEMIA.find((e) => e.id === id)!

const itensDoBloco = (bloco: Bloco): ItemPrevia[] => bloco.exercicios.map((id) => exercicio(id))

function itemDaAcademia(e: ExercicioAcademia): ItemPrevia {
  const { camera, confere } = PADROES[e.padrao]
  return { nome: e.nome, movimento: demoDe(e.id), dicas: [camera, confere] }
}

/** O treino montado, conforme o tema. */
function montar(tema: Tipo, p: Pedido) {
  if (tema === 'lombar' || tema === 'calistenia' || tema === 'yoga') {
    const plano = PLANOS[tema](p)
    return { tipo: 'blocos' as const, plano, minutos: Math.round(segundosDe(montarSessao(plano)) / 60) }
  }
  if (tema === 'academia') return { tipo: 'ficha' as const, ...fichaDe(p) }
  if (tema === 'respiracao') {
    const passos = respiracaoDe(p).map((x): PassoDaRespiracao => ({ tecnica: TECNICAS.find((t) => t.id === x.tecnica)!, minutos: x.minutos }))
    return { tipo: 'respiracao' as const, passos, minutos: p.minutos }
  }
  const treino = cardioDe(tema, p)
  return { tipo: 'cardio' as const, treino, minutos: Math.round(duracaoDe(treino) / 60) }
}

type Montado = ReturnType<typeof montar>

type Sessao =
  | { tipo: 'guiado'; plano: Bloco[]; nome: string; yoga?: boolean; musculo?: boolean }
  | { tipo: 'ficha'; ficha: Ficha; aquecimento?: Bloco[]; iniciar: boolean }
  | { tipo: 'serie'; exercicio: ExercicioAcademia }
  | { tipo: 'cardio'; treino: TreinoCardio }
  | { tipo: 'tecnica'; modalidade: Modalidade }
  | { tipo: 'respiracao'; passos: PassoDaRespiracao[] }

export function Area({ tema, secaoInicial = 'montar' }: { tema: Tipo; secaoInicial?: Secao }) {
  const { perfil, personal } = useDados()
  const [secao, setSecao] = useState<Secao>(secaoInicial)
  const [minutos, setMinutos] = useState<Duracao>(30)
  const [escolhida, setEscolhida] = useState<Intensidade | null>(null)
  const [foco, setFoco] = useState('corpo')
  const [grupo, setGrupo] = useState<Grupo>(GRUPOS[0].id)
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [previa, setPrevia] = useState<Previa | null>(null)
  const [editando, setEditando] = useState(false)
  const [verBase, setVerBase] = useState(false)
  const [testouVoz, setTestouVoz] = useState(false)

  const info = TEMAS[tema]
  const fechar = () => setSessao(null)
  const corrida = tema === 'corrida'
  const cardio = corrida || tema === 'bike'

  if (sessao?.tipo === 'ficha') return <FichaAcademia ficha={sessao.ficha} aquecimento={sessao.aquecimento} iniciar={sessao.iniciar} aoVoltar={fechar} />
  if (sessao?.tipo === 'serie') return <SerieAcademia key={sessao.exercicio.id} exercicio={sessao.exercicio} aoVoltar={fechar} />
  if (sessao?.tipo === 'cardio') return <CardioPlayer treino={sessao.treino} aoVoltar={fechar} />
  if (sessao?.tipo === 'tecnica') return <TecnicaCardio modalidade={sessao.modalidade} aoVoltar={fechar} />

  const intensidade = escolhida ?? (perfil ? intensidadeIndicada(perfil) : 'moderada')
  const pedido: Pedido | null = perfil ? { minutos, intensidade, perfil, foco } : null
  const montado = pedido ? montar(tema, pedido) : null
  const focos = tema === 'calistenia' ? FOCOS_CALISTENIA : tema === 'academia' ? FOCOS_ACADEMIA : null

  // O treino é sempre narrado (dá para silenciar dentro dele); falar no toque libera o iPhone.
  const comVoz = (frase: string) => {
    atualizar((d) => ({ ...d, voz: true }))
    falar(frase)
  }

  const comecar = (m: Montado) => {
    // Adianta o download do modelo da câmera.
    if (personal) carregarModelo().catch(() => {})
    if (m.tipo === 'blocos') {
      comVoz(tema === 'yoga' ? 'Preparando a yoga.' : 'Preparando o treino.')
      setSessao({ tipo: 'guiado', plano: m.plano, nome: `${info.titulo} ${m.minutos} min`, yoga: tema === 'yoga', musculo: tema === 'calistenia' })
    } else if (m.tipo === 'ficha') {
      comVoz('Vamos aquecer.')
      setSessao({ tipo: 'ficha', ficha: m.ficha, aquecimento: m.aquecimento, iniciar: true })
    } else if (m.tipo === 'respiracao') {
      comVoz(m.passos[0].tecnica.preparo)
      setSessao({ tipo: 'respiracao', passos: m.passos })
    } else {
      atualizar((d) => ({ ...d, voz: true }))
      setSessao({ tipo: 'cardio', treino: m.treino })
    }
  }

  const ver = (titulo: string, itens: ItemPrevia[], inicio = 0) => {
    falarPrevia(itens[inicio])
    setPrevia({ titulo, itens, inicio })
  }

  const kcal = montado && pedido ? calorias(metDe(tema, pedido), pedido.perfil.peso, montado.minutos) : 0
  const zona = pedido && cardio ? zonaCardiaca(pedido.perfil.idade, intensidade) : null

  return (
    <div className="tela-area">
      <header className="topo-area">
        <a className="botao-icone" href="#inicio" aria-label="Voltar aos treinos">
          <Icone nome="arrow_back" />
        </a>
        <h2>{info.titulo}</h2>
        <button className="botao-icone" onClick={() => setVerBase(true)} aria-label="Em que se baseia">
          <Icone nome="info" />
        </button>
      </header>

      {info.secoes.length ? (
        <div className="secoes" role="group" aria-label="O que fazer">
          {info.secoes.map(([id, nome]) => (
            <button key={id} className="chip" aria-pressed={secao === id} onClick={() => setSecao(id)}>
              {nome}
            </button>
          ))}
          {cardio ? (
            <button className="chip" onClick={() => setSessao({ tipo: 'tecnica', modalidade: tema })}>
              <Icone nome="videocam" tamanho={14} /> Técnica
            </button>
          ) : null}
        </div>
      ) : null}

      {secao === 'montar' && !pedido ? (
        <div className="cartao sem-perfil">
          <p>Informe seus dados para montar</p>
          <button className="botao botao--principal" onClick={() => setEditando(true)}>
            <Icone nome="edit" /> Idade, peso e altura
          </button>
        </div>
      ) : null}

      {secao === 'montar' && pedido && montado ? (
        <div className="montar">
          <div className="escolha" role="group" aria-label="Tempo de treino">
            {DURACOES.map((d) => (
              <button key={d} className="chip" aria-pressed={minutos === d} onClick={() => setMinutos(d)}>
                {d} min
              </button>
            ))}
          </div>
          <div className="escolha" role="group" aria-label="Intensidade">
            {INTENSIDADES.map((i) => (
              <button key={i.id} className="chip" aria-pressed={intensidade === i.id} onClick={() => setEscolhida(i.id)}>
                {i.nome}
              </button>
            ))}
          </div>
          <p className="nota indicada">
            {intensidade === intensidadeIndicada(pedido.perfil) ? 'Indicada para você' : INTENSIDADES.find((i) => i.id === intensidade)!.sinal}
            {poupar(pedido.perfil) ? ' · sem impacto' : ''}
          </p>
          {focos ? (
            <div className="escolha escolha--focos" role="group" aria-label="Foco">
              {focos.map((f) => (
                <button key={f.id} className="chip" aria-pressed={foco === f.id} onClick={() => setFoco(f.id)}>
                  {f.nome}
                </button>
              ))}
            </div>
          ) : null}

          <div className="previa">
            {montado.tipo === 'blocos' ? (
              <ul className="previa-blocos">
                {montado.plano.map((b) => (
                  <li key={b.id}>
                    <button className="cartao previa-bloco" onClick={() => ver(b.nome, itensDoBloco(b))} aria-label={`Ver os vídeos de ${b.nome}`}>
                      <span className="mini">
                        <Icone nome={ICONES_BLOCO[b.id]} tamanho={18} />
                      </span>
                      <span>
                        <b>{b.nome}</b>
                        <small>
                          {minutosDoBloco(b)} min · {b.exercicios.length} {b.exercicios.length === 1 ? 'vídeo' : 'vídeos'}
                          {b.voltas > 1 ? ` · ${b.voltas}x` : ''}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {montado.tipo === 'ficha' ? (
              <ul className="previa-ficha">
                <li>
                  <button onClick={() => ver('Aquecimento', itensDoBloco(montado.aquecimento[0]))}>
                    <Icone nome="accessibility_new" tamanho={15} />
                    <span>Aquecimento guiado</span>
                    <b>{minutosDoBloco(montado.aquecimento[0])} min</b>
                  </button>
                </li>
                {montado.ficha.itens.map((item, i) => (
                  <li key={item.exercicio}>
                    <button onClick={() => ver(montado.ficha.nome, montado.ficha.itens.map((x) => itemDaAcademia(achar(x.exercicio))), i)}>
                      <Icone nome="play_arrow" tamanho={15} />
                      <span>{achar(item.exercicio).nome}</span>
                      <b>
                        {item.series} × {item.reps}
                      </b>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {montado.tipo === 'respiracao' ? (
              <>
                <Demonstracao movimento={exercicio('respiracao').movimento} titulo="Respiração" />
                <ul className="previa-ficha">
                  {montado.passos.map((p) => (
                    <li key={p.tecnica.id}>
                      <div>
                        <Icone nome="air" tamanho={15} />
                        <span>{p.tecnica.nome}</span>
                        <b>{p.minutos} min</b>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {montado.tipo === 'cardio' ? (
              <>
                <Demonstracao movimento={corrida ? 'ac-corrida' : 'ac-bike'} titulo={info.titulo} />
                <ol className="perfil" aria-hidden="true">
                  {montado.treino.trechos.map((t, i) => (
                    <li key={i} data-nivel={t.nivel} style={{ flexGrow: t.segundos }} />
                  ))}
                </ol>
                <ul className="roteiro">
                  {roteiroDe(montado.treino).map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          <div className="opcoes escolhas" role="group" aria-label="Câmera e voz">
            {[true, false].map((v) => (
              <button key={String(v)} className="chip" aria-pressed={personal === v} onClick={() => atualizar((d) => ({ ...d, personal: v }))}>
                {v ? 'Com câmera' : 'Sem câmera'}
              </button>
            ))}
            <button
              className="chip"
              onClick={() => {
                comVoz('A voz está funcionando. Bom treino!')
                setTestouVoz(true)
              }}
            >
              <Icone nome="volume_up" tamanho={14} /> Voz
            </button>
          </div>
          {testouVoz ? <AvisoSilencioso sempre /> : null}

          <button className="botao botao--principal botao--largo botao--comecar" onClick={() => comecar(montado)}>
            <Icone nome="play_arrow" /> Começar · {montado.minutos} min
          </button>
          <p className="nota centro">
            Gasto aproximado: {kcal} kcal{zona ? ` · ${zona[0]}–${zona[1]} bpm` : ''}
          </p>
        </div>
      ) : null}

      {secao === 'exercicios' && tema === 'lombar' ? <Exercicios /> : null}

      {secao === 'exercicios' && tema === 'academia' ? (
        <>
          <div className="grupos" role="group" aria-label="Grupo muscular">
            {GRUPOS.map((g) => (
              <button key={g.id} className="chip" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)}>
                {g.nome}
              </button>
            ))}
          </div>
          <ul className="lista-academia">
            {EXERCICIOS_ACADEMIA.filter((e) => e.grupo === grupo).map((e) => (
              <li key={e.id}>
                <button
                  className="cartao"
                  onClick={() => {
                    falar(falaDeEntrada(e))
                    setSessao({ tipo: 'serie', exercicio: e })
                  }}
                >
                  <span>{e.nome}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {secao === 'fichas' ? (
        <ul className="lista-academia lista-academia--larga">
          {FICHAS.map((f) => (
            <li key={f.id}>
              <button className="cartao" onClick={() => setSessao({ tipo: 'ficha', ficha: f, iniciar: false })}>
                <b>{f.nome}</b>
                <small>{f.resumo}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {secao === 'prontos' ? (
        <ul className="lista-academia lista-academia--larga">
          {TREINOS_CARDIO.filter((t) => t.modalidade === tema).map((t) => (
            <li key={t.id}>
              <button
                className="cartao"
                onClick={() => {
                  atualizar((d) => ({ ...d, voz: true }))
                  setSessao({ tipo: 'cardio', treino: t })
                }}
              >
                <b>{t.nome}</b>
                <small>{t.resumo}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {secao === 'tecnicas' ? (
        <Tecnicas
          aoComecar={(passos) => {
            comVoz(passos[0].tecnica.preparo)
            setSessao({ tipo: 'respiracao', passos })
          }}
        />
      ) : null}

      {previa ? <PreviaVideos key={`${previa.titulo}-${previa.inicio}`} {...previa} aoFechar={() => setPrevia(null)} /> : null}
      {editando ? <DadosDoCorpo aoFechar={() => setEditando(false)} /> : null}
      {verBase ? (
        <Janela titulo={info.titulo} subtitulo="Em que se baseia" aoFechar={() => setVerBase(false)}>
          <ul className="base">
            {info.base.map((linha) => (
              <li key={linha}>
                <Icone nome="check_circle" tamanho={16} />
                <span>{linha}</span>
              </li>
            ))}
          </ul>
          <p className="nota">{info.fontes}</p>
        </Janela>
      ) : null}
      {sessao?.tipo === 'guiado' ? <TreinoPlayer plano={sessao.plano} nome={sessao.nome} yoga={sessao.yoga} musculo={sessao.musculo} aoFechar={fechar} /> : null}
      {sessao?.tipo === 'respiracao' ? <Respiracao passos={sessao.passos} aoFechar={fechar} /> : null}
    </div>
  )
}

const DURACOES_TECNICA = [3, 5, 10]

/** Uma técnica de respiração só, pelo tempo escolhido. */
function Tecnicas({ aoComecar }: { aoComecar: (passos: PassoDaRespiracao[]) => void }) {
  const [tecnica, setTecnica] = useState(TECNICAS[0])
  const [duracao, setDuracao] = useState(5)
  return (
    <div className="montar">
      <ul className="previa-blocos">
        {TECNICAS.map((t) => (
          <li key={t.id}>
            <button className="cartao previa-bloco" aria-pressed={tecnica.id === t.id} onClick={() => setTecnica(t)}>
              <span className="mini">
                <Icone nome="air" tamanho={18} />
              </span>
              <span>
                <b>{t.nome}</b>
                <small>{t.resumo}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="previa">
        <Demonstracao movimento={exercicio('respiracao').movimento} titulo={tecnica.nome} />
      </div>
      <div className="escolha" role="group" aria-label="Duração">
        {DURACOES_TECNICA.map((m) => (
          <button key={m} className="chip" aria-pressed={duracao === m} onClick={() => setDuracao(m)}>
            {m} min
          </button>
        ))}
      </div>
      <button className="botao botao--principal botao--largo" onClick={() => aoComecar([{ tecnica, minutos: duracao }])}>
        <Icone nome="play_arrow" /> Começar · {duracao} min
      </button>
    </div>
  )
}
