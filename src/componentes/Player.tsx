// Treino guiado: primeiro mostra como fazer, depois cronometra com voz.
import { useEffect, useRef, useState } from 'react'
import { montarRoteiro } from '../analise/roteiro.ts'
import { resumoDose, type Exercicio } from '../dados/exercicios.ts'
import { falaDoTempo } from '../dados/treinos.ts'
import { atualizar, carimbo, type TreinoSalvo } from '../lib/armazenamento.ts'
import { calar, falar, falarSeLivre } from '../lib/voz.ts'
import { Demonstracao } from './Demonstracao.tsx'
import { EscalaDor } from './EscalaDor.tsx'
import { Icone } from './Icone.tsx'

const LADOS = ['esquerdo', 'direito', 'iguais'] as const
const NOME_LADO = { esquerdo: 'Esquerdo', direito: 'Direito', iguais: 'Iguais' }

const relogio = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s))

export function Player({ exercicio, aoFechar }: { exercicio: Exercicio; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [roteiro] = useState(() => montarRoteiro(exercicio))
  const [treinando, setTreinando] = useState(false)
  const [passo, setPasso] = useState({ indice: 0, decorrido: 0 })
  const [pausado, setPausado] = useState(false)
  const [ladoDificil, setLadoDificil] = useState<TreinoSalvo['ladoDificil']>()
  const [dor, setDor] = useState<number | null>(null)

  const segmento = roteiro[passo.indice]
  const fim = !segmento
  const restante = segmento ? Math.ceil(segmento.segundos - passo.decorrido / 1000) : 0
  const repeticao =
    treinando && segmento?.tipo === 'fazer' && exercicio.repeticoes > 1
      ? Math.min(exercicio.repeticoes, Math.floor(passo.decorrido / 1000 / exercicio.segundosPorRepeticao) + 1)
      : 0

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
    if (!treinando || pausado || fim) return
    let antes = performance.now()
    const id = setInterval(() => {
      const agora = performance.now()
      const delta = agora - antes
      antes = agora
      setPasso((p) => {
        const atual = roteiro[p.indice]
        if (!atual) return p
        const decorrido = p.decorrido + delta
        return decorrido >= atual.segundos * 1000 ? { indice: p.indice + 1, decorrido: 0 } : { ...p, decorrido }
      })
    }, 100)
    return () => clearInterval(id)
  }, [treinando, pausado, fim, roteiro])

  useEffect(() => {
    if (treinando) falar(roteiro[passo.indice]?.fala ?? 'Concluído. Muito bem.')
  }, [treinando, passo.indice, roteiro])

  useEffect(() => {
    if (repeticao > 1) falar(String(repeticao))
  }, [repeticao])

  // Nas posturas seguradas e nas pausas o tempo é contado em voz alta; nas repetições, são elas que contam.
  const tempo =
    treinando && segmento && !(segmento.tipo === 'fazer' && exercicio.repeticoes > 1)
      ? falaDoTempo({ tipo: segmento.tipo === 'fazer' ? 'trabalho' : segmento.tipo, segundos: segmento.segundos }, restante)
      : null
  useEffect(() => {
    if (tempo && !pausado) (segmento!.tipo === 'fazer' || restante <= 3 ? falar : falarSeLivre)(tempo)
  }, [passo.indice, restante])

  const salvar = () => {
    atualizar((d) => ({
      ...d,
      treinos: [
        ...d.treinos,
        {
          ...carimbo(),
          exercicio: exercicio.nome,
          detalhe: resumoDose(exercicio),
          ladoDificil,
          minutos: Math.round(roteiro.reduce((total, s) => total + s.segundos, 0) / 60),
        },
      ],
      dores: dor === null ? d.dores : [...d.dores, { ...carimbo(), nota: dor }],
    }))
    aoFechar()
  }

  return (
    <dialog ref={ref} className="modal player" aria-labelledby="player-titulo" onClose={aoFechar}>
      <header>
        <h2 id="player-titulo">{exercicio.nome}</h2>
        <button className="botao-icone" onClick={aoFechar} aria-label="Fechar treino">
          <Icone nome="close" />
        </button>
      </header>

      {fim ? (
        <div className="player-fim">
          <span className="selo selo--grande">
            <Icone nome="check_circle" tamanho={30} />
          </span>
          <p className="player-titulo">Treino concluído</p>
          {exercicio.porLado ? (
            <fieldset>
              <legend>Qual lado foi mais difícil?</legend>
              <div className="opcoes">
                {LADOS.map((l) => (
                  <button type="button" key={l} className="chip" aria-pressed={ladoDificil === l} onClick={() => setLadoDificil(l)}>
                    {NOME_LADO[l]}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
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
          <Demonstracao movimento={exercicio.movimento} titulo={exercicio.nome} narrar={!treinando} />

          {treinando ? (
            <>
              <div className="player-tempo">
                <b role="timer">{relogio(restante)}</b>
                <span>
                  <strong>{segmento.titulo}</strong>
                  <small>
                    {[segmento.detalhe, repeticao ? `repetição ${repeticao} de ${exercicio.repeticoes}` : ''].filter(Boolean).join(' · ')}
                  </small>
                </span>
              </div>
              <div className="barra" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (passo.decorrido / (segmento.segundos * 1000)) * 100)}%` }} />
              </div>
            </>
          ) : (
            <p className="player-dose">{resumoDose(exercicio)}</p>
          )}

          {exercicio.nota ? <p className="player-nota">{exercicio.nota}</p> : null}

          {treinando ? (
            <div className="opcoes">
              <button className="botao botao--principal" onClick={() => setPausado((p) => !p)}>
                <Icone nome={pausado ? 'play_arrow' : 'pause'} /> {pausado ? 'Continuar' : 'Pausar'}
              </button>
              <button className="botao" onClick={() => setPasso((p) => ({ indice: p.indice + 1, decorrido: 0 }))}>
                <Icone nome="skip_next" /> Pular
              </button>
              <button className="botao" onClick={() => setPasso({ indice: roteiro.length, decorrido: 0 })}>
                <Icone nome="check_circle" /> Terminei
              </button>
            </div>
          ) : (
            <button
              className="botao botao--principal botao--largo"
              onClick={() => {
                falar(roteiro[0].fala)
                setTreinando(true)
              }}
            >
              <Icone nome="play_arrow" /> Começar treino
            </button>
          )}
          <p className="aviso-dor">Pare se a dor aumentar</p>
        </>
      )}
    </dialog>
  )
}
