import { useState } from 'react'
import { comparar } from '../analise/inclinacao.ts'
import { quilometros, ritmo, velocidade, type Trajeto } from '../analise/percurso.ts'
import type { Rota } from '../App.tsx'
import { Grafico } from '../componentes/Grafico.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { MapaDoPercurso } from '../componentes/MapaDoPercurso.tsx'
import { apagarTudo, useDados, type Dados } from '../lib/armazenamento.ts'
import { lerSessao } from '../lib/cadastro.ts'
import { baixarCsv, dia, gerarCsv, relogio } from '../lib/formato.ts'
import { textoDaSituacao, useSituacao } from '../lib/historico.ts'
import { COR_DIREITA, COR_ESQUERDA } from '../pose/desenho.ts'

const SEMANA = 7 * 24 * 60 * 60 * 1000
const VISOES = [
  { id: 'resumo', nome: 'Resumo' },
  { id: 'graficos', nome: 'Gráficos' },
  { id: 'historico', nome: 'Histórico' },
] as const

type Visao = (typeof VISOES)[number]['id']

type Item = { id: string; data: string; icone: NomeIcone; titulo: string; texto: string; trajeto?: Trajeto }

function historico({ testes, treinos, dores, raiox }: Dados) {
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
  ]
  return itens.toSorted((a, b) => b.data.localeCompare(a.data)).slice(0, 30)
}

type Props = {
  irPara: (rota: Rota) => void
  /** Só existe quando dá para entrar e ninguém entrou. */
  aoEntrarComSenha?: () => void
}

export function Evolucao({ irPara, aoEntrarComSenha }: Props) {
  const dados = useDados()
  const [visao, setVisao] = useState<Visao>('resumo')
  const [confirmar, setConfirmar] = useState(false)
  const [percurso, setPercurso] = useState<(Item & { trajeto: Trajeto }) | null>(null)
  const { testes, treinos } = dados
  const situacao = useSituacao()
  const comConta = lerSessao() !== null

  const ultimo = testes.at(-1)
  const daSemana = treinos.filter((t) => Date.now() - Date.parse(t.data) < SEMANA)
  const minutos = daSemana.reduce((total, t) => total + (t.minutos ?? 0), 0)
  const testesRecentes = testes.slice(-12)
  const itens = historico(dados)
  const entrarComSenha = aoEntrarComSenha ? (
    <button type="button" className="botao" onClick={aoEntrarComSenha}>
      <Icone nome="account_circle" /> Entrar com senha
    </button>
  ) : null

  return (
    <div className="tela-evolucao">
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
          <p className="nota">{comConta ? textoDaSituacao(situacao) : 'Salvo só neste aparelho'}</p>
          {entrarComSenha}
        </div>
      ) : null}

      {visao === 'graficos' ? (
        testes.length ? (
          <div className="graficos">
            <section className="cartao">
              <Grafico
                titulo="Inclinação"
                unidade="°"
                rotulos={testesRecentes.map((t) => dia(t.data))}
                series={[
                  { nome: 'Esquerda', cor: COR_ESQUERDA, valores: testesRecentes.map((t) => t.esquerda) },
                  { nome: 'Direita', cor: COR_DIREITA, valores: testesRecentes.map((t) => t.direita) },
                ]}
              />
            </section>
          </div>
        ) : (
          <p className="cartao">Sem testes de simetria ainda</p>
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
                <p>{comConta ? 'Nada na sua conta ainda' : 'Nada registrado neste aparelho'}</p>
                {comConta ? <p className="nota">Treinos em outro aparelho? Entre nele com senha</p> : entrarComSenha}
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
                  if (confirmar) apagarTudo(comConta)
                  setConfirmar(!confirmar)
                }}
                onBlur={() => setConfirmar(false)}
              >
                <Icone nome="delete" /> {confirmar ? (comConta ? 'Apagar da conta?' : 'Apagar mesmo?') : 'Apagar registros'}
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
