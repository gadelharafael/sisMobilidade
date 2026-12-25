import { useEffect, useRef, useState } from 'react'
import {
  avancar,
  novoTeste,
  registrarLado,
  REPETICOES,
  resultado,
  type Aviso,
  type Fase,
  type Resultado,
  type Teste,
} from '../analise/inclinacao.ts'
import type { Aba } from '../App.tsx'
import { Goniometro } from '../componentes/Goniometro.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Palco, type Faixa } from '../componentes/Palco.tsx'
import { sugerir } from '../dados/exercicios.ts'
import { atualizar, carimbo } from '../lib/armazenamento.ts'
import { calar, falar } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro, type StatusCamera } from '../pose/usePoseCamera.ts'

const CONVITE = 'Compare quanto você inclina para a direita e para a esquerda.'

const ETAPAS: { fases: Fase[]; titulo: string; texto: string }[] = [
  { fases: ['enquadrar'], titulo: 'Apareça na câmera', texto: 'De frente, da cabeça até os joelhos' },
  { fases: ['mao', 'baixar'], titulo: 'Levante a mão direita', texto: 'Confirma que os lados estão certos' },
  { fases: ['neutro'], titulo: 'Fique parado', texto: 'Mede sua postura de partida' },
  { fases: ['esquerda'], titulo: 'Incline para a esquerda', texto: 'Duas vezes, devagar, sem forçar' },
  { fases: ['direita'], titulo: 'Incline para a direita', texto: 'Duas vezes, devagar, sem forçar' },
]

const FALAS: Record<Exclude<Fase, 'fim' | 'enquadrar'>, string> = {
  mao: 'Levante a mão direita.',
  baixar: 'Isso. Abaixe o braço.',
  neutro: 'Fique parado, braços soltos.',
  esquerda: 'Incline para a esquerda e volte. Duas vezes.',
  direita: 'Agora para a direita. Duas vezes.',
}

function instrucao(t: Teste): [NomeIcone, string] {
  switch (t.fase) {
    case 'enquadrar':
      return ['accessibility_new', 'Fique de frente, a uns 2 metros, braços soltos.']
    case 'mao':
      return ['front_hand', 'Levante a mão direita acima do ombro.']
    case 'baixar':
      return ['check_circle', 'Isso. Abaixe o braço.']
    case 'neutro':
      return ['timer', 'Fique parado, olhando para a frente.']
    case 'esquerda':
      return ['balance', `Incline para a esquerda e volte. ${t.picosE.length} de ${REPETICOES}.`]
    case 'direita':
      return ['balance', `Incline para a direita e volte. ${t.picosD.length} de ${REPETICOES}.`]
    case 'fim':
      return ['check_circle', 'Teste concluído.']
  }
}

function textoAviso(aviso: Exclude<Aviso, null>, fase: Fase) {
  if (aviso === 'aparecer') return 'Afaste-se até aparecer dos ombros ao quadril, com boa luz.'
  if (aviso === 'de-frente') return 'Vire de frente para a câmera.'
  if (aviso === 'mao-errada') return 'Essa parece ser a mão esquerda. Levante a direita.'
  if (aviso === 'quadril') return 'Deixe o quadril no lugar e incline só o tronco.'
  return `Esse é o outro lado. Incline para a ${fase}.`
}

function faixaDe(status: StatusCamera, t: Teste): Faixa {
  if (status !== 'ligada') {
    return { tom: 'guia', icone: 'info', texto: 'Aparelho parado e nivelado, na altura da cintura.' }
  }
  if (t.aviso) return { tom: 'alerta', icone: 'warning', texto: textoAviso(t.aviso, t.fase) }
  const [icone, texto] = instrucao(t)
  return { tom: t.fase === 'fim' ? 'ok' : 'guia', icone, texto }
}

const NIVEIS = { equilibrado: 'Equilibrado', leve: 'Diferença leve', marcante: 'Diferença marcante' }

const desnivelTexto = (parte: string, graus: number) =>
  Math.abs(graus) < 2
    ? `${parte} nivelados`
    : `${parte}: direito ${Math.abs(Math.round(graus))}° mais ${graus > 0 ? 'alto' : 'baixo'}`

function CartaoResultado({ r, irPara }: { r: Resultado; irPara: (aba: Aba) => void }) {
  return (
    <div className="cartao resultado">
      <div className="resultado-topo">
        <span className={`selo-nivel selo-nivel--${r.nivel}`}>
          <Icone nome={r.nivel === 'equilibrado' ? 'check_circle' : 'warning'} tamanho={15} />
          {NIVEIS[r.nivel]} · {Math.round(r.percentual)}%
        </span>
        <span className="placar-linha">
          <i className="cor cor--e" /> {r.esquerda}° <i className="cor cor--d" /> {r.direita}°
        </span>
      </div>
      <p className="destaque">{sugerir(r).texto}</p>
      <p className="postura">
        Parado: {desnivelTexto('ombros', r.ombros)} · {desnivelTexto('quadris', r.quadris)}.
      </p>
      <p className="nota">Referência do app, não é critério clínico. Compare sempre com a câmera no mesmo lugar.</p>
      <button className="botao botao--principal botao--largo" onClick={() => irPara('exercicios')}>
        Ver exercícios <Icone nome="arrow_forward" />
      </button>
    </div>
  )
}

