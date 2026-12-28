import { achar, ajustes } from '../analise/postura.ts'
import type { Dados } from './armazenamento.ts'

const DIA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })
const DIA_HORA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export const dia = (iso: string) => DIA.format(new Date(iso))
export const diaHora = (iso: string) => DIA_HORA.format(new Date(iso))

const celula = (valor: string | number) => {
  const texto = String(valor)
  return /[;"\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

/** CSV com ponto e vírgula, que o Excel em português abre direto. */
export function gerarCsv(d: Dados) {
  const linhas: (string | number)[][] = [
    ['tipo', 'data', 'inclinação esquerda (graus)', 'inclinação direita (graus)', 'dor (0-10)', 'exercício', 'detalhe', 'lado mais difícil'],
    ...d.testes.map((t) => ['teste', diaHora(t.data), t.esquerda, t.direita, '', '', '', '']),
    ...d.dores.map((r) => ['dor', diaHora(r.data), '', '', r.nota, '', '', '']),
    ...d.treinos.map((t) => ['treino', diaHora(t.data), '', '', '', t.exercicio, t.detalhe, t.ladoDificil ?? '']),
    ...d.raiox.map((r) => {
      const detalhe = ajustes(achar(r.medidas)).map((a) => `${a.nome} ${a.valor}`)
      return ['raio-x', diaHora(r.data), '', '', '', `Postura: nota ${r.nota}`, detalhe.join(', ') || 'alinhada', '']
    }),
    ...d.sensores.map((s) => {
      if (s.tipo === 'caminhada') return ['app Saúde', diaHora(s.data), '', '', '', 'Assimetria ao caminhar', `${decimal(s.assimetria)}%`, '']
      if (s.tipo === 'inclinacao') return ['sensor do iPhone', diaHora(s.data), s.esquerda, s.direita, '', 'Inclinação lateral', '', '']
      const balanco = `balanço: direita ${decimal(s.direita)}°, esquerda ${decimal(s.esquerda)}°`
      return ['sensor do iPhone', diaHora(s.data), '', '', '', 'Equilíbrio', balanco, '']
    }),
  ]
  return linhas.map((l) => l.map(celula).join(';')).join('\r\n')
}

export function baixarCsv(conteudo: string) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + conteudo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `sismobilidade-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export const decimal = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

/** O peso digitado, com vírgula ou ponto; 0 quando não há. */
export const lerPeso = (texto: string) => Math.max(0, Number(texto.replace(',', '.')) || 0)

/** Segundos como "m:ss". */
export const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
