// Raio-X da postura: a câmera fotografa de frente e de lado, mede e indica exercícios.
// As fotos ficam só na memória desta tela; guardamos apenas os números.
import { useEffect, useRef, useState } from 'react'
import {
  achar,
  ajustes,
  avancarRaioX,
  nomeCurto,
  notaDe,
  novaCaptura,
  sugeridos,
  tracoDaCabeca,
  type Achado,
  type AvisoRaioX,
  type Captura,
} from '../analise/postura.ts'
import { FontesDaCamera } from '../componentes/FontesDaCamera.tsx'
import { Icone } from '../componentes/Icone.tsx'
import { Palco, type Faixa } from '../componentes/Palco.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { planoDoAvulso } from '../dados/gerador.ts'
import type { Exercicio } from '../dados/exercicios.ts'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import { atualizar, carimbo, lerDados, type RaioXSalvo } from '../lib/armazenamento.ts'
import { criarCartao, enviarCartao } from '../lib/cartao.ts'
import { calar, falar, falarNaVez } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo, type Corpo } from '../pose/geometria.ts'
import { usePoseCamera, type Fonte, type Quadro, type StatusCamera } from '../pose/usePoseCamera.ts'

export type Fotos = { frente: string; lado: string }
type Resultado = { nota: number; achados: Achado[]; anterior: RaioXSalvo | undefined; fotos: Fotos }

const AVISOS: Record<Exclude<AvisoRaioX, null>, string> = {
  corpo: 'Mostre o corpo inteiro',
  'de-frente': 'Fique de frente',
  'de-lado': 'Agora vire de lado',
  parado: 'Fique parado',
}

function faixaDe(status: StatusCamera, c: Captura): Faixa {
  if (status !== 'ligada') return { tom: 'guia', icone: 'info', texto: 'Celular a uns 2,5 metros' }
  if (c.contagem !== null) return { tom: 'ok', icone: 'timer', texto: `Parado! Foto em ${c.contagem}` }
  if (c.aviso) return { tom: c.aviso === 'de-lado' ? 'guia' : 'alerta', icone: c.aviso === 'de-lado' ? 'swap_horiz' : 'warning', texto: AVISOS[c.aviso] }
  return { tom: 'guia', icone: 'accessibility_new', texto: c.fase === 'lado' ? 'De lado, parado' : 'De frente, parado' }
}

/** A foto do momento, recortada em volta do corpo, com os pontos por cima. */
function fotografar(video: HTMLVideoElement, corpo: Corpo, espelhar: boolean) {
  const { videoWidth: L, videoHeight: A } = video
  const esqueleto = document.createElement('canvas')
  desenhar(esqueleto, L, A, corpo, espelhar, tracoDaCabeca(corpo))
  const pontos = Object.values(corpo).filter((p) => p.v >= 0.5)
  const xs = pontos.map((p) => (espelhar ? L - p.x : p.x))
  const ys = pontos.map((p) => p.y)
  // 3:5 em volta do corpo, com folga para o alto da cabeça.
  const altura = Math.min(A, (Math.max(...ys) - Math.min(...ys)) * 1.22)
  const largura = altura * 0.6
  const dentro = (v: number, max: number) => (max < 0 ? max / 2 : Math.min(Math.max(v, 0), max))
  const x = dentro((Math.min(...xs) + Math.max(...xs)) / 2 - largura / 2, L - largura)
  const y = dentro((Math.min(...ys) + Math.max(...ys)) / 2 - altura * 0.53, A - altura)

  const foto = document.createElement('canvas')
  foto.width = 420
  foto.height = 700
  const g = foto.getContext('2d')!
  g.fillStyle = '#040915'
  g.fillRect(0, 0, 420, 700)
  const escala = 700 / altura
  g.scale(escala, escala)
  g.translate(-x, -y)
  g.save()
  if (espelhar) {
    g.translate(L, 0)
    g.scale(-1, 1)
  }
  g.drawImage(video, 0, 0, L, A)
  g.restore()
  g.fillStyle = 'rgba(4, 9, 21, 0.35)'
  g.fillRect(0, 0, L, A)
  g.drawImage(esqueleto, 0, 0)
  return foto.toDataURL('image/jpeg', 0.85)
}

