// O percurso feito na rua num mapa escuro. A biblioteca do mapa (MapLibre) só é baixada quando há
// percurso para mostrar; sem mapa (sem internet ou sem WebGL2), o traçado aparece sozinho.
import { useEffect, useRef, useState } from 'react'
import type { GeoJSONSource, Map as Mapa, Marker } from 'maplibre-gl'
import type { Ponto, Trilha } from '../analise/percurso.ts'
import { desenhoDe, estiloDoMapa, limitesDe, linhasDe } from '../dados/mapa.ts'

async function carregarMaplibre() {
  const [maplibre, { default: trabalhador }] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ])
  maplibre.setWorkerUrl(trabalhador)
  return maplibre
}

type Pronto = { maplibre: Awaited<ReturnType<typeof carregarMaplibre>>; mapa: Mapa }
type Marcadores = { inicio?: Marker; atual?: Marker; km: Marker[] }

const ENQUADRAR = { padding: 36, maxZoom: 16.5 }
const SEM_MARCOS: Ponto[] = []

const marcador = (classe: string, texto = '') => {
  const elemento = document.createElement('div')
  elemento.className = `marco ${classe}`
  elemento.textContent = texto
  return elemento
}

type Props = {
  trilha: Trilha
  /** Onde cada quilômetro foi completado. */
  marcos?: Ponto[]
  /** Durante o treino: o mapa acompanha sozinho e o último ponto pulsa. */
  aoVivo?: boolean
  /** O que dizer enquanto não há nenhum ponto. */
  vazio?: string
}

export function MapaDoPercurso({ trilha, marcos = SEM_MARCOS, aoVivo = false, vazio = 'Sem percurso' }: Props) {
  const telaRef = useRef<HTMLDivElement>(null)
  const marcadoresRef = useRef<Marcadores>({ km: [] })
  const [pronto, setPronto] = useState<Pronto | null>(null)
  const temPontos = trilha.length > 0
  // O mapa nasce enquadrando o que já existe; as mudanças seguintes entram pelo outro efeito.
  const trilhaRef = useRef(trilha)
  useEffect(() => {
    trilhaRef.current = trilha
  }, [trilha])

  useEffect(() => {
    if (!temPontos) return
    let vivo = true
    let criado: Mapa | undefined
    carregarMaplibre()
      .then((maplibre) => {
        if (!vivo || !telaRef.current) return
        const mapa = new maplibre.Map({
          container: telaRef.current,
          style: estiloDoMapa(),
          bounds: limitesDe(trilhaRef.current),
          fitBoundsOptions: ENQUADRAR,
          attributionControl: false,
          interactive: !aoVivo,
          dragRotate: false,
          pitchWithRotate: false,
        })
        criado = mapa
        mapa.once('load', () => {
          if (vivo) setPronto({ maplibre, mapa })
        })
      })
      // Sem o mapa, o traçado desenhado por baixo continua valendo.
      .catch(() => {})
    return () => {
      vivo = false
      criado?.remove()
      marcadoresRef.current = { km: [] }
      setPronto(null)
    }
  }, [temPontos, aoVivo])

  useEffect(() => {
    if (!pronto) return
    const { maplibre, mapa } = pronto
    mapa.getSource<GeoJSONSource>('percurso')?.setData(linhasDe(trilha))
    const feitos = marcadoresRef.current
    const inicio = trilha[0]?.[0]
    const fim = trilha.at(-1)?.at(-1)
    if (inicio) feitos.inicio ??= new maplibre.Marker({ element: marcador('marco--inicio') }).setLngLat(inicio).addTo(mapa)
    // Em percursos longos, só alguns quilômetros ganham placa, para o mapa não lotar.
    const passo = Math.max(1, Math.ceil(marcos.length / 12))
    const placas = marcos.map((ponto, i) => ({ ponto, km: i + 1 })).filter((m) => m.km % passo === 0)
    if (feitos.km.length !== placas.length) {
      feitos.km.forEach((m) => m.remove())
      feitos.km = placas.map((m) => new maplibre.Marker({ element: marcador('marco--km', `${m.km} km`) }).setLngLat(m.ponto).addTo(mapa))
    }
    if (fim) {
      feitos.atual ??= new maplibre.Marker({ element: marcador(aoVivo ? 'marco--atual marco--pulsando' : 'marco--atual') }).setLngLat(fim).addTo(mapa)
      feitos.atual.setLngLat(fim)
    }
    mapa.fitBounds(limitesDe(trilha), { ...ENQUADRAR, duration: aoVivo ? 600 : 0 })
  }, [pronto, trilha, marcos, aoVivo])

  const desenho = temPontos && !pronto ? desenhoDe(trilha) : null

  return (
    <div className="mapa-percurso" data-pronto={pronto ? '' : undefined} role="img" aria-label="Mapa do percurso">
      {desenho ? (
        <svg className="mapa-traco" viewBox={desenho.viewBox}>
          {desenho.linhas.map((linha, i) => (
            <polyline key={i} points={linha.map((p) => p.join(',')).join(' ')} vectorEffect="non-scaling-stroke" />
          ))}
          {desenho.linhas.length ? <circle cx={desenho.linhas.at(-1)?.at(-1)?.[0]} cy={desenho.linhas.at(-1)?.at(-1)?.[1]} r={desenho.raio} /> : null}
        </svg>
      ) : null}
      <div className="mapa-tela">
        <div ref={telaRef} />
      </div>
      {temPontos ? null : <p className="mapa-vazio">{vazio}</p>}
      {pronto ? <p className="mapa-creditos">© OpenStreetMap · OpenMapTiles · OpenFreeMap</p> : null}
    </div>
  )
}
