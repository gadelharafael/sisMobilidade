import { useState } from 'react'
import { comparar } from '../analise/inclinacao.ts'
import { NOMES } from '../analise/sensor.ts'
import { quilometros, ritmo, velocidade, type Trajeto } from '../analise/percurso.ts'
import type { Rota } from '../App.tsx'
import { Grafico, type Serie } from '../componentes/Grafico.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { MapaDoPercurso } from '../componentes/MapaDoPercurso.tsx'
import { Professor } from '../componentes/Professor.tsx'
import { apagarTudo, useDados, type Dados, type SensorSalvo } from '../lib/armazenamento.ts'
import { baixarCsv, decimal, dia, gerarCsv, relogio } from '../lib/formato.ts'
import { noEmail, textoDaSituacao, useSituacao } from '../lib/historico.ts'
import { COR_DIREITA, COR_ESQUERDA } from '../pose/desenho.ts'

const SEMANA = 7 * 24 * 60 * 60 * 1000
const VISOES = [
  { id: 'resumo', nome: 'Resumo' },
  { id: 'graficos', nome: 'Gráficos' },
  { id: 'historico', nome: 'Histórico' },
] as const

type Visao = (typeof VISOES)[number]['id']

type Item = { id: string; data: string; icone: NomeIcone; titulo: string; texto: string; trajeto?: Trajeto }

type DosLados = Extract<SensorSalvo, { direita: number }>
type DaCaminhada = Extract<SensorSalvo, { tipo: 'caminhada' }>

function itemDoSensor(s: SensorSalvo): Item {
  const base = { id: s.id, data: s.data }
  if (s.tipo === 'caminhada') return { ...base, icone: 'directions_walk', titulo: 'Assimetria ao caminhar', texto: `${decimal(s.assimetria)}% no app Saúde` }
  return { ...base, icone: 'mobile', titulo: NOMES[s.tipo], texto: `Esquerda ${decimal(s.esquerda)}° · Direita ${decimal(s.direita)}°` }
}

/** Um gráfico para cada medida que já tem registro. */
function graficosDe({ testes, sensores }: Dados) {
  const lados = (itens: { data: string; esquerda: number; direita: number }[]): { rotulos: string[]; series: Serie[] } => {
    const recentes = itens.slice(-12)
    return {
      rotulos: recentes.map((t) => dia(t.data)),
      series: [
        { nome: 'Esquerda', cor: COR_ESQUERDA, valores: recentes.map((t) => t.esquerda) },
        { nome: 'Direita', cor: COR_DIREITA, valores: recentes.map((t) => t.direita) },
      ],
    }
  }
  const doSensor = (tipo: DosLados['tipo']) => sensores.filter((s): s is DosLados => s.tipo === tipo)
  const caminhadas = sensores.filter((s): s is DaCaminhada => s.tipo === 'caminhada').slice(-12)
  return [
    { id: 'camera', nome: 'Câmera', titulo: 'Inclinação', unidade: '°', ...lados(testes) },
    { id: 'inclinacao', nome: 'Sensor', titulo: 'Inclinação no sensor', unidade: '°', ...lados(doSensor('inclinacao')) },
    { id: 'equilibrio', nome: 'Equilíbrio', titulo: 'Balanço num pé só', unidade: '°', ...lados(doSensor('equilibrio')) },
    {
      id: 'caminhada',
      nome: 'Caminhada',
      titulo: 'Assimetria ao caminhar',
      unidade: '%',
      rotulos: caminhadas.map((c) => dia(c.data)),
      series: [{ nome: 'Assimetria', cor: COR_ESQUERDA, valores: caminhadas.map((c) => c.assimetria) }],
    },
  ].filter((g) => g.rotulos.length)
}

function historico({ testes, treinos, dores, raiox, sensores }: Dados) {
  const itens: Item[] = [
    ...testes.map((t) => ({
      id: t.id,
      data: t.data,
      icone: 'balance' as const,
      titulo: 'Teste de simetria',
      texto: `Esquerda ${t.esquerda}° · Direita ${t.direita}°`,
    })),
    ...treinos.map((t) => ({
      id: t.id,
      data: t.data,
      icone: t.trajeto ? ('route' as const) : ('fitness_center' as const),
      titulo: t.exercicio,
      texto: t.ladoDificil && t.ladoDificil !== 'iguais' ? `${t.detalhe} · pior ${t.ladoDificil}` : t.detalhe,
      trajeto: t.trajeto,
    })),
    // Registros antigos: o app já não pergunta, mas não apaga o que foi anotado.
    ...dores.map((r) => ({ id: r.id, data: r.data, icone: 'health_and_safety' as const, titulo: 'Dor', texto: `${r.nota} de 10` })),
    ...raiox.map((r) => ({ id: r.id, data: r.data, icone: 'accessibility_new' as const, titulo: 'Raio-X da postura', texto: `Nota ${r.nota} de 10` })),
    ...sensores.map(itemDoSensor),
  ]
  return itens.toSorted((a, b) => b.data.localeCompare(a.data)).slice(0, 30)
}

type Props = {
  irPara: (rota: Rota) => void
  /** Só existe enquanto o histórico está só neste aparelho. */
  aoGuardarNoEmail?: () => void
}