export function Simetria({ irPara }: { irPara: (aba: Aba) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const testeRef = useRef(novoTeste())
  const [teste, setTeste] = useState(novoTeste)
  const [invertida, setInvertida] = useState(false)
  const pintadoRef = useRef(0)
  const avisoRef = useRef(0)

  useEffect(() => calar, [])

  const mostrar = (t: Teste) => {
    testeRef.current = t
    setTeste(t)
  }

  const concluir = (t: Teste) => {
    const r = resultado(t)
    if (!r) return
    const { esquerda, direita, ombros, quadris } = r
    atualizar((d) => ({ ...d, testes: [...d.testes, { ...carimbo(), esquerda, direita, ombros, quadris }] }))
    falar(`Teste concluído. Esquerda, ${esquerda} graus. Direita, ${direita} graus.`)
  }

  const anunciar = (antes: Teste, depois: Teste, agora: number) => {
    if (depois.fase !== antes.fase) {
      if (depois.fase === 'fim') concluir(depois)
      else if (depois.fase !== 'enquadrar') falar(FALAS[depois.fase])
    } else if (depois.picosE.length > antes.picosE.length || depois.picosD.length > antes.picosD.length) {
      falar('Uma. Mais uma.')
    } else if (depois.aviso && agora - avisoRef.current > 5000) {
      avisoRef.current = agora
      falar(textoAviso(depois.aviso, depois.fase))
    }
  }

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura, invertida) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo)
    const antes = testeRef.current
    const depois = avancar(antes, corpo, q.agora)
    testeRef.current = depois
    anunciar(antes, depois, q.agora)
    // A tela atualiza 10 vezes por segundo; o esqueleto, a cada quadro.
    if (depois.fase !== antes.fase || depois.aviso !== antes.aviso || q.agora - pintadoRef.current > 100) {
      pintadoRef.current = q.agora
      setTeste(depois)
    }
  }

  const { videoRef, status, erro, ligar, parar } = usePoseCamera(aoReceber)

  const recomecar = () => {
    calar()
    avisoRef.current = 0
    mostrar(novoTeste())
  }
  const ligarCamera = () => {
    falar('Vamos medir seus dois lados. Fique de frente para a câmera.')
    if (testeRef.current.fase === 'fim') mostrar(novoTeste())
    void ligar()
  }
  const desligar = () => {
    parar()
    calar()
    if (testeRef.current.fase !== 'fim') mostrar(novoTeste())
  }
  const naoConsigo = () => {
    const antes = testeRef.current
    const depois = registrarLado(antes)
    mostrar(depois)
    anunciar(antes, depois, performance.now())
  }

  const r = resultado(teste)
  const ligada = status === 'ligada'
  const medindo = teste.fase === 'esquerda' || teste.fase === 'direita'
  const destaque = medindo ? (teste.fase as 'esquerda' | 'direita') : null
  const picoE = Math.max(0, ...teste.picosE, teste.fase === 'esquerda' ? teste.maximo : 0)
  const picoD = Math.max(0, ...teste.picosD, teste.fase === 'direita' ? teste.maximo : 0)
  const etapaAtual = teste.fase === 'fim' ? ETAPAS.length : ETAPAS.findIndex((e) => e.fases.includes(teste.fase))

  return (
    <div className="tela-camera tela-simetria" data-camera={ligada ? 'ligada' : 'desligada'}>
      <Palco
        videoRef={videoRef}
        canvasRef={canvasRef}
        status={status}
        erro={erro}
        convite={CONVITE}
        faixa={faixaDe(status, teste)}
        passo={etapaAtual < ETAPAS.length ? `${etapaAtual + 1}/${ETAPAS.length}` : undefined}
        aoLigar={ligarCamera}
      >
        {/* Em telas estreitas os ângulos vão sobre a imagem, grandes para ler de longe. */}
        {ligada && !r ? (
          <div className="marcadores">
            <div className={destaque === 'esquerda' ? 'marcador marcador--e ativo' : 'marcador marcador--e'}>
              <span>Esquerda</span>
              <b>{Math.round(picoE)}°</b>
            </div>
            <div className={destaque === 'direita' ? 'marcador marcador--d ativo' : 'marcador marcador--d'}>
              <span>Direita</span>
              <b>{Math.round(picoD)}°</b>
            </div>
          </div>
        ) : null}
      </Palco>

      <div className="controles">
        {medindo ? (
          <button className="botao" onClick={naoConsigo} title="Não consigo ir além: guardar e passar adiante">
            <Icone nome="skip_next" tamanho={18} /> Não vou além
          </button>
        ) : null}
        {teste.fase !== 'enquadrar' ? (
          <button className="botao" onClick={recomecar}>
            <Icone nome="restart_alt" tamanho={18} /> Recomeçar
          </button>
        ) : null}
        {ligada ? (
          <button className="botao" onClick={desligar}>
            <Icone nome="videocam_off" tamanho={18} /> Desligar
          </button>
        ) : null}
        <button
          className="botao"
          aria-pressed={invertida}
          title="Minha câmera é invertida"
          onClick={() => {
            setInvertida((v) => !v)
            recomecar()
          }}
        >
          <Icone nome="swap_horiz" tamanho={18} /> Inverter lados
        </button>
      </div>

      <aside className="lateral">
        <div className="cartao cartao-gonio">
          <Goniometro
            atual={ligada && teste.base ? teste.inclinacao : 0}
            esquerda={picoE}
            direita={picoD}
            destaque={destaque}
          />
        </div>

        {r ? (
          <CartaoResultado r={r} irPara={irPara} />
        ) : (
          <ol className="cartao passos">
            {ETAPAS.map((e, i) => (
              <li key={e.titulo} className={i < etapaAtual ? 'feito' : i === etapaAtual && ligada ? 'agora' : ''}>
                <i>{i < etapaAtual ? <Icone nome="check_circle" tamanho={16} /> : i + 1}</i>
                <span>
                  <b>{e.titulo}</b>
                  <small>{e.texto}</small>
                </span>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  )
}
