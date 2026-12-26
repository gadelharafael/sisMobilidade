// Respiração guiada em tela cheia: o círculo enche e esvazia junto com a voz.
import { useEffect, useRef, useState } from 'react'
import { cicloDe, ciclosEm, faseEm, type Tecnica } from '../dados/respiracao.ts'
import { atualizar, carimbo, useDados } from '../lib/armazenamento.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { alternarVoz, atrasoDaVoz, calar, falar, vozOcupada } from '../lib/voz.ts'
import { AvisoSilencioso } from './AvisoSilencioso.tsx'
import { EscalaDor } from './EscalaDor.tsx'
import { Icone } from './Icone.tsx'

/** Tempo para se acomodar enquanto a voz explica. */
const PREPARO = 9000

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

type Props = { tecnica: Tecnica; minutos: number; aoFechar: () => void }

export function Respiracao({ tecnica, minutos, aoFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [decorrido, setDecorrido] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [dor, setDor] = useState<number | null>(null)
  const { voz } = useDados()

  const ciclos = ciclosEm(tecnica, minutos)
  const total = ciclos * cicloDe(tecnica) * 1000
  const ms = decorrido - PREPARO
  const fim = ms >= total
  const { indice, ciclo, restante } = faseEm(tecnica, Math.max(0, ms))
  const fase = ms < 0 || fim ? null : tecnica.fases[indice]
  // A voz sai um pouco antes do círculo, no tempo que leva para começar a soar.
  const msFala = ms + atrasoDaVoz()
  const dita = faseEm(tecnica, Math.max(0, msFala))
  // Cresce a cada fase (-1 no preparo), para nada sair duas vezes.
  const marco = msFala < 0 ? -1 : msFala >= total ? Infinity : dita.ciclo * tecnica.fases.length + dita.indice
  const faladoRef = useRef(-1)
  const duracao = Math.max(1, Math.round(total / 60000))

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
      setDecorrido((d) => {
        const novo = d + delta
        // O primeiro "Puxe o ar" espera a explicação terminar (no máximo até 20 s).
        const esperar = faladoRef.current < 0 && d < 20000 && novo + atrasoDaVoz() >= PREPARO && vozOcupada()
        return esperar ? d : novo
      })
    }, 100)
    return () => clearInterval(id)
  }, [pausado, fim])

  // A explicação do preparo é falada no toque em "Começar", para liberar a voz no iPhone.
  useEffect(() => {
    if (marco <= faladoRef.current) return
    faladoRef.current = marco
    if (marco === Infinity) falar('Muito bem. Respiração concluída.')
    else if (tecnica.fases[dita.indice].voz) falar(tecnica.fases[dita.indice].voz)
  }, [marco])

  const salvar = () => {
    atualizar((d) => ({
      ...d,
      treinos: [...d.treinos, { ...carimbo(), exercicio: tecnica.nome, detalhe: `${duracao} min de respiração` }],
      dores: dor === null ? d.dores : [...d.dores, { ...carimbo(), nota: dor }],
    }))
    aoFechar()
  }

  return (
    <dialog ref={ref} className="modal player respiracao-player" aria-labelledby="respiracao-titulo" onClose={aoFechar}>
      <header>
        <div>
          <h2 id="respiracao-titulo">{tecnica.nome}</h2>
          <small>{fim ? `${duracao} min` : fase ? `Ciclo ${ciclo + 1} de ${ciclos}` : 'Prepare-se'}</small>
        </div>
        <span className="botoes-janela">
          <button
            className="botao-icone"
            onClick={alternarVoz}
            aria-label={voz ? 'Desligar a narração' : 'Ligar a narração'}
          >
            <Icone nome={voz ? 'volume_up' : 'volume_off'} />
          </button>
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
          <p className="player-dose">
            {duracao} min · {ciclos} ciclos
          </p>
          <fieldset>
            <legend>Como está a dor agora?</legend>
            <EscalaDor valor={dor} aoEscolher={setDor} />
          </fieldset>
          <button className="botao botao--principal botao--largo" onClick={salvar}>
            <Icone nome="save" /> Salvar
          </button>
        </div>
      ) : (
        <>
          <div className="folego" aria-hidden="true">
            <i style={{ transform: `scale(${fase?.folego ?? 0.45})`, transitionDuration: `${fase?.segundos ?? 1}s` }} />
            <b>{fase ? restante : Math.ceil(-ms / 1000)}</b>
          </div>
          <p className="player-titulo" role="status">
            {fase ? fase.tela : 'Fique confortável'}
          </p>
          <p className="player-nota">{fase ? `Faltam ${relogio((total - ms) / 1000)}` : 'Tontura? Respire normal'}</p>
          <div className="barra barra-total">
            <i style={{ width: `${(Math.max(0, ms) / total) * 100}%` }} />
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
