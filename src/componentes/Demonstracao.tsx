// Toca a demonstração animada de um movimento, com legenda e, se pedido, narração.
import { memo, useEffect, useRef, useState } from 'react'
import { duracaoDe, fimDoTrecho, MOVIMENTOS, poseDe, quadroEm, type Cor, type Movimento, type NomeMovimento, type Peca } from '../dados/movimentos.ts'
import { falar, vozLigada, vozOcupada } from '../lib/voz.ts'
import { Icone } from './Icone.tsx'

const CORES: Record<Cor, string> = { corpo: '#dbeafe', apoio: '#8fb0e8', esq: 'var(--esq)', dir: 'var(--dir)' }

function desenhar(peca: Peca, i: number) {
  if (peca.tipo === 'cabeca') {
    return <circle key={i} className="demo-cabeca" cx={peca.centro[0]} cy={peca.centro[1]} r={12} />
  }
  if (peca.tipo === 'peso') {
    return <circle key={i} className="demo-peso" cx={peca.centro[0]} cy={peca.centro[1]} r={peca.raio} />
  }
  if (peca.tipo === 'tronco') {
    return <path key={i} className="demo-tronco" d={`M ${peca.de} Q ${peca.controle} ${peca.ate}`} />
  }
  const pontos = peca.pontos.map((p) => p.join(',')).join(' ')
  if (peca.tipo === 'objeto') return <polyline key={i} className="demo-objeto" points={pontos} />
  if (peca.tipo === 'elastico') return <polyline key={i} className="demo-elastico" points={pontos} />
  return (
    <polyline
      key={i}
      className={peca.longe ? 'demo-membro demo-membro--longe' : 'demo-membro'}
      stroke={CORES[peca.cor]}
      points={pontos}
    />
  )
}

/** A posição do exercício, parada: a miniatura nas listas de vídeos. */
export function Posicao({ movimento }: { movimento: NomeMovimento }) {
  const m: Movimento = MOVIMENTOS[movimento]
  return (
    <svg className="posicao" viewBox="0 0 320 200" aria-hidden="true">
      <line className="demo-chao" x1={14} x2={306} y1={m.chao + 6} y2={m.chao + 6} />
      {m.desenhar(poseDe(m)).map(desenhar)}
    </svg>
  )
}

type Props = {
  movimento: NomeMovimento
  titulo: string
  narrar?: boolean
  /** Dito antes da primeira legenda (nome do exercício e onde pôr o celular). */
  abertura?: string
  /** Explica uma vez só; depois o vídeo continua em silêncio. */
  umaVez?: boolean
}

// Memorizado: o relógio do treino redesenha a tela várias vezes por segundo, e o vídeo não precisa ir junto.
export const Demonstracao = memo(function Demonstracao({ movimento, titulo, narrar: pedirNarracao = false, abertura, umaVez = false }: Props) {
  // Dois relógios: o da imagem e o da legenda, que na narração anda no ritmo da voz.
  const [tempos, setTempos] = useState({ imagem: 0, legenda: 0 })
  const temposRef = useRef(tempos)
  const [pausado, setPausado] = useState(false)
  const m: Movimento = MOVIMENTOS[movimento]
  const { p } = quadroEm(m, tempos.imagem)
  const { indice, legenda } = quadroEm(m, tempos.legenda)
  const primeiraVolta = tempos.legenda < duracaoDe(m)
  const narrar = pedirNarracao && (!umaVez || primeiraVolta)

  useEffect(() => {
    if (pausado) return
    let pedido = 0
    let antes = performance.now()
    let acumulado = 0
    // Legenda seguinte já pedida à voz, à espera de começar a soar.
    type Espera = { desde: number; soando: boolean }
    let proxima: Espera | null = null
    const passo = (agora: number) => {
      acumulado += Math.max(0, Math.min(100, agora - antes))
      antes = agora
      // 30 quadros por segundo bastam ao desenho e poupam o celular.
      if (acumulado >= 32) {
        const avanco = acumulado
        acumulado = 0
        let { imagem, legenda } = temposRef.current
        // Explicando uma vez só, a última legenda não puxa a primeira de novo.
        if (!narrar || !vozLigada() || (umaVez && fimDoTrecho(m, legenda) >= duracaoDe(m))) legenda = imagem += avanco
        else {
          const fim = fimDoTrecho(m, legenda)
          const texto = quadroEm(m, fim).legenda
          if (legenda + avanco < fim) legenda += avanco
          else if (texto === quadroEm(m, legenda).legenda) legenda = fim
          else if (proxima && (proxima.soando || agora - proxima.desde > 1500)) {
            // A voz começou (ou não respondeu): a tela passa junto para a legenda nova.
            legenda = fim
            proxima = null
          } else {
            legenda = fim - 1
            if (!proxima && !vozOcupada()) {
              const pedida: Espera = { desde: agora, soando: false }
              proxima = pedida
              falar(texto, () => (pedida.soando = true))
            }
          }
          // Caminhada e marcha não param para a voz; nos outros, a imagem espera junto.
          imagem = m.ciclo ? imagem + avanco : legenda
        }
        temposRef.current = { imagem, legenda }
        setTempos(temposRef.current)
      }
      pedido = requestAnimationFrame(passo)
    }
    pedido = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(pedido)
  }, [pausado, narrar, m])

  useEffect(() => {
    if (narrar && !pausado) falar(abertura && primeiraVolta && indice === 0 ? `${abertura} ${legenda}.` : legenda)
  }, [legenda, narrar, pausado])

  return (
    <figure className="demo">
      <button type="button" className="demo-tela" onClick={() => setPausado((v) => !v)} aria-label={pausado ? 'Continuar o vídeo' : 'Pausar o vídeo'}>
        <svg viewBox="0 0 320 200" role="img" aria-label={`Demonstração: ${titulo}`}>
          <line className="demo-chao" x1={14} x2={306} y1={m.chao + 6} y2={m.chao + 6} />
          {m.desenhar(p).map(desenhar)}
        </svg>
        <span className="demo-estado">
          <Icone nome={pausado ? 'play_arrow' : 'pause'} tamanho={16} />
        </span>
      </button>
      <figcaption>
        {m.chaves.length > 1 ? (
          <span className="demo-pontos" aria-hidden="true">
            {m.chaves.map((_, i) => (
              <i key={i} className={i === indice ? 'atual' : ''} />
            ))}
          </span>
        ) : null}
        <b>{legenda}</b>
      </figcaption>
    </figure>
  )
})
