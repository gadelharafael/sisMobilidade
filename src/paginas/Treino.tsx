// Aba do dia: o treino, a força para os músculos, a yoga e a respiração, mais a semana e a meta.
import { useState } from 'react'
import { AvisoSilencioso } from '../componentes/AvisoSilencioso.tsx'
import { Demonstracao } from '../componentes/Demonstracao.tsx'
import { EscalaDor } from '../componentes/EscalaDor.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { Respiracao } from '../componentes/Respiracao.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import { TECNICAS, type IdTecnica } from '../dados/respiracao.ts'
import {
  diaDe,
  DIVISOES,
  exercicio,
  META_SEMANAL,
  minutosDoBloco,
  montarSessao,
  NOME_DIA,
  nomeDaDivisao,
  planoDo,
  planoMusculo,
  planoYoga,
  proximaDivisao,
  segundosDe,
  type Bloco,
  type Dia,
  type IdBloco,
  type IdDivisao,
} from '../dados/treinos.ts'
import { atualizar, carimbo, useDados, type TreinoSalvo } from '../lib/armazenamento.ts'
import { falar } from '../lib/voz.ts'
import { carregarModelo } from '../pose/modelo.ts'

type Modo = 'treino' | 'musculo' | 'yoga' | 'respirar'

const MODOS: { id: Modo; nome: string; rodape: string; fontes: string; base: string[] }[] = [
  {
    id: 'treino',
    nome: 'Treino',
    rodape: 'Gordura sai com treino e dieta',
    fontes: 'Fontes: OMS, ACSM, Lancet',
    base: [
      'OMS: 150 a 300 min por semana',
      'Força 2 vezes ou mais/semana',
      'ACSM 2026: peso do corpo vale',
      'Não precisa treinar até falhar',
      'Intervalos poupam tempo',
      'Gordura: a dieta também conta',
      'Caminhe 7 mil passos por dia',
      'Dor aumentando? Pare',
      'Confira o elástico antes',
    ],
  },
  {
    id: 'musculo',
    nome: 'Músculo',
    rodape: 'No lugar do treino do dia',
    fontes: 'Fontes: ACSM 2026, Morton 2018',
    base: [
      'Músculo: ~10 séries/semana',
      'Cada grupo 2 vezes por semana',
      'O treino do dia dá a 2ª vez',
      'Elástico e peso do corpo valem',
      'Aumente a carga aos poucos',
      'Proteína: 1,6 g/kg por dia',
      'Doença nos rins? Pergunte',
      'Começando? Faça só 3 séries',
      'Ombro doeu? Troque o exercício',
    ],
  },
  {
    id: 'yoga',
    nome: 'Yoga',
    rodape: 'Dor aumentando? Saia da pose',
    fontes: 'Fonte: revisão Cochrane, 2022',
    base: [
      'Parecida com outro exercício',
      'Sozinha, o ganho é pequeno',
      'Risco igual ao de outro treino',
      'Dor aumentando? Saia da pose',
      'Não prenda a respiração',
      'Árvore: pé nunca no joelho',
      'Cachorro: pode dobrar o joelho',
      'Não conta nos 150 min da OMS',
    ],
  },
  {
    id: 'respirar',
    nome: 'Respiração',
    rodape: 'Tontura? Respire normal',
    fontes: 'Fontes: Balban 2023, Laborde',
    base: [
      'Suspiro 5 min/dia: bom humor',
      'Quadrada também ajudou',
      'Testado em gente saudável',
      'Lenta: ajuda a desacelerar',
      'Não é remédio para a lombar',
      'Tontura? Respire normal',
      'Nunca dirigindo ou na água',
      'Doença no pulmão? Pergunte',
    ],
  },
]

const ICONES: Record<IdBloco, NomeIcone> = {
  aquecimento: 'accessibility_new',
  forca: 'fitness_center',
  queima: 'local_fire_department',
  core: 'self_improvement',
  caminhada: 'directions_walk',
  volta: 'airline_seat_flat',
  chegada: 'air',
  emPe: 'accessibility_new',
  chao: 'spa',
  relaxar: 'bedtime',
  musculo: 'fitness_center',
}

