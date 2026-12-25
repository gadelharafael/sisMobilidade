// Gráfico de linhas: um eixo, linhas de 2px, legenda, dica ao passar o dedo e tabela.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

export type Serie = { nome: string; cor: string; valores: number[] }

type Props = { titulo: string; unidade: string; rotulos: string[]; series: Serie[]; maximoMinimo?: number }

const MARGEM = { cima: 16, baixo: 28, esquerda: 34, direita: 40 }

export function Grafico({ titulo, unidade, rotulos, series, maximoMinimo = 10 }: Props) {
  const caixaRef = useRef<HTMLDivElement>(null)
  const [{ largura, altura }, setTamanho] = useState({ largura: 600, altura: 200 })
  const [ativo, setAtivo] = useState<number | null>(null)

  // O gráfico preenche o espaço que o layout der, sem empurrar a tela.
  useEffect(() => {
    const caixa = caixaRef.current
    if (!caixa) return
    const observador = new ResizeObserver(([e]) =>
      setTamanho({ largura: e.contentRect.width, altura: Math.max(110, e.contentRect.height) }),
    )
    observador.observe(caixa)
    return () => observador.disconnect()
  }, [])

  const n = rotulos.length
  const maior = Math.max(maximoMinimo, ...series.flatMap((s) => s.valores))
  const passoY = maior > 20 ? 10 : 5
  const topo = Math.ceil(maior / passoY) * passoY
  const util = Math.max(1, largura - MARGEM.esquerda - MARGEM.direita)
  const x = (i: number) => MARGEM.esquerda + (n === 1 ? util / 2 : (util * i) / (n - 1))
  const y = (v: number) => MARGEM.cima + (altura - MARGEM.cima - MARGEM.baixo) * (1 - v / topo)
  const marcas = Array.from({ length: topo / passoY + 1 }, (_, i) => i * passoY)
  const saltoRotulo = Math.max(1, Math.ceil((n * 46) / util))

  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    const i = n === 1 ? 0 : Math.round(((px - MARGEM.esquerda) / util) * (n - 1))
    setAtivo(Math.max(0, Math.min(n - 1, i)))
  }
  const teclar = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const passo = e.key === 'ArrowLeft' ? -1 : 1
    setAtivo((i) => Math.max(0, Math.min(n - 1, (i ?? n - 1) + passo)))
  }
  const indice = ativo !== null && ativo < n ? ativo : null

  // Afasta os rótulos finais quando as linhas terminam quase juntas.
  const finais = series.map((s) => ({ cor: s.cor, valor: s.valores[n - 1], y: y(s.valores[n - 1]) }))
  if (finais.length === 2 && Math.abs(finais[0].y - finais[1].y) < 14) {
    const [alta, baixa] = finais[0].y <= finais[1].y ? [finais[0], finais[1]] : [finais[1], finais[0]]
    const centro = (alta.y + baixa.y) / 2
    alta.y = centro - 7
    baixa.y = centro + 7
  }

  return (
    <figure className="grafico">
      <figcaption>
        <h3>{titulo}</h3>
        {series.length > 1 ? (
          <ul className="legenda">
            {series.map((s) => (
              <li key={s.nome}>
                <i style={{ background: s.cor }} /> {s.nome}
              </li>
            ))}
          </ul>
        ) : null}
      </figcaption>
      <div ref={caixaRef} className="grafico-caixa">
        <svg
          width={largura}
          height={altura}
          tabIndex={0}
          role="img"
          aria-label={`${titulo}. Use as setas para ler cada registro.`}
          onPointerMove={apontar}
          onPointerDown={apontar}
          onPointerLeave={() => setAtivo(null)}
          onKeyDown={teclar}
          onBlur={() => setAtivo(null)}
        >
          {marcas.map((m) => (
            <g key={m}>
              <line className="grade" x1={MARGEM.esquerda} x2={MARGEM.esquerda + util} y1={y(m)} y2={y(m)} />
              <text className="eixo" x={MARGEM.esquerda - 8} y={y(m) + 4} textAnchor="end">
                {m}
              </text>
            </g>
          ))}
          {rotulos.map((r, i) =>
            (n - 1 - i) % saltoRotulo === 0 ? (
              <text key={i} className="eixo" x={x(i)} y={altura - 8} textAnchor="middle">
                {r}
              </text>
            ) : null,
          )}
          {indice !== null ? (
            <line className="mira" x1={x(indice)} x2={x(indice)} y1={MARGEM.cima} y2={altura - MARGEM.baixo} />
          ) : null}
          {series.map((s) => (
            <g key={s.nome}>
              <polyline className="linha" stroke={s.cor} points={s.valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
              {s.valores.map((v, i) => (
                <circle key={i} className="marcador-ponto" cx={x(i)} cy={y(v)} r={indice === i ? 6 : 4.5} fill={s.cor} />
              ))}
            </g>
          ))}
          {finais.map((f) => (
            <text key={f.cor} className="valor-final" x={x(n - 1) + 10} y={f.y + 4}>
              {f.valor}
              {unidade}
            </text>
          ))}
        </svg>
        {indice !== null ? (
          <div className="dica" style={{ left: Math.max(60, Math.min(largura - 60, x(indice))) }}>
            <strong>{rotulos[indice]}</strong>
            {series.map((s) => (
              <span key={s.nome}>
                <i style={{ background: s.cor }} /> {s.nome}: {s.valores[indice]}
                {unidade}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <details>
        <summary>Ver em tabela</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Data</th>
              {series.map((s) => (
                <th scope="col" key={s.nome}>
                  {s.nome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rotulos.map((r, i) => (
              <tr key={i}>
                <th scope="row">{r}</th>
                {series.map((s) => (
                  <td key={s.nome}>
                    {s.valores[i]}
                    {unidade}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