export function RaioX() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const capturaRef = useRef(novaCaptura())
  const fotosRef = useRef<Partial<Fotos>>({})
  const avisoRef = useRef(0)
  const pintadoRef = useRef(0)
  const [captura, setCaptura] = useState(novaCaptura)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  useEffect(() => calar, [])

  const concluir = (c: Captura) => {
    parar()
    const medidas = { ...c.frente!, ...c.lado! }
    const achados = achar(medidas)
    const nota = notaDe(achados)
    const anterior = lerDados().raiox.at(-1)
    atualizar((d) => ({ ...d, raiox: [...d.raiox, { ...carimbo(), nota, medidas }] }))
    setResultado({ nota, achados, anterior, fotos: fotosRef.current as Fotos })
    const principal = ajustes(achados)[0]
    falar(`Raio X concluído. Nota ${nota}. ${principal ? `O principal: ${principal.nome}.` : 'Postura alinhada.'}`)
  }

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    const espelhar = fonte === 'frontal'
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo, espelhar, corpo ? tracoDaCabeca(corpo) : [])
    const antes = capturaRef.current
    const depois = avancarRaioX(antes, corpo, q.agora)
    capturaRef.current = depois

    if (depois.fase !== antes.fase && corpo && videoRef.current) {
      fotosRef.current[antes.fase as keyof Fotos] = fotografar(videoRef.current, corpo, espelhar)
      if (depois.fase === 'fim') return concluir(depois)
      falarNaVez('Foto de frente pronta. Agora vire de lado.', 'urgente')
      avisoRef.current = q.agora
    } else if (depois.contagem !== null && depois.contagem !== antes.contagem) {
      falarNaVez(String(depois.contagem), 'urgente')
    } else if (depois.aviso && q.agora - avisoRef.current > 5000) {
      avisoRef.current = q.agora
      falarNaVez(AVISOS[depois.aviso], 'correcao')
    }
    // O esqueleto é pintado a cada quadro; os textos, até 10 vezes por segundo.
    if (depois.fase !== antes.fase || depois.contagem !== antes.contagem || q.agora - pintadoRef.current > 100) {
      pintadoRef.current = q.agora
      setCaptura(depois)
    }
  }

  const { videoRef, hospedar, status, erro, fonte, preparando, ligar, parar, desligarCamera } = usePoseCamera(aoReceber)

  const zerar = () => {
    capturaRef.current = novaCaptura()
    fotosRef.current = {}
    setCaptura(capturaRef.current)
    setResultado(null)
  }
  const comecar = (origem?: Fonte) => {
    zerar()
    avisoRef.current = performance.now()
    falar('Raio X da postura. Fique de frente, com o corpo inteiro na imagem.')
    void ligar(origem)
  }
  const desligar = () => {
    desligarCamera()
    calar()
    zerar()
  }

  if (resultado) return <CartaoRaioX r={resultado} aoRefazer={zerar} />

  const ligada = status === 'ligada'
  return (
    <div className="tela-camera tela-raiox-camera" data-camera={ligada ? 'ligada' : 'desligada'}>
      <Palco
        hospedar={hospedar}
        canvasRef={canvasRef}
        status={status}
        preparando={preparando}
        erro={erro}
        convite="Foto de frente e de lado"
        faixa={faixaDe(status, captura)}
        passo={captura.fase === 'lado' ? '2/2' : '1/2'}
        espelhar={fonte === 'frontal'}
        aoLigar={() => comecar()}
        opcoes={<FontesDaCamera semVideo aoEscolher={comecar} />}
      >
        {ligada && captura.contagem !== null ? (
          <b className="contagem" key={captura.contagem} aria-hidden="true">
            {captura.contagem}
          </b>
        ) : null}
      </Palco>
      <div className="controles">
        {ligada ? (
          <button className="botao" onClick={desligar}>
            <Icone nome="videocam_off" tamanho={18} /> Desligar
          </button>
        ) : null}
      </div>
    </div>
  )
}

const LINHAS = 4

function CartaoRaioX({ r, aoRefazer }: { r: Resultado; aoRefazer: () => void }) {
  const [aberto, setAberto] = useState<Exercicio | null>(null)
  const [cartao, setCartao] = useState<File | null>(null)
  const lista = ajustes(r.achados)
  const antes = r.anterior ? achar(r.anterior.medidas) : null

  // O cartão fica pronto antes do toque: o iPhone só compartilha direto do clique.
  useEffect(() => {
    let vivo = true
    criarCartao(r.nota, lista, r.fotos).then(
      (arquivo) => {
        if (vivo) setCartao(arquivo)
      },
      () => {},
    )
    return () => {
      vivo = false
    }
  }, [r])

  return (
    <div className="tela-raiox">
      <header className="topo-raiox">
        <h2>Seu raio-X</h2>
        <small>{r.anterior ? `antes: ${r.anterior.nota}` : lista.length > LINHAS ? `+${lista.length - LINHAS} ajustes` : ''}</small>
        <b className="nota-raiox">
          {r.nota}
          <i>/10</i>
        </b>
      </header>

      <div className="fotos-raiox">
        <figure>
          <img src={r.fotos.frente} alt="Sua foto de frente com os pontos marcados" />
          <figcaption>De frente</figcaption>
        </figure>
        <figure>
          <img src={r.fotos.lado} alt="Sua foto de lado com os pontos marcados" />
          <figcaption>De lado</figcaption>
        </figure>
      </div>

      <ul className="linhas achados">
        {lista.slice(0, LINHAS).map((a) => (
          <li key={a.id} className={a.nivel}>
            <Icone nome="warning" tamanho={16} />
            <span>{a.nome}</span>
            {antes ? <small>antes {antes.find((x) => x.id === a.id)?.valor}</small> : null}
            <b>{a.valor}</b>
          </li>
        ))}
        {lista.length ? null : (
          <li className="ok">
            <Icone nome="check_circle" tamanho={16} />
            <span>Tudo alinhado. Continue assim</span>
          </li>
        )}
      </ul>

      <div className="sugeridos" role="group" aria-label="Exercícios para você, com vídeo">
        {sugeridos(r.achados).map((e) => (
          <button
            key={e.id}
            className="chip"
            onClick={() => {
              // Falar dentro do toque libera a narração no iPhone.
              falar(MOVIMENTOS[e.movimento].chaves[0].legenda)
              setAberto(e)
            }}
          >
            <Icone nome="play_arrow" tamanho={14} />
            <span>{nomeCurto(e)}</span>
          </button>
        ))}
      </div>

      <div className="acoes">
        <button className="botao" onClick={aoRefazer}>
          <Icone nome="restart_alt" tamanho={18} /> Refazer
        </button>
        <button className="botao botao--principal" onClick={() => cartao && enviarCartao(cartao)} disabled={!cartao}>
          <Icone nome="share" tamanho={18} /> Compartilhar
        </button>
      </div>
      <p className="nota centro">Referência do app, não clínica</p>

      {aberto ? <TreinoPlayer key={aberto.id} plano={planoDoAvulso(aberto)} nome={aberto.nome} aoFechar={() => setAberto(null)} /> : null}
    </div>
  )
}