const ICONES_DIVISAO: Record<IdDivisao, NomeIcone> = { peito: 'fitness_center', costas: 'accessibility_new', bracos: 'front_hand', pernas: 'directions_walk' }

const ICONES_RESPIRACAO: Record<IdTecnica, NomeIcone> = { suspiro: 'air', lenta: 'spa', quadrada: 'timer', barriga: 'self_improvement' }
const DURACOES = [3, 5, 10]

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** Posição na semana, de segunda (0) a domingo (6). */
const naSemana = (data: Date) => (data.getDay() + 6) % 7

function resumoDaSemana(treinos: TreinoSalvo[], hoje: Date) {
  const inicio = new Date(hoje)
  inicio.setHours(0, 0, 0, 0)
  inicio.setDate(inicio.getDate() - naSemana(hoje))
  const daSemana = treinos.filter((t) => Date.parse(t.data) >= inicio.getTime())
  return {
    minutos: daSemana.reduce((total, t) => total + (t.minutos ?? 0), 0),
    feitos: new Set(daSemana.filter((t) => t.exercicio.startsWith('Treino')).map((t) => naSemana(new Date(t.data)))),
  }
}

/** Plano e nome de cada tipo de sessão; com dor forte, só o leve. */
function dadosDaSessao({ modo, leve, divisao }: { modo: Modo; leve: boolean; divisao: IdDivisao }, dia: Dia) {
  if (modo === 'yoga') return { plano: planoYoga(leve), nome: leve ? 'Yoga leve' : 'Yoga', yoga: true }
  if (leve) return { plano: planoDo(dia, true), nome: 'Treino leve' }
  if (modo === 'musculo') return { plano: planoMusculo(divisao), nome: nomeDaDivisao(divisao), musculo: true }
  return { plano: planoDo(dia), nome: `Treino ${dia === 'R' ? 'de recuperação' : dia}` }
}

