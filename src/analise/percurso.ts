// Distância e ritmo na rua, pelo GPS do celular. Descarta leituras ruins e o tremido de quem
// está parado. Só funciona com o app aberto e a tela ligada.
export type Posicao = { lat: number; lon: number; precisao: number; t: number }

export type Percurso = {
  metros: number
  ultima: Posicao | null
  /** Tempo de treino (s) ao completar cada quilômetro. */
  quilometros: number[]
}

export const novoPercurso = (): Percurso => ({ metros: 0, ultima: null, quilometros: [] })

/** Distância em metros entre dois pontos (haversine). */
export function metrosEntre(a: Posicao, b: Posicao) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h))
}

/** Junta uma leitura. `segundos` é o tempo de treino; devolve o quilômetro completado, se houve. */
export function andar(p: Percurso, nova: Posicao, segundos: number, maximo = 12): number | null {
  if (nova.precisao > 30) return null
  if (!p.ultima) {
    p.ultima = nova
    return null
  }
  const metros = metrosEntre(p.ultima, nova)
  // Menos que a imprecisão pode ser só o GPS balançando.
  if (metros < Math.max(5, nova.precisao * 0.6)) return null
  const dt = (nova.t - p.ultima.t) / 1000
  p.ultima = nova
  // Salto impossível (perdeu o sinal e voltou longe).
  if (dt <= 0 || metros / dt > maximo) return null
  p.metros += metros
  if (p.metros < (p.quilometros.length + 1) * 1000) return null
  p.quilometros.push(segundos)
  return p.quilometros.length
}

/** Quebra o laço entre pausar e continuar: o trecho parado não conta. */
export const pausarPercurso = (p: Percurso) => {
  p.ultima = null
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
