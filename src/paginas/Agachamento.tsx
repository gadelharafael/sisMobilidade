import { useEffect, useRef, useState } from 'react'
import {
  avancarAgachamento,
  bemFeita,
  comentar,
  novoAgachamento,
  type Agachamento,
  type Dica,
} from '../analise/agachamento.ts'
import { Icone } from '../componentes/Icone.tsx'
import { Palco, type Faixa } from '../componentes/Palco.tsx'
import { atualizar, carimbo } from '../lib/armazenamento.ts'
import { calar, falar } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro, type StatusCamera } from '../pose/usePoseCamera.ts'

const CONVITE = 'Fique de lado. O app conta os agachamentos e avisa sobre tronco e ritmo.'

const DICAS: Record<Exclude<Dica, null>, string> = {
  aparecer: 'Afaste-se até o corpo inteiro aparecer, dos ombros aos pés.',
  'de-lado': 'Vire de lado para a câmera.',
  peito: 'Levante o peito.',
}

function faixaDe(status: StatusCamera, a: Agachamento): Faixa {
  if (status !== 'ligada') {
    return { tom: 'guia', icone: 'info', texto: 'Câmera parada na altura do quadril, a uns 2 ou 3 metros.' }
  }
  if (a.dica) return { tom: 'alerta', icone: 'warning', texto: DICAS[a.dica] }
  if (!a.pronto) return { tom: 'guia', icone: 'accessibility_new', texto: 'Fique de lado, em pé e parado.' }
  return { tom: 'ok', icone: 'fitness_center', texto: 'Pode descer. Vá só até onde não doer.' }
}

export function PaginaAgachamento() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const estadoRef = useRef(novoAgachamento())
  const [estado, setEstado] = useState(novoAgachamento)
  const [salvo, setSalvo] = useState(false)
  const pintadoRef = useRef(0)
  const avisoRef = useRef(0)

  useEffect(() => calar, [])

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo)
    const antes = estadoRef.current
    const depois = avancarAgachamento(antes, corpo, q.agora)
    estadoRef.current = depois

    const feitas = depois.repeticoes.length
    if (depois.pronto && !antes.pronto) falar('Pode começar. Desça até onde for confortável.')
    else if (feitas > antes.repeticoes.length) {
      setSalvo(false)
      falar(`${feitas}. ${comentar(depois.repeticoes[feitas - 1])}`)
    } else if (depois.dica && depois.dica !== antes.dica && q.agora - avisoRef.current > 4000) {
      avisoRef.current = q.agora
      falar(DICAS[depois.dica])
    }

    if (feitas !== antes.repeticoes.length || depois.dica !== antes.dica || q.agora - pintadoRef.current > 100) {
      pintadoRef.current = q.agora
      setEstado(depois)
    }
  }

  const { videoRef, status, erro, proporcao, ligar, parar } = usePoseCamera(aoReceber)

  const zerar = () => {
    estadoRef.current = novoAgachamento()
    setEstado(estadoRef.current)
  }
  const ligarCamera = () => {
    falar('Fique de lado para a câmera, em pé.')
    void ligar()
  }

  const { repeticoes } = estado
  const boas = repeticoes.filter(bemFeita).length
  const ultima = repeticoes.at(-1)
  const aoVivo = status === 'ligada' && estado.pronto

  const salvar = () => {
    const flexao = Math.max(...repeticoes.map((r) => 180 - r.joelhoMin))
    atualizar((d) => ({
      ...d,
      treinos: [
        ...d.treinos,
        { ...carimbo(), exercicio: 'Agachamento', detalhe: `${repeticoes.length} repetições, ${boas} bem feitas, joelho até ${flexao}°` },
      ],
    }))
    zerar()
    setSalvo(true)
  }

  return (
    <div className="duas-colunas">
      <div className="coluna coluna--camera">
        <Palco
          videoRef={videoRef}
          canvasRef={canvasRef}
          status={status}
          erro={erro}
          proporcao={proporcao}
          convite={CONVITE}
          faixa={faixaDe(status, estado)}
          aoLigar={ligarCamera}
        />
        <div className="acoes">
          <button className="botao botao--principal" onClick={salvar} disabled={!repeticoes.length}>
            <Icone nome="save" /> Salvar série
          </button>
          <button className="botao" onClick={zerar}>
            <Icone nome="restart_alt" /> Zerar
          </button>
          {status === 'ligada' ? (
            <button
              className="botao"
              onClick={() => {
                parar()
                calar()
              }}
            >
              <Icone nome="videocam_off" /> Desligar câmera
            </button>
          ) : null}
        </div>
      </div>

      <div className="coluna">
        <div className="cartao">
          <p className="contador">
            <b>{repeticoes.length}</b>
            <span>
              {repeticoes.length === 1 ? 'repetição' : 'repetições'} · {boas} bem {boas === 1 ? 'feita' : 'feitas'}
            </span>
          </p>
          <div className="medidas">
            <div className="medida">
              <b>{aoVivo ? `${Math.round(180 - estado.joelho)}°` : '–'}</b>
              <span>Dobra do joelho</span>
            </div>
            <div className="medida">
              <b>{aoVivo ? `${Math.round(estado.tronco)}°` : '–'}</b>
              <span>Inclinação do tronco</span>
            </div>
          </div>
        </div>

        <div className="cartao">
          <h3>Repetições</h3>
          {ultima ? (
            <>
              <p className="destaque">{comentar(ultima)}</p>
              <ul className="reps">
                {repeticoes.map((r, i) => (
                  <li key={i} className={bemFeita(r) ? 'rep' : 'rep rep--revisar'} title={comentar(r)}>
                    <Icone nome={bemFeita(r) ? 'check_circle' : 'warning'} tamanho={14} />
                    {i + 1}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{salvo ? 'Série salva na Evolução.' : 'Cada descida aparece aqui com um comentário.'}</p>
          )}
        </div>
      </div>
    </div>
  )
}