export function Evolucao({ irPara, aoGuardarNoEmail }: Props) {
  const dados = useDados()
  const [visao, setVisao] = useState<Visao>('resumo')
  const [confirmar, setConfirmar] = useState(false)
  const [percurso, setPercurso] = useState<(Item & { trajeto: Trajeto }) | null>(null)
  const { testes, treinos } = dados
  const situacao = useSituacao()
  const guardado = noEmail(situacao)

  const ultimo = testes.at(-1)
  const daSemana = treinos.filter((t) => Date.now() - Date.parse(t.data) < SEMANA)
  const minutos = daSemana.reduce((total, t) => total + (t.minutos ?? 0), 0)
  const itens = historico(dados)
  const graficos = graficosDe(dados)
  const [medida, setMedida] = useState('')
  const grafico = graficos.find((g) => g.id === medida) ?? graficos[0]
  const guardar = aoGuardarNoEmail ? (
    <button type="button" className="botao" onClick={aoGuardarNoEmail}>
      <Icone nome="check_circle" /> Guardar no e-mail
    </button>
  ) : null

  return (
    <div className="tela-evolucao">
      <Professor />
      <header className="titulo-pagina titulo-com-abas">
        <h2>Evolução</h2>
        <div className="sub-abas" role="group" aria-label="O que mostrar">
          {VISOES.map((v) => (
            <button key={v.id} className="chip" aria-pressed={visao === v.id} onClick={() => setVisao(v.id)}>
              {v.nome}
            </button>
          ))}
        </div>
      </header>

      {visao === 'resumo' ? (
        <div className="resumo">
          <div className="kpis">
            <div className="cartao kpi">
              <b>{ultimo ? `${ultimo.esquerda}° · ${ultimo.direita}°` : '–'}</b>
              <span>Esquerda · direita</span>
            </div>
            <div className="cartao kpi">
              <b>{ultimo ? `${Math.round(comparar(ultimo.esquerda, ultimo.direita).percentual)}%` : '–'}</b>
              <span>Diferença entre os lados</span>
            </div>
            <div className="cartao kpi">
              <b>{daSemana.length}</b>
              <span>Sessões em 7 dias</span>
            </div>
            <div className="cartao kpi">
              <b>{minutos}</b>
              <span>Minutos em 7 dias</span>
            </div>
          </div>

          {itens.length ? null : (
            <button className="botao botao--principal" onClick={() => irPara('simetria')}>
              <Icone nome="balance" /> Fazer o primeiro teste
            </button>
          )}
          <p className="nota">{situacao.estado === 'parado' ? 'Salvo só neste aparelho' : textoDaSituacao(situacao)}</p>
          {guardar}
        </div>
      ) : null}

      {visao === 'graficos' ? (
        grafico ? (
          <>
            {graficos.length > 1 ? (
              <div className="sub-abas" role="group" aria-label="Que medida">
                {graficos.map((g) => (
                  <button key={g.id} className="chip" aria-pressed={grafico.id === g.id} onClick={() => setMedida(g.id)}>
                    {g.nome}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="graficos">
              <section className="cartao">
                <Grafico key={grafico.id} titulo={grafico.titulo} unidade={grafico.unidade} rotulos={grafico.rotulos} series={grafico.series} />
              </section>
            </div>
          </>
        ) : (
          <p className="cartao">Sem testes ainda</p>
        )
      ) : null}

      {visao === 'historico' ? (
        <>
          <section className="cartao historico-cartao">
            {itens.length ? (
              <ul className="historico">
                {itens.map((i) => (
                  <li key={i.id}>
                    <span className="mini">
                      <Icone nome={i.icone} tamanho={18} />
                    </span>
                    <div>
                      <b>{i.titulo}</b>
                      <small>{i.texto}</small>
                    </div>
                    {i.trajeto ? (
                      <button className="chip chip--mapa" onClick={() => setPercurso({ ...i, trajeto: i.trajeto! })}>
                        <Icone nome="map" tamanho={14} /> Mapa
                      </button>
                    ) : null}
                    <time dateTime={i.data}>{dia(i.data)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="vazio">
                <p>Nada registrado ainda</p>
                {guardado ? <p className="nota">Em outro aparelho, use o mesmo e-mail</p> : guardar}
              </div>
            )}
          </section>
          {itens.length ? (
            <div className="acoes">
              <button className="botao" onClick={() => baixarCsv(gerarCsv(dados))}>
                <Icone nome="download" /> Planilha para o fisio
              </button>
              <button
                className="botao botao--perigo"
                onClick={() => {
                  if (confirmar) apagarTudo(guardado)
                  setConfirmar(!confirmar)
                }}
                onBlur={() => setConfirmar(false)}
              >
                <Icone nome="delete" /> {confirmar ? (guardado ? 'Apagar do e-mail?' : 'Apagar mesmo?') : 'Apagar registros'}
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {percurso ? <JanelaDoPercurso titulo={percurso.titulo} data={percurso.data} trajeto={percurso.trajeto} aoFechar={() => setPercurso(null)} /> : null}
    </div>
  )
}

/** O caminho de um treino na rua, com os números dele. */
function JanelaDoPercurso({ titulo, data, trajeto, aoFechar }: { titulo: string; data: string; trajeto: Trajeto; aoFechar: () => void }) {
  const { modalidade, metros, segundos, trilha, marcos } = trajeto
  const numeros = [
    { nome: 'tempo', valor: relogio(segundos) },
    { nome: 'km', valor: quilometros(metros) },
    modalidade === 'corrida'
      ? { nome: 'por km', valor: ritmo(metros, segundos) ?? '–' }
      : { nome: 'km/h', valor: velocidade(metros, segundos)?.toFixed(1).replace('.', ',') ?? '–' },
  ]
  return (
    <Janela titulo={titulo} subtitulo={dia(data)} className="janela-mapa" aoFechar={aoFechar}>
      <MapaDoPercurso trilha={trilha} marcos={marcos} />
      <ul className="kpis-serie" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {numeros.map((n) => (
          <li key={n.nome}>
            <b>{n.valor}</b>
            <span>{n.nome}</span>
          </li>
        ))}
      </ul>
    </Janela>
  )
}
