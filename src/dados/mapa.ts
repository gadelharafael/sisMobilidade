// Mapa escuro nas cores do app, sobre os blocos gratuitos do OpenFreeMap (dados do OpenStreetMap,
// sem chave e sem cadastro), com o percurso em destaque.
import type { StyleSpecification } from 'maplibre-gl'
import type { Trilha } from '../analise/percurso.ts'

const COR = {
  fundo: '#0a1430',
  agua: '#0b2654',
  verde: '#0e2b3a',
  predio: '#132246',
  caminho: '#2b4273',
  rua: '#22376a',
  avenida: '#31508b',
  via: '#3f66a8',
  nome: '#8da1cd',
  lugar: '#b4c4ea',
}

type Camada = StyleSpecification['layers'][number]

/** Ruas de um tipo, engrossando com o zoom. */
const ruas = (id: string, classes: string[], cor: string, fina: number, larga: number): Camada => ({
  id,
  type: 'line',
  source: 'mapa',
  'source-layer': 'transportation',
  filter: ['match', ['get', 'class'], classes, true, false],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': cor, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, fina, 18, larga] },
})

export const estiloDoMapa = (): StyleSpecification => ({
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    mapa: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    percurso: { type: 'geojson', lineMetrics: true, data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    { id: 'fundo', type: 'background', paint: { 'background-color': COR.fundo } },
    {
      id: 'mata',
      type: 'fill',
      source: 'mapa',
      'source-layer': 'landcover',
      filter: ['match', ['get', 'class'], ['wood', 'grass', 'wetland'], true, false],
      paint: { 'fill-color': COR.verde },
    },
    { id: 'parques', type: 'fill', source: 'mapa', 'source-layer': 'park', paint: { 'fill-color': COR.verde, 'fill-opacity': 0.7 } },
    { id: 'agua', type: 'fill', source: 'mapa', 'source-layer': 'water', paint: { 'fill-color': COR.agua } },
    { id: 'predios', type: 'fill', source: 'mapa', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': COR.predio } },
    {
      ...ruas('caminhos', ['path', 'track'], COR.caminho, 0.5, 3),
      paint: { 'line-color': COR.caminho, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.6, 18, 3], 'line-dasharray': [2, 1.5] },
    } as Camada,
    ruas('ruas', ['minor', 'service'], COR.rua, 0.8, 12),
    ruas('avenidas', ['primary', 'secondary', 'tertiary'], COR.avenida, 1.4, 18),
    ruas('vias', ['motorway', 'trunk'], COR.via, 2, 22),
    {
      id: 'nomes-de-rua',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'transportation_name',
      minzoom: 14,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: { 'text-color': COR.nome, 'text-halo-color': COR.fundo, 'text-halo-width': 1.4 },
    },
    {
      id: 'lugares',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'place',
      filter: ['match', ['get', 'class'], ['city', 'town', 'village', 'suburb', 'neighbourhood'], true, false],
      layout: {
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
        'text-transform': 'uppercase',
        'text-letter-spacing': 0.08,
      },
      paint: { 'text-color': COR.lugar, 'text-halo-color': COR.fundo, 'text-halo-width': 1.4 },
    },
    // O percurso: um brilho largo por baixo e o traço em degradê por cima.
    {
      id: 'percurso-brilho',
      type: 'line',
      source: 'percurso',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#38bdf8', 'line-width': 16, 'line-blur': 12, 'line-opacity': 0.6 },
    },
    {
      id: 'percurso',
      type: 'line',
      source: 'percurso',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-width': 5,
        'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#22d3ee', 0.5, '#60a5fa', 1, '#a78bfa'],
      },
    },
  ],
})

/** O percurso no formato do mapa; trecho de um ponto só ainda não é linha. */
export const linhasDe = (trilha: Trilha) => ({
  type: 'FeatureCollection' as const,
  features: trilha
    .filter((trecho) => trecho.length > 1)
    .map((trecho) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: trecho } })),
})

/** [[oeste, sul], [leste, norte]] do percurso, com pelo menos uns cem metros de lado. */
export function limitesDe(trilha: Trilha): [[number, number], [number, number]] {
  let oeste = Infinity
  let sul = Infinity
  let leste = -Infinity
  let norte = -Infinity
  for (const [lon, lat] of trilha.flat()) {
    oeste = Math.min(oeste, lon)
    leste = Math.max(leste, lon)
    sul = Math.min(sul, lat)
    norte = Math.max(norte, lat)
  }
  const folga = 0.0005
  const meioLon = Math.max(folga - (leste - oeste) / 2, 0)
  const meioLat = Math.max(folga - (norte - sul) / 2, 0)
  return [
    [oeste - meioLon, sul - meioLat],
    [leste + meioLon, norte + meioLat],
  ]
}

/** O traçado em coordenadas de desenho, para quando o mapa não pode ser mostrado. */
export function desenhoDe(trilha: Trilha) {
  const [[oeste, sul], [leste, norte]] = limitesDe(trilha)
  // Um grau de longitude encolhe longe do equador.
  const achatar = Math.cos((((sul + norte) / 2) * Math.PI) / 180)
  const x = (lon: number) => (lon - oeste) * achatar * 1e5
  const y = (lat: number) => (norte - lat) * 1e5
  const largura = x(leste)
  const altura = y(sul)
  const folga = Math.max(largura, altura) * 0.1
  return {
    viewBox: `${-folga} ${-folga} ${largura + 2 * folga} ${altura + 2 * folga}`,
    raio: Math.max(largura, altura) * 0.025,
    linhas: trilha.map((trecho) => trecho.map(([lon, lat]) => [x(lon), y(lat)] as const)),
  }
}