function PreviaBloco({ bloco, aoFechar }: { bloco: Bloco; aoFechar: () => void }) {
  const [i, setI] = useState(0)
  const ex = exercicio(bloco.exercicios[i])
  const total = bloco.exercicios.length

  return (
    <Janela titulo={bloco.nome} subtitulo={`${i + 1} de ${total}`} aoFechar={aoFechar}>
      <Demonstracao key={ex.movimento} movimento={ex.movimento} titulo={ex.nome} narrar />
      <p className="player-titulo">{ex.nome}</p>
      <AvisoSilencioso />
      <ul className="dicas">
        {ex.dicas.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <div className="opcoes">
        <button className="botao" onClick={() => setI((v) => (v - 1 + total) % total)}>
          <Icone nome="arrow_back" /> Anterior
        </button>
        <button className="botao botao--principal" onClick={() => setI((v) => (v + 1) % total)}>
          Próximo <Icone nome="arrow_forward" />
        </button>
      </div>
    </Janela>
  )
}

export function PaginaTreino() {
  const { treinos, personal } = useDados()
  const [modo, setModo] = useState<Modo>('treino')
  const [previa, setPrevia] = useState<Bloco | null>(null)
  const [checando, setChecando] = useState(false)
  const [testouVoz, setTestouVoz] = useState(false)
  const [verBase, setVerBase] = useState(false)
  const [dor, setDor] = useState<number | null>(null)
  const [sessao, setSessao] = useState<{ modo: Modo; leve: boolean; divisao: IdDivisao } | null>(null)
  const [escolhida, setEscolhida] = useState<IdDivisao | null>(null)
  const [tecnica, setTecnica] = useState(TECNICAS[0])
  const [duracao, setDuracao] = useState(5)
  const [respirando, setRespirando] = useState(false)

  const hoje = new Date()
  const dia = diaDe(hoje)
  const info = MODOS.find((m) => m.id === modo)!
  // Sem escolha, sugere a divisão que vem depois da última feita.
  const divisao = escolhida ?? proximaDivisao(treinos.map((t) => t.exercicio))
  const plano = modo === 'yoga' ? planoYoga() : modo === 'musculo' ? planoMusculo(divisao) : planoDo(dia)
  const minutos = modo === 'respirar' ? duracao : Math.round(segundosDe(montarSessao(plano)) / 60)
  const semana = resumoDaSemana(treinos, hoje)
  const forte = dor !== null && dor >= 6

  const comecar = () => {
    // O treino é sempre narrado; dá para silenciar dentro dele.
    atualizar((d) => ({ ...d, voz: true }))
    // Falar dentro do toque libera a voz no iPhone.
    falar(modo === 'yoga' ? 'Preparando a yoga.' : 'Preparando o treino.')
    if (dor !== null) atualizar((d) => ({ ...d, dores: [...d.dores, { ...carimbo(), nota: dor }] }))
    setChecando(false)
    setSessao({ modo, leve: forte, divisao })
  }

  // Tocar aqui libera a voz no iPhone e mostra se o som está saindo.
  const testarVoz = () => {
    atualizar((d) => ({ ...d, voz: true }))
    falar(modo === 'yoga' ? 'A voz está funcionando. Boa prática!' : 'A voz está funcionando. Bom treino!')
    setTestouVoz(true)
  }

  const comecarRespiracao = () => {
    atualizar((d) => ({ ...d, voz: true }))
    falar(tecnica.preparo)
    setRespirando(true)
  }

  return (
    <div className="tela-treino">
      <header className="titulo-pagina">
        <div className="modos" role="group" aria-label="O que fazer">
          {MODOS.map((m) => (
            <button key={m.id} className="chip" aria-pressed={modo === m.id} onClick={() => setModo(m.id)}>
              {m.nome}
            </button>
          ))}
        </div>
        <p>
          {modo === 'treino'
            ? `${DIAS[hoje.getDay()]} · ${NOME_DIA[dia]}`
            : modo === 'musculo'
              ? 'Força para crescer, 4 séries'
              : modo === 'yoga'
              ? 'Posturas suaves, com voz'
              : 'Sentado ou deitado, sem pressa'}
        </p>
      </header>

      {modo === 'treino' ? (
        <section className="cartao semana" aria-label="Sua semana">
          <ul>
            {LETRAS.map((letra, i) => (
              <li key={i} className={[semana.feitos.has(i) ? 'feito' : '', i === naSemana(hoje) ? 'hoje' : ''].join(' ')}>
                {semana.feitos.has(i) ? <Icone nome="check_circle" tamanho={20} /> : letra}
              </li>
            ))}
          </ul>
          <p>
            Semana: {semana.minutos} de {META_SEMANAL} min
          </p>
          <div className="barra">
            <i style={{ width: `${Math.min(100, (semana.minutos / META_SEMANAL) * 100)}%` }} />
          </div>
        </section>
      ) : null}

      {modo === 'musculo' ? (
        <>
          <ul className="blocos">
            {DIVISOES.map((d) => (
              <li key={d.id}>
                <button className="cartao bloco" aria-pressed={divisao === d.id} onClick={() => setEscolhida(d.id)}>
                  <span className="selo">
                    <Icone nome={ICONES_DIVISAO[d.id]} tamanho={20} />
                  </span>
                  <span>
                    <b>{d.nome}</b>
                    <small>{d.resumo}</small>
                  </span>
                  {divisao === d.id ? <Icone nome="check_circle" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="duracoes">
            <button
              className="chip"
              onClick={() => {
                const principal = plano.find((b) => b.id === 'musculo')!
                falar(MOVIMENTOS[exercicio(principal.exercicios[0]).movimento].chaves[0].legenda)
                setPrevia(principal)
              }}
            >
              Ver os vídeos
            </button>
          </div>
        </>
      ) : modo === 'respirar' ? (
        <>
          <ul className="blocos">
            {TECNICAS.map((t) => (
              <li key={t.id}>
                <button className="cartao bloco" aria-pressed={tecnica.id === t.id} onClick={() => setTecnica(t)}>
                  <span className="selo">
                    <Icone nome={ICONES_RESPIRACAO[t.id]} tamanho={20} />
                  </span>
                  <span>
                    <b>{t.nome}</b>
                    <small>{t.resumo}</small>
                  </span>
                  {tecnica.id === t.id ? <Icone nome="check_circle" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="duracoes" role="group" aria-label="Duração">
            {DURACOES.map((m) => (
              <button key={m} className="chip" aria-pressed={duracao === m} onClick={() => setDuracao(m)}>
                {m} min
              </button>
            ))}
          </div>
        </>
      ) : (
        <ul className="blocos">
          {plano.map((b) => (
            <li key={b.id}>
              <button
                className="cartao bloco"
                onClick={() => {
                  falar(MOVIMENTOS[exercicio(b.exercicios[0]).movimento].chaves[0].legenda)
                  setPrevia(b)
                }}
                aria-label={`Ver os vídeos de ${b.nome}`}
              >
                <span className="selo">
                  <Icone nome={ICONES[b.id]} tamanho={20} />
                </span>
                <span>
                  <b>{b.nome}</b>
                  <small>
                    {minutosDoBloco(b)} min ·{' '}
                    {b.exercicios.length}{' '}
                    {modo === 'yoga'
                      ? b.exercicios.length === 1
                        ? 'postura'
                        : 'posturas'
                      : b.exercicios.length === 1
                        ? 'exercício'
                        : 'exercícios'}
                    {b.voltas > 1 ? ` · ${b.voltas}x` : ''}
                  </small>
                </span>
                <Icone nome="chevron_right" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        className="botao botao--principal botao--largo botao--comecar"
        onClick={() => {
          if (modo === 'respirar') return comecarRespiracao()
          setDor(null)
          setTestouVoz(false)
          setChecando(true)
          // Adianta o download do modelo enquanto a pessoa responde.
          if (personal) carregarModelo().catch(() => {})
        }}
      >
        <Icone nome="play_arrow" /> {modo === 'yoga' ? 'Começar yoga' : modo === 'respirar' ? 'Começar' : 'Começar treino'} · {minutos} min
      </button>
      <div className="rodape-treino">
        <p className="nota">{info.rodape}</p>
        <button className="chip" onClick={() => setVerBase(true)}>
          <Icone nome="info" tamanho={14} /> Base
        </button>
      </div>

      {previa ? <PreviaBloco key={previa.id} bloco={previa} aoFechar={() => setPrevia(null)} /> : null}

      {checando ? (
        <Janela titulo={modo === 'yoga' ? 'Antes da yoga' : 'Antes do treino'} aoFechar={() => setChecando(false)}>
          <p className="player-titulo">Como está a dor hoje?</p>
          <EscalaDor valor={dor} aoEscolher={setDor} />
          <p className="dica-dor" role="status">
            {dor === null ? 'Toque num número' : forte ? 'Dor forte: hoje só o leve' : dor >= 3 ? 'Vá sem forçar' : modo === 'yoga' ? 'Boa prática!' : 'Bom treino!'}
          </p>
          <div className="opcoes escolhas" role="group" aria-label="Câmera e voz">
            {([true, false] as const).map((v) => (
              <button key={String(v)} type="button" className="chip" aria-pressed={personal === v} onClick={() => atualizar((d) => ({ ...d, personal: v }))}>
                {v ? 'Com câmera' : 'Sem câmera'}
              </button>
            ))}
            <button type="button" className="chip" onClick={testarVoz}>
              <Icone nome="volume_up" tamanho={14} /> Testar voz
            </button>
          </div>
          <p className="nota nota-camera">
            {testouVoz ? 'Não ouviu? Aumente o volume' : personal ? (modo === 'yoga' ? 'A câmera corrige a postura' : 'A câmera corrige e conta') : 'Só vídeo e voz'}
          </p>
          <AvisoSilencioso sempre />
          <button className="botao botao--principal botao--largo" disabled={dor === null} onClick={comecar}>
            <Icone nome="play_arrow" /> {forte ? 'Começar o leve' : 'Começar'}
          </button>
        </Janela>
      ) : null}

      {verBase ? (
        <Janela titulo={modo === 'treino' ? 'Base do treino' : modo === 'musculo' ? 'Base da força' : modo === 'yoga' ? 'Base da yoga' : 'Base da respiração'} aoFechar={() => setVerBase(false)}>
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

      {sessao ? (
        <TreinoPlayer {...dadosDaSessao(sessao, dia)} aoFechar={() => setSessao(null)} />
      ) : null}

      {respirando ? <Respiracao tecnica={tecnica} minutos={duracao} aoFechar={() => setRespirando(false)} /> : null}
    </div>
  )
}
