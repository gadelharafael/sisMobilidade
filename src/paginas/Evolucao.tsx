import { useState } from 'react'
import { comparar } from '../analise/inclinacao.ts'
import type { Aba } from '../App.tsx'
import { EscalaDor } from '../componentes/EscalaDor.tsx'
import { Grafico } from '../componentes/Grafico.tsx'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { apagarTudo, atualizar, carimbo, useDados, type Dados } from '../lib/armazenamento.ts'
import { baixarCsv, dia, diaHora, gerarCsv } from '../lib/formato.ts'
import { COR_DIREITA, COR_ESQUERDA } from '../pose/desenho.ts'

const SEMANA = 7 * 24 * 60 * 60 * 1000
const COR_DOR = '#8b5cf6'

function historico({ testes, treinos, dores }: Dados) {
  type Item = { id: string; data: string; icone: NomeIcone; titulo: string; texto: string }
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
      icone: 'fitness_center' as const,
      titulo: t.exercicio,
      texto: t.ladoDificil && t.ladoDificil !== 'iguais' ? `${t.detalhe} · mais difícil: lado ${t.ladoDificil}` : t.detalhe,
    })),
    ...dores.map((r) => ({ id: r.id, data: r.data, icone: 'health_and_safety' as const, titulo: 'Dor', texto: `${r.nota} de 10` })),
  ]
  return itens.toSorted((a, b) => b.data.localeCompare(a.data)).slice(0, 12)
}

export function Evolucao({ irPara }: { irPara: (aba: Aba) => void }) {
  const dados = useDados()
  const [dorAgora, setDorAgora] = useState<number | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const { testes, treinos, dores } = dados

  const ultimo = testes.at(-1)
  const semana = treinos.filter((t) => Date.now() - Date.parse(t.data) < SEMANA).length
  const testesRecentes = testes.slice(-12)
  const doresRecentes = dores.slice(-12)
  const itens = historico(dados)

  const registrarDor = (nota: number) => {
    setDorAgora(nota)
    atualizar((d) => {
      // Um segundo toque logo em seguida corrige o número, em vez de criar outro registro.
      const anterior = d.dores.at(-1)
      const corrigir = anterior && Date.now() - Date.parse(anterior.data) < 2 * 60 * 1000
      return { ...d, dores: [...(corrigir ? d.dores.slice(0, -1) : d.dores), { ...carimbo(), nota }] }
    })
  }

  return (
    <>
      <header className="titulo-pagina">
        <h2>Evolução</h2>
        <p>Fica salvo só neste aparelho.</p>
      </header>

      <div className="kpis">
        <div className="cartao kpi">
          <b>{ultimo ? `${ultimo.esquerda}° · ${ultimo.direita}°` : '–'}</b>
          <span>Esquerda · direita no último teste</span>
        </div>
        <div className="cartao kpi">
          <b>{ultimo ? `${Math.round(comparar(ultimo.esquerda, ultimo.direita).percentual)}%` : '–'}</b>
          <span>Diferença entre os lados</span>
        </div>
        <div className="cartao kpi">
          <b>{semana}</b>
          <span>Treinos nos últimos 7 dias</span>
        </div>
        <div className="cartao kpi">
          <b>{dores.at(-1)?.nota ?? '–'}</b>
          <span>Última dor registrada</span>
        </div>
      </div>

      <section className="cartao bloco">
        <h3>Como está sua dor agora?</h3>
        <EscalaDor valor={dorAgora} aoEscolher={registrarDor} />
        <p className="nota" role="status">
          {dorAgora === null ? 'Toque num número para registrar.' : `Dor ${dorAgora} registrada.`}
        </p>
      </section>

      {testes.length || dores.length ? (
        <div className="graficos">
          {testes.length ? (
            <section className="cartao">
              <Grafico
                titulo="Quanto cada lado inclina"
                unidade="°"
                rotulos={testesRecentes.map((t) => dia(t.data))}
                series={[
                  { nome: 'Esquerda', cor: COR_ESQUERDA, valores: testesRecentes.map((t) => t.esquerda) },
                  { nome: 'Direita', cor: COR_DIREITA, valores: testesRecentes.map((t) => t.direita) },
                ]}
              />
            </section>
          ) : null}
          {dores.length ? (
            <section className="cartao">
              <Grafico
                titulo="Dor, de 0 a 10"
                unidade=""
                rotulos={doresRecentes.map((r) => dia(r.data))}
                series={[{ nome: 'Dor', cor: COR_DOR, valores: doresRecentes.map((r) => r.nota) }]}
              />
            </section>
          ) : null}
        </div>
      ) : null}

      <section className="cartao bloco">
        <h3>Histórico</h3>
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
                <time dateTime={i.data}>{diaHora(i.data)}</time>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p>Nada registrado ainda. O primeiro teste vira o seu ponto de partida.</p>
            <button className="botao botao--principal" onClick={() => irPara('simetria')}>
              <Icone nome="balance" /> Fazer o primeiro teste
            </button>
          </>
        )}
      </section>

      {itens.length ? (
        <div className="acoes">
          <button className="botao" onClick={() => baixarCsv(gerarCsv(dados))}>
            <Icone nome="download" /> Baixar planilha para o fisioterapeuta
          </button>
          <button
            className="botao botao--perigo"
            onClick={() => {
              if (confirmar) apagarTudo()
              setConfirmar(!confirmar)
            }}
            onBlur={() => setConfirmar(false)}
          >
            <Icone nome="delete" /> {confirmar ? 'Toque de novo para apagar tudo' : 'Apagar meus registros'}
          </button>
        </div>
      ) : null}
    </>
  )
}
