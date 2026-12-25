// Toca a demonstração animada de um movimento, com legenda e, se pedido, narração.
import { useEffect, useState } from 'react'
import { MOVIMENTOS, quadroEm, type Cor, type Movimento, type NomeMovimento, type Peca } from '../dados/movimentos.ts'
import { falar } from '../lib/voz.ts'
import { Icone } from './Icone.tsx'

const CORES: Record<Cor, string> = { corpo: '#dbeafe', apoio: '#8fb0e8', esq: 'var(--esq)', dir: 'var(--dir)' }

function desenhar(peca: Peca, i: number) {
  if (peca.tipo === 'cabeca') {
    return <circle key={i} className="demo-cabeca" cx={peca.centro[0]} cy={peca.centro[1]} r={12} />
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

type Props = { movimento: NomeMovimento; titulo: string; narrar?: boolean }

export function Demonstracao({ movimento, titulo, narrar = false }: Props) {
  const [tempo, setTempo] = useState(0)
  const [pausado, setPausado] = useState(false)
  const m: Movimento = MOVIMENTOS[movimento]
  const { p, indice, legenda } = quadroEm(m, tempo)

  useEffect(() => {
    if (pausado) return
    let pedido = 0
    let antes = performance.now()
    let acumulado = 0
    const passo = (agora: number) => {
      acumulado += Math.max(0, Math.min(100, agora - antes))
      antes = agora
      // 30 quadros por segundo bastam ao desenho e poupam o celular.
      if (acumulado >= 32) {
        const avanco = acumulado
        acumulado = 0
        setTempo((t) => t + avanco)
      }
      pedido = requestAnimationFrame(passo)
    }
    pedido = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(pedido)
  }, [pausado])

  useEffect(() => {
    if (narrar && !pausado) falar(legenda)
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
}
