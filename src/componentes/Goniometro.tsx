// Mostrador em forma de goniômetro: o ponteiro segue o tronco e cada lado guarda o seu máximo.
const CX = 175
const CY = 168
const R = 126
/** 1 grau medido = 2 graus no mostrador, para as diferenças ficarem legíveis. */
const ESCALA = 2
const MARCAS = [-40, -30, -20, -10, 0, 10, 20, 30, 40]

/** Positivo = esquerda da tela, como num espelho. */
function ponto(graus: number, raio: number) {
  const a = (Math.max(-90, Math.min(90, graus * ESCALA)) * Math.PI) / 180
  return [CX - raio * Math.sin(a), CY - raio * Math.cos(a)] as const
}

function arco(graus: number) {
  const [x0, y0] = ponto(0, R)
  const [x1, y1] = ponto(graus, R)
  return `M ${x0} ${y0} A ${R} ${R} 0 0 ${graus > 0 ? 0 : 1} ${x1} ${y1}`
}

type Props = { atual: number; esquerda: number; direita: number; destaque: 'esquerda' | 'direita' | null }

export function Goniometro({ atual, esquerda, direita, destaque }: Props) {
  const [px, py] = ponto(atual, R - 20)
  return (
    <figure className="goniometro">
      <svg
        viewBox="0 0 350 186"
        role="img"
        aria-label={`Inclinação máxima: esquerda ${Math.round(esquerda)} graus, direita ${Math.round(direita)} graus`}
      >
        <path className="gonio-trilho" d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`} />
        {esquerda > 0.5 ? <path className="gonio-arco gonio-arco--e" d={arco(esquerda)} /> : null}
        {direita > 0.5 ? <path className="gonio-arco gonio-arco--d" d={arco(-direita)} /> : null}
        {MARCAS.map((m) => {
          const [x0, y0] = ponto(m, R + 11)
          const [x1, y1] = ponto(m, R + 17)
          const [tx, ty] = ponto(m, R + 31)
          return (
            <g key={m}>
              <line className="gonio-marca" x1={x0} y1={y0} x2={x1} y2={y1} />
              <text className="gonio-grau" x={tx} y={ty + 4}>
                {Math.abs(m)}°
              </text>
            </g>
          )
        })}
        <line className="gonio-prumo" x1={CX} y1={CY} x2={CX} y2={CY - R + 14} />
        <line className="gonio-ponteiro" x1={CX} y1={CY} x2={px} y2={py} />
        <circle className="gonio-eixo" cx={CX} cy={CY} r={9} />
      </svg>
      <div className="placar">
        <div className={destaque === 'esquerda' ? 'placar-lado ativo' : 'placar-lado'}>
          <span>
            <i className="cor cor--e" /> Esquerda
          </span>
          <b>{Math.round(esquerda)}°</b>
        </div>
        <div className={destaque === 'direita' ? 'placar-lado ativo' : 'placar-lado'}>
          <span>
            <i className="cor cor--d" /> Direita
          </span>
          <b>{Math.round(direita)}°</b>
        </div>
      </div>
    </figure>
  )
}
