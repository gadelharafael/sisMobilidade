// Treino do dia em tela cheia: vídeo, explicação, cronômetro e voz, sem precisar tocar.
import { useEffect, useRef, useState } from 'react'
import { exercicio, montarSessao, segundosDe, type Bloco, type Dia } from '../dados/treinos.ts'
import { atualizar, carimbo, useDados } from '../lib/armazenamento.ts'
import { calar, falar } from '../lib/voz.ts'
import { Demonstracao } from './Demonstracao.tsx'
import { EscalaDor } from './EscalaDor.tsx'
import { Icone } from './Icone.tsx'

type Props = { plano: Bloco[]; dia: Dia; leve: boolean; aoFechar: () => void }

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function TreinoPlayer({ plano, dia, leve, aoFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [etapas] = useState(() => montarSessao(plano))
  const [passo, setPasso] = useState({ indice: 0, decorrido: 0 })
  const [pausado, setPausado] = useState(false)
  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const [dor, setDor] = useState<number | null>(null)
  const { voz } = useDados()

  const etapa = etapas[passo.indice]
  const fim = !etapa
  const ex = etapa ? exercicio(etapa.exercicio) : null
  const restante = etapa ? Math.ceil(etapa.segundos - passo.decorrido / 1000) : 0
  const total = segundosDe(etapas)
  const feito = segundosDe(etapas.slice(0, passo.indice)) + (etapa ? passo.decorrido / 1000 : 0)
  const metade = etapa?.tipo === 'trabalho' && passo.decorrido >= etapa.segundos * 500
  const segundoLado = metade && !!ex?.porLado
  const contagem = etapa?.tipo === 'trabalho' && restante === 3

  useEffect(() => {
    ref.current?.showModal()
    // A tela do celular não pode apagar no meio do treino.
    const trava = navigator.wakeLock?.request('screen')
    trava?.catch(() => {})
    return () => {
      calar()
      trava?.then((t) => t.release()).catch(() => {})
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

  // Narração: antes de cada exercício a voz explica como fazer; durante, acompanha.
  useEffect(() => {
    const e = etapas[passo.indice]
    if (!e) return falar('Treino concluído. Parabéns!')
    const { nome, dicas } = exercicio(e.exercicio)
    const como = `${dicas.join('. ')}.`
    if (e.tipo === 'preparo') falar(`Vamos começar. Primeiro: ${nome}. ${como}`)
    else if (e.tipo === 'descanso') falar(`Descanse. A seguir: ${nome}. ${como}`)
    else falar(`${nome}. Vai!`)
  }, [passo.indice, etapas])

  useEffect(() => {
    if (metade && ex) falar(ex.porLado ? 'Troque o lado.' : `Metade. ${ex.dicas[2]}.`)
  }, [metade])

  useEffect(() => {
    if (contagem) falar('Três, dois, um.')
  }, [contagem])

  // Na caminhada longa, um lembrete a cada 5 minutos.
  const blocoDe5Min = etapa?.tipo === 'trabalho' && etapa.segundos > 300 ? Math.floor(passo.decorrido / 1000 / 300) : 0
  useEffect(() => {
    if (blocoDe5Min > 0) falar(`Muito bem. Faltam ${Math.ceil(restante / 60)} minutos.`)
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
  const salvar = () => {
    atualizar((d) => ({
      ...d,
      treinos: [
        ...d.treinos,
        {
          ...carimbo(),
          exercicio: leve ? 'Treino leve' : `Treino ${dia === 'R' ? 'de recuperação' : dia}`,
          detalhe: `${minutos} min`,
          minutos,
        },
      ],
      dores: dor === null ? d.dores : [...d.dores, { ...carimbo(), nota: dor }],
    }))
    aoFechar()
  }

  const titulo = !etapa ? '' : etapa.tipo === 'descanso' ? 'Descanse' : etapa.tipo === 'preparo' ? 'Prepare-se' : !ex?.porLado ? 'Trabalhe' : segundoLado ? '2º lado' : '1º lado'

  return (
    <dialog
      ref={ref}
      className="modal player treino-player"
      aria-labelledby="treino-titulo"
      onCancel={(e) => {
        e.preventDefault()
        fechar()
      }}
      onClose={aoFechar}
    >
      <header>
        <div>
          <h2 id="treino-titulo">{etapa ? etapa.bloco.nome : 'Treino do dia'}</h2>
          {etapa && etapa.bloco.voltas > 1 ? (
            <small>
              Volta {etapa.volta} de {etapa.bloco.voltas}
            </small>
          ) : null}
        </div>
        <span className="botoes-janela">
          <button
            className="botao-icone"
            onClick={() => {
              calar()
              atualizar((d) => ({ ...d, voz: !d.voz }))
            }}
            aria-label={voz ? 'Desligar a narração' : 'Ligar a narração'}
          >
            <Icone nome={voz ? 'volume_up' : 'volume_off'} />
          </button>
          <button className={confirmarSaida && !fim ? 'botao botao--perigo' : 'botao-icone'} onClick={fechar} aria-label="Sair do treino">
            {confirmarSaida && !fim ? 'Sair mesmo?' : <Icone nome="close" />}
          </button>
        </span>
      </header>

      {!etapa || !ex ? (
        <div className="player-fim">
          <span className="selo selo--grande">
            <Icone nome="check_circle" tamanho={30} />
          </span>
          <p className="player-titulo">Treino concluído</p>
          <p className="player-dose">{minutos} min de atividade</p>
          <fieldset>
            <legend>Como está a dor agora?</legend>
            <EscalaDor valor={dor} aoEscolher={setDor} />
          </fieldset>
          <button className="botao botao--principal botao--largo" onClick={salvar}>
            <Icone nome="save" /> Salvar treino
          </button>
        </div>
      ) : (
        <>
          <div className="barra barra-total" role="progressbar" aria-label="Andamento do treino" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(feito)}>
            <i style={{ width: `${(feito / total) * 100}%` }} />
          </div>
          <Demonstracao key={etapa.exercicio} movimento={ex.movimento} titulo={ex.nome} />
          <p className="player-titulo">{ex.nome}</p>
          <ul className="dicas">
            {ex.dicas.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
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
