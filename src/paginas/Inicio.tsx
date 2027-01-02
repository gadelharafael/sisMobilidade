// Início: os oito temas e a semana. A Análise IA, o diferencial do app, vem primeiro e em destaque.
import { useState } from 'react'
import { DadosDoCorpo } from '../componentes/DadosDoCorpo.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { MarcaDagua } from '../componentes/MarcaDagua.tsx'
import { Professor } from '../componentes/Professor.tsx'
import { resumoDoPerfil } from '../dados/perfil.ts'
import { correcoesDe, diasDaSemana, mesDaSerie, preferenciasPadrao, serieDoMes } from '../dados/plano.ts'
import { META_SEMANAL } from '../dados/treinos.ts'
import { useDados, type TreinoSalvo } from '../lib/armazenamento.ts'

const TEMAS: { rota: string; nome: string; sub: string; icone: NomeIcone }[] = [
  { rota: 'analise', nome: 'Análise IA', sub: 'Técnica pela câmera', icone: 'motion_sensor_active' },
  { rota: 'calistenia', nome: 'Calistenia', sub: 'Força sem aparelho', icone: 'sports_gymnastics' },
  { rota: 'yoga', nome: 'Yoga', sub: 'Posturas suaves', icone: 'self_improvement' },
  { rota: 'academia', nome: 'Academia', sub: 'Fichas e aparelhos', icone: 'fitness_center' },
  { rota: 'respiracao', nome: 'Respiração', sub: 'Acalma e solta', icone: 'pulmonology' },
  { rota: 'corrida', nome: 'Corrida', sub: 'Esteira ou rua', icone: 'directions_run' },
  { rota: 'bike', nome: 'Bike', sub: 'Ergométrica ou rua', icone: 'directions_bike' },
  { rota: 'lombar', nome: 'Lombar', sub: 'Coluna e core', icone: 'orthopedics' },
]

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
/** Posição na semana, de segunda (0) a domingo (6). */
const naSemana = (data: Date) => (data.getDay() + 6) % 7

function resumoDaSemana(treinos: TreinoSalvo[], hoje: Date) {
  const inicio = new Date(hoje)
  inicio.setHours(0, 0, 0, 0)
  inicio.setDate(inicio.getDate() - naSemana(hoje))
  const daSemana = treinos.filter((t) => Date.parse(t.data) >= inicio.getTime())
  return {
    minutos: daSemana.reduce((total, t) => total + (t.minutos ?? 0), 0),
    feitos: new Set(daSemana.map((t) => naSemana(new Date(t.data)))),
  }
}

export function Inicio() {
  const dados = useDados()
  const { treinos, perfil, preferencias } = dados
  const [editando, setEditando] = useState(false)
  const hoje = new Date()
  const semana = resumoDaSemana(treinos, hoje)
  const deHoje = perfil
    ? serieDoMes(mesDaSerie(diasDaSemana(hoje)), perfil, preferencias ?? preferenciasPadrao(perfil), correcoesDe(dados).exercicios)[naSemana(hoje)]
    : null

  return (
    <div className="tela-inicio">
      <MarcaDagua />
      <Professor />
      <header className="titulo-pagina titulo-inicio">
        <h2>Seus treinos</h2>
        <button className="chip chip--perfil" onClick={() => setEditando(true)}>
          <Icone nome="edit" tamanho={14} />
          <span>{perfil ? resumoDoPerfil(perfil) : 'Idade, peso e altura'}</span>
        </button>
      </header>

      <a className="cartao semana" href="#semana" aria-label="Ver os treinos da semana">
        <ul>
          {LETRAS.map((letra, i) => (
            <li key={i} className={[semana.feitos.has(i) ? 'feito' : '', i === naSemana(hoje) ? 'hoje' : ''].join(' ')}>
              {semana.feitos.has(i) ? <Icone nome="check_circle" tamanho={20} /> : letra}
            </li>
          ))}
        </ul>
        <p className="semana-linha">
          <span>
            {semana.minutos} de {META_SEMANAL} min
          </span>
          <span>{deHoje ? `Hoje: ${deHoje.nome} ›` : 'Ver a semana ›'}</span>
        </p>
        <div className="barra">
          <i style={{ width: `${Math.min(100, (semana.minutos / META_SEMANAL) * 100)}%` }} />
        </div>
      </a>

      <ul className="temas">
        {TEMAS.map((t) => (
          <li key={t.rota}>
            <a className={t.rota === 'analise' ? 'cartao tema tema--ia' : 'cartao tema'} href={`#${t.rota}`}>
              <span className="selo">
                <Icone nome={t.icone} tamanho={24} />
              </span>
              <span>
                <b>{t.nome}</b>
                <small>{t.sub}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>

      {editando ? <DadosDoCorpo aoFechar={() => setEditando(false)} /> : null}
    </div>
  )
}
