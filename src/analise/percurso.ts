// Distância, ritmo e trajeto na rua, pelo GPS do celular. Descarta leituras ruins e o tremido de
// quem está parado. Só funciona com o app aberto e a tela ligada.
export type Posicao = { lat: number; lon: number; precisao: number; t: number }

/** [longitude, latitude], a ordem que o mapa usa. */
export type Ponto = [number, number]
/** Trechos contínuos do trajeto: pausa ou perda de sinal abre outro. */
export type Trilha = Ponto[][]

/** O trajeto guardado no histórico (vai para a conta de quem entra com senha). */
export type Trajeto = { modalidade: 'corrida' | 'bike'; trilha: Trilha; marcos: Ponto[]; metros: number; segundos: number; quilometros: number[] }

export type Percurso = {
  metros: number
  ultima: Posicao | null
  /** Hora (ms) da última leitura boa, para notar o sinal perdido. */
  lida: number
  /** Tempo de treino (s) ao completar cada quilômetro. */
  quilometros: number[]
  trilha: Trilha
  /** Onde cada quilômetro foi completado. */
  marcos: Ponto[]
}

export const novoPercurso = (): Percurso => ({ metros: 0, ultima: null, lida: 0, quilometros: [], trilha: [], marcos: [] })

/** Distância em metros entre dois pontos (haversine). */
export function metrosEntre(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h))
}

/** Cinco casas decimais dão cerca de um metro. */
const pontoDe = (p: Posicao): Ponto => [Math.round(p.lon * 1e5) / 1e5, Math.round(p.lat * 1e5) / 1e5]

// A trilha é trocada por uma nova a cada ponto, para a tela perceber a mudança.
const abrirTrecho = (p: Percurso, nova: Posicao) => {
  p.trilha = [...p.trilha, [pontoDe(nova)]]
}
const seguirTrecho = (p: Percurso, nova: Posicao) => {
  p.trilha = [...p.trilha.slice(0, -1), [...(p.trilha.at(-1) ?? []), pontoDe(nova)]]
}

/** Junta uma leitura. `segundos` é o tempo de treino; devolve o quilômetro completado, se houve. */
export function andar(p: Percurso, nova: Posicao, segundos: number, maximo = 12): number | null {
  if (nova.precisao > 30) return null
  const semSinal = nova.t - p.lida > 30_000
  p.lida = nova.t
  if (!p.ultima) {
    p.ultima = nova
    abrirTrecho(p, nova)
    return null
  }
  const metros = metrosEntre(p.ultima, nova)
  // Menos que a imprecisão pode ser só o GPS balançando.
  if (metros < Math.max(5, nova.precisao * 0.6)) return null
  const dt = (nova.t - p.ultima.t) / 1000
  p.ultima = nova
  // Salto impossível (perdeu o sinal e voltou longe).
  if (dt <= 0 || metros / dt > maximo) {
    abrirTrecho(p, nova)
    return null
  }
  p.metros += metros
  // Depois de um tempo sem sinal, o mapa não risca uma reta por cima do que não foi visto.
  if (semSinal && metros > 60) abrirTrecho(p, nova)
  else seguirTrecho(p, nova)
  if (p.metros < (p.quilometros.length + 1) * 1000) return null
  p.quilometros.push(segundos)
  p.marcos = [...p.marcos, pontoDe(nova)]
  return p.quilometros.length
}

/** Quebra o laço entre pausar e continuar: o trecho parado não conta. */
export const pausarPercurso = (p: Percurso) => {
  p.ultima = null
}

/** Menos pontos para guardar: um a cada `minimo` metros, sem perder o começo e o fim de cada trecho. */
export function reduzir(trilha: Trilha, minimo = 8): Trilha {
  const distancia = ([lonA, latA]: Ponto, [lonB, latB]: Ponto) => metrosEntre({ lat: latA, lon: lonA }, { lat: latB, lon: lonB })
  return trilha
    .filter((trecho) => trecho.length > 1)
    .map((trecho) => {
      const saida = [trecho[0]]
      for (const ponto of trecho.slice(1, -1)) if (distancia(saida[saida.length - 1], ponto) >= minimo) saida.push(ponto)
      saida.push(trecho[trecho.length - 1])
      return saida
    })
}

export const TRAJETOS_GUARDADOS = 20

/** Só os trajetos mais novos ficam no aparelho, para o armazenamento não lotar. */
export function soTrajetosRecentes<T extends { trajeto?: Trajeto }>(treinos: T[], limite = TRAJETOS_GUARDADOS): T[] {
  let contados = 0
  const saida = treinos.slice()
  for (let i = saida.length - 1; i >= 0; i--) {
    if (!saida[i].trajeto || ++contados <= limite) continue
    saida[i] = { ...saida[i], trajeto: undefined }
  }
  return saida
}

const dois = (n: number) => String(n).padStart(2, '0')

/** "6:12" por quilômetro; null sem distância suficiente. */
export function ritmo(metros: number, segundos: number) {
  if (metros < 50 || !segundos) return null
  const porKm = Math.round((segundos * 1000) / metros)
  return porKm > 3600 ? null : `${Math.floor(porKm / 60)}:${dois(porKm % 60)}`
}

/** Velocidade média em km/h; null sem distância suficiente. */
export const velocidade = (metros: number, segundos: number) => (metros < 50 || !segundos ? null : (metros / segundos) * 3.6)

export const quilometros = (metros: number) => (metros / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
