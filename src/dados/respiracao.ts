// Respiração guiada: cada técnica é um ciclo de fases cronometradas, com voz e um círculo.
// Base: suspiro cíclico e respiração quadrada foram testados em adultos saudáveis, 5 min por dia
// (Balban, Cell Reports Medicine, 2023: melhoraram o humor, o suspiro mais que a meditação);
// respiração lenta aumenta a variabilidade da frequência cardíaca (Laborde, 2022).
// Nada disso foi testado aqui como tratamento para a lombar.
// Textos de tela precisam caber em uma linha.

export type Fase = {
  segundos: number
  /** O que a voz diz no começo da fase. */
  voz: string
  tela: string
  /** Tamanho do círculo ao fim da fase, de 0 a 1. */
  folego: number
}

export type IdTecnica = 'suspiro' | 'lenta' | 'quadrada' | 'barriga'

export type Tecnica = { id: IdTecnica; nome: string; resumo: string; preparo: string; fases: Fase[] }

const VAZIO = 0.45
const CHEIO = 1

export const TECNICAS: Tecnica[] = [
  {
    id: 'suspiro',
    nome: 'Suspiro cíclico',
    resumo: 'Para acalmar e soltar',
    preparo: 'Sente ou deite, ombros soltos. Puxe o ar pelo nariz em duas vezes e solte devagar pela boca.',
    fases: [
      { segundos: 3, voz: 'Puxe o ar', tela: 'Puxe pelo nariz', folego: 0.85 },
      { segundos: 1.5, voz: 'Mais um pouco', tela: 'Mais um pouco', folego: CHEIO },
      { segundos: 6.5, voz: 'Solte devagar', tela: 'Solte pela boca', folego: VAZIO },
    ],
  },
  {
    id: 'lenta',
    nome: 'Respiração lenta',
    resumo: '6 respirações por minuto',
    preparo: 'Sente ou deite, ombros soltos. Puxe o ar contando até quatro e solte contando até seis.',
    fases: [
      { segundos: 4, voz: 'Puxe o ar', tela: 'Puxe o ar', folego: CHEIO },
      { segundos: 6, voz: 'Solte', tela: 'Solte devagar', folego: VAZIO },
    ],
  },
  {
    id: 'quadrada',
    nome: 'Respiração quadrada',
    resumo: 'Foco: quatro tempos iguais',
    preparo: 'Sente com a coluna confortável. Quatro tempos para puxar, segurar, soltar e esperar. Sem forçar.',
    fases: [
      { segundos: 4, voz: 'Puxe o ar', tela: 'Puxe o ar', folego: CHEIO },
      { segundos: 4, voz: 'Segure', tela: 'Segure', folego: CHEIO },
      { segundos: 4, voz: 'Solte', tela: 'Solte o ar', folego: VAZIO },
      { segundos: 4, voz: 'Espere', tela: 'Espere', folego: VAZIO },
    ],
  },
  {
    id: 'barriga',
    nome: 'Respiração na barriga',
    resumo: 'Boa para começar',
    preparo: 'Deite com os joelhos dobrados e as mãos na barriga. Deixe a barriga subir quando o ar entrar.',
    fases: [
      { segundos: 4, voz: 'A barriga sobe', tela: 'Barriga sobe', folego: CHEIO },
      { segundos: 1, voz: '', tela: 'Pausa curta', folego: CHEIO },
      { segundos: 5, voz: 'A barriga desce', tela: 'Barriga desce', folego: VAZIO },
    ],
  },
]

export const cicloDe = (t: Tecnica) => t.fases.reduce((total, f) => total + f.segundos, 0)

/** Quantos ciclos inteiros cabem na duração pedida. */
export const ciclosEm = (t: Tecnica, minutos: number) => Math.max(1, Math.round((minutos * 60) / cicloDe(t)))

/** Fase em andamento depois de `ms` de prática, com os segundos que faltam nela. */
export function faseEm(t: Tecnica, ms: number) {
  const ciclo = cicloDe(t) * 1000
  let resto = ms % ciclo
  let indice = 0
  while (indice < t.fases.length - 1 && resto >= t.fases[indice].segundos * 1000) {
    resto -= t.fases[indice].segundos * 1000
    indice++
  }
  return { indice, ciclo: Math.floor(ms / ciclo), restante: Math.max(1, Math.ceil(t.fases[indice].segundos - resto / 1000)) }
}
