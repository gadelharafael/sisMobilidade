import { useEffect, useRef, useState } from 'react'
import {
  avancarAgachamento,
  bemFeita,
  comentar,
  novoAgachamento,
  type Agachamento,
  type Dica,
} from '../analise/agachamento.ts'
import { BotaoDaSerie } from '../componentes/BotaoDaSerie.tsx'
import { Demonstracao } from '../componentes/Demonstracao.tsx'
import { Icone } from '../componentes/Icone.tsx'
import { Palco, type Faixa } from '../componentes/Palco.tsx'
import { atualizar, carimbo } from '../lib/armazenamento.ts'
import { calar, falar, falarNaVez } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro, type StatusCamera } from '../pose/usePoseCamera.ts'

// Todo texto que aparece na tela precisa caber em uma linha no celular: até ~28 letras na faixa.
const CONVITE = 'Fique de lado para contar'

const DICAS: Record<Exclude<Dica, null>, string> = {
  aparecer: 'Afaste-se: corpo inteiro',
  'de-lado': 'Vire de lado',
  peito: 'Levante o peito',
}

function faixaDe(status: StatusCamera, a: Agachamento, salvo: boolean): Faixa {
  if (status !== 'ligada') {
    return salvo
      ? { tom: 'ok', icone: 'check_circle', texto: 'Série salva na Evolução' }
      : { tom: 'guia', icone: 'info', texto: 'Apoie na altura do quadril' }
  }
  if (a.dica) return { tom: 'alerta', icone: 'warning', texto: DICAS[a.dica] }
  if (!a.pronto) return { tom: 'guia', icone: 'accessibility_new', texto: 'De lado, em pé e parado' }
  const ultima = a.repeticoes.at(-1)
  if (ultima && !a.atual) {
    const icone = bemFeita(ultima) ? 'check_circle' : 'warning'
    return { tom: 'ok', icone, texto: `Rep. ${a.repeticoes.length}: ${comentar(ultima)}` }
  }
  return { tom: 'ok', icone: 'fitness_center', texto: 'Desça com o tronco firme' }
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
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, q.espelhar)
    const antes = estadoRef.current
    const depois = avancarAgachamento(antes, corpo, q.agora)
    estadoRef.current = depois

    const feitas = depois.repeticoes.length
    if (depois.pronto && !antes.pronto) falarNaVez('Pode começar. Desça até onde for confortável.', 'urgente')
    else if (feitas > antes.repeticoes.length) {
      setSalvo(false)
      falarNaVez(`${feitas}. ${comentar(depois.repeticoes[feitas - 1])}`, 'aviso')
    } else if (depois.dica && depois.dica !== antes.dica && q.agora - avisoRef.current > 4000) {
      avisoRef.current = q.agora
      falarNaVez(DICAS[depois.dica], 'correcao')
    }

    if (feitas !== antes.repeticoes.length || depois.dica !== antes.dica || q.agora - pintadoRef.current > 100) {
      pintadoRef.current = q.agora
      setEstado(depois)
    }
  }

  const { hospedar, status, erro, preparando, ligar, desligarCamera } = usePoseCamera(aoReceber)

  const zerar = () => {
    estadoRef.current = novoAgachamento()
    setEstado(estadoRef.current)
  }
  const ligarCamera = () => {
    falar('Fique de lado para a câmera, em pé.')
    setSalvo(false)
    void ligar()
  }

  const { repeticoes } = estado
  const boas = repeticoes.filter(bemFeita).length
  const ligada = status === 'ligada'
  const aoVivo = ligada && estado.pronto
  const joelho = aoVivo ? `${Math.round(180 - estado.joelho)}°` : '–'
  const tronco = aoVivo ? `${Math.round(estado.tronco)}°` : '–'

  const salvar = () => {
    const flexao = Math.max(...repeticoes.map((r) => 180 - r.joelhoMin))
    atualizar((d) => ({
      ...d,
      treinos: [
        ...d.treinos,
        { ...carimbo(), exercicio: 'Agachamento', detalhe: `${repeticoes.length} reps · ${boas} boas · ${flexao}°` },
      ],
    }))
    zerar()
    setSalvo(true)
  }

  return (
    <div className="tela-camera" data-camera={ligada ? 'ligada' : 'desligada'}>
      <Palco
        hospedar={hospedar}
        canvasRef={canvasRef}
        status={status}
        preparando={preparando}
        erro={erro}
        convite={CONVITE}
        demo={<Demonstracao movimento="agachamento" titulo="Agachamento" />}
        faixa={faixaDe(status, estado, salvo)}
        aoLigar={ligarCamera}
      >
        {ligada || repeticoes.length ? (
          <div className="marcadores">
            <div className="marcador marcador--reps">
              <span>Repetições</span>
              <b>{repeticoes.length}</b>
              <small>{boas} bem {boas === 1 ? 'feita' : 'feitas'}</small>
            </div>
            <div className="marcador">
              <span>Joelho</span>
              <b>{joelho}</b>
              <small>tronco {tronco}</small>
            </div>
          </div>
        ) : null}
      </Palco>

      <div className="controles">
        {salvo && !repeticoes.length ? (
          <BotaoDaSerie className="botao botao--principal" texto="Meu treino" />
        ) : (
          <button className="botao botao--principal" onClick={salvar} disabled={!repeticoes.length}>
            <Icone nome="save" tamanho={18} /> Salvar série
          </button>
        )}
        <button className="botao" onClick={zerar}>
          <Icone nome="restart_alt" tamanho={18} /> Zerar
        </button>
        {ligada ? (
          <button
            className="botao"
            onClick={() => {
              desligarCamera()
              calar()
            }}
          >
            <Icone nome="videocam_off" tamanho={18} /> Desligar
          </button>
        ) : null}
      </div>

      <aside className="lateral lateral--agachamento">
        <div className="cartao">
          <p className="contador">
            <b>{repeticoes.length}</b>
            <span>
              {repeticoes.length === 1 ? 'repetição' : 'repetições'} · {boas} bem {boas === 1 ? 'feita' : 'feitas'}
            </span>
          </p>
          <div className="medidas">
            <div className="medida">
              <b>{joelho}</b>
              <span>Dobra do joelho</span>
            </div>
            <div className="medida">
              <b>{tronco}</b>
              <span>Inclinação do tronco</span>
            </div>
          </div>
        </div>

        <div className="cartao">
          <h3>Repetições</h3>
          {repeticoes.length ? (
            <ul className="reps">
              {repeticoes.map((r, i) => (
                <li key={i} className={bemFeita(r) ? 'rep' : 'rep rep--revisar'} title={comentar(r)}>
                  <Icone nome={bemFeita(r) ? 'check_circle' : 'warning'} tamanho={14} />
                  {i + 1}
                </li>
              ))}
            </ul>
          ) : (
            <p>Cada descida aparece aqui.</p>
          )}
        </div>
      </aside>
    </div>
  )
}
