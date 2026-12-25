// Aba do treino diário: o plano de hoje, a semana e o botão para começar.
import { useState } from 'react'
import { Demonstracao } from '../componentes/Demonstracao.tsx'
import { EscalaDor } from '../componentes/EscalaDor.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import {
  diaDe,
  exercicio,
  META_SEMANAL,
  montarSessao,
  NOME_DIA,
  planoDo,
  segundosDe,
  type Bloco,
  type IdBloco,
} from '../dados/treinos.ts'
import { atualizar, carimbo, useDados, type TreinoSalvo } from '../lib/armazenamento.ts'
import { falar } from '../lib/voz.ts'
import { carregarModelo } from '../pose/modelo.ts'

const ICONES: Record<IdBloco, NomeIcone> = {
  aquecimento: 'accessibility_new',
  forca: 'fitness_center',
  queima: 'local_fire_department',
  core: 'self_improvement',
  caminhada: 'directions_walk',
  volta: 'airline_seat_flat',
}

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const BASE = [
  'OMS: 150 a 300 min por semana',
  'Força 2 vezes ou mais/semana',
  'ACSM 2026: peso do corpo vale',
  'Não precisa treinar até falhar',
  'Intervalos poupam tempo',
  'Gordura: a dieta também conta',
  'Caminhe 7 mil passos por dia',
  'Dor aumentando? Pare',
  'Confira o elástico antes',
]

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

function PreviaBloco({ bloco, aoFechar }: { bloco: Bloco; aoFechar: () => void }) {
  const [i, setI] = useState(0)
  const ex = exercicio(bloco.exercicios[i])
  const total = bloco.exercicios.length

  return (
    <Janela titulo={bloco.nome} subtitulo={`${i + 1} de ${total}`} aoFechar={aoFechar}>
      <Demonstracao key={ex.movimento} movimento={ex.movimento} titulo={ex.nome} narrar />
      <p className="player-titulo">{ex.nome}</p>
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
  const [previa, setPrevia] = useState<Bloco | null>(null)
  const [checando, setChecando] = useState(false)
  const [verBase, setVerBase] = useState(false)
  const [dor, setDor] = useState<number | null>(null)
  const [sessao, setSessao] = useState<{ leve: boolean } | null>(null)

  const hoje = new Date()
  const dia = diaDe(hoje)
  const plano = planoDo(dia)
  const minutos = Math.round(segundosDe(montarSessao(plano)) / 60)
  const semana = resumoDaSemana(treinos, hoje)
  const forte = dor !== null && dor >= 6

  const comecar = () => {
    // O treino é sempre narrado; dá para silenciar dentro dele.
    atualizar((d) => ({ ...d, voz: true }))
    // Falar dentro do toque libera a voz no iPhone.
    falar('Preparando o treino.')
    if (dor !== null) atualizar((d) => ({ ...d, dores: [...d.dores, { ...carimbo(), nota: dor }] }))
    setChecando(false)
    setSessao({ leve: forte })
  }

  return (
    <div className="tela-treino">
      <header className="titulo-pagina">
        <h2>Treino de hoje</h2>
        <p>
          {DIAS[hoje.getDay()]} · {NOME_DIA[dia]}
        </p>
      </header>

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
                  {Math.round((b.voltas * b.exercicios.length * (b.trabalho + b.descanso)) / 60)} min ·{' '}
                  {b.exercicios.length === 1 ? '1 exercício' : `${b.exercicios.length} exercícios`}
                  {b.voltas > 1 ? ` · ${b.voltas}x` : ''}
                </small>
              </span>
              <Icone nome="chevron_right" />
            </button>
          </li>
        ))}
      </ul>

      <button
        className="botao botao--principal botao--largo botao--comecar"
        onClick={() => {
          setDor(null)
          setChecando(true)
          // Adianta o download do modelo enquanto a pessoa responde.
          if (personal) carregarModelo().catch(() => {})
        }}
      >
        <Icone nome="play_arrow" /> Começar treino · {minutos} min
      </button>
      <div className="rodape-treino">
        <p className="nota">Gordura sai com treino e dieta</p>
        <button className="chip" onClick={() => setVerBase(true)}>
          <Icone nome="info" tamanho={14} /> Base
        </button>
      </div>

      {previa ? <PreviaBloco key={previa.id} bloco={previa} aoFechar={() => setPrevia(null)} /> : null}

      {checando ? (
        <Janela titulo="Antes do treino" aoFechar={() => setChecando(false)}>
          <p className="player-titulo">Como está a dor hoje?</p>
          <EscalaDor valor={dor} aoEscolher={setDor} />
          <p className="dica-dor" role="status">
            {dor === null ? 'Toque num número' : forte ? 'Dor forte: hoje só o leve' : dor >= 3 ? 'Vá sem forçar' : 'Bom treino!'}
          </p>
          <div className="opcoes" role="group" aria-label="Personal com a câmera">
            {([true, false] as const).map((v) => (
              <button key={String(v)} type="button" className="chip" aria-pressed={personal === v} onClick={() => atualizar((d) => ({ ...d, personal: v }))}>
                {v ? 'Com câmera' : 'Sem câmera'}
              </button>
            ))}
          </div>
          <p className="nota nota-camera">{personal ? 'A câmera corrige e conta' : 'Só vídeo e voz'}</p>
          <button className="botao botao--principal botao--largo" disabled={dor === null} onClick={comecar}>
            <Icone nome="play_arrow" /> {forte ? 'Começar o leve' : 'Começar'}
          </button>
        </Janela>
      ) : null}

      {verBase ? (
        <Janela titulo="Base do treino" aoFechar={() => setVerBase(false)}>
          <ul className="base">
            {BASE.map((linha) => (
              <li key={linha}>
                <Icone nome="check_circle" tamanho={16} />
                <span>{linha}</span>
              </li>
            ))}
          </ul>
          <p className="nota">Fontes: OMS, ACSM, Lancet</p>
        </Janela>
      ) : null}

      {sessao ? (
        <TreinoPlayer plano={planoDo(dia, sessao.leve)} dia={dia} leve={sessao.leve} aoFechar={() => setSessao(null)} />
      ) : null}
    </div>
  )
}
