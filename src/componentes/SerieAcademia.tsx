// Uma série do Personal online: carga e posição do celular, câmera contando e o resultado.
import { useEffect, useRef, useState } from 'react'
import { PADROES, type Padrao } from '../analise/academia.ts'
import { avaliarCarga, estimarReserva, PASSO, type Reserva } from '../analise/carga.ts'
import type { Fala, Situacao } from '../analise/personal.ts'
import { avancarSerie, novaSerie, resumir, type Resumo } from '../analise/serie.ts'
import type { Equipamento, ExercicioAcademia } from '../dados/academia.ts'
import { atualizar, carimbo, lerDados } from '../lib/armazenamento.ts'
import { calar, falar, falarSeLivre } from '../lib/voz.ts'
import { desenhar } from '../pose/desenho.ts'
import { lerCorpo } from '../pose/geometria.ts'
import { usePoseCamera, type Quadro } from '../pose/usePoseCamera.ts'
import { Icone } from './Icone.tsx'
import { Palco, type Faixa } from './Palco.tsx'

type Visao = { comecou: boolean; situacao: Situacao; aviso: string; reps: number; certas: number; segundos: number; tempo: number }

const VISAO_INICIAL: Visao = { comecou: false, situacao: 'posicao', aviso: '', reps: 0, certas: 0, segundos: 0, tempo: 0 }

const NOME_DA_CARGA: Record<Equipamento, string> = {
  barra: 'Carga na barra',
  halteres: 'Carga por halter',
  maquina: 'Carga na máquina',
  corpo: '',
}

const RESERVAS: { valor: Reserva; nome: string }[] = [
  { valor: 0, nome: 'Nenhuma' },
  { valor: 1.5, nome: '1 ou 2' },
  { valor: 3, nome: '3 ou mais' },
]

const decimal = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const veredito = (nota: number) =>
  nota >= 9 ? 'Execução excelente' : nota >= 8 ? 'Série muito boa' : nota >= 6 ? 'Dá para melhorar' : 'Reveja a técnica'

/** A carga da última série salva deste exercício. */
const ultimaCarga = (nome: string) => lerDados().treinos.findLast((t) => t.exercicio === nome && t.peso)?.peso ?? 0

export function SerieAcademia({ exercicio, aoVoltar }: { exercicio: ExercicioAcademia; aoVoltar: () => void }) {
  const padrao: Padrao = PADROES[exercicio.padrao]
  const sustentar = padrao.tipo === 'sustentar'
  const passo = PASSO[exercicio.equipamento]

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const serieRef = useRef(novaSerie())
  const pintadoRef = useRef(0)
  const correcaoRef = useRef(-Infinity)

  const [visao, setVisao] = useState(VISAO_INICIAL)
  const [vazia, setVazia] = useState(false)
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [reserva, setReserva] = useState<Reserva | null>(null)
  const [estimada, setEstimada] = useState(false)
  const [salva, setSalva] = useState(false)
  const [carga, setCarga] = useState(() => {
    const ultima = ultimaCarga(exercicio.nome)
    return ultima ? decimal(ultima) : ''
  })
  const peso = passo ? Math.max(0, Number(carga.replace(',', '.')) || 0) : 0

  useEffect(() => calar, [])

  const dizer = (fala: Fala, agora: number) => {
    if (fala.tipo === 'correcao') {
      correcaoRef.current = agora
      falar(fala.texto)
    } else if (fala.texto === 'Pode começar' || (fala.tipo === 'contagem' && agora - correcaoRef.current > 2000)) {
      falar(fala.texto)
    } else {
      falarSeLivre(fala.texto)
    }
  }

  const aoReceber = (q: Quadro) => {
    const corpo = q.marcos ? lerCorpo(q.marcos, q.largura, q.altura) : null
    if (canvasRef.current) desenhar(canvasRef.current, q.largura, q.altura, corpo)
    const s = serieRef.current
    if (s.fim) return
    const tinhaComecado = s.comecou
    const fala = avancarSerie(s, corpo, q.agora, padrao)
    if (s.fim) {
      encerrar()
      return
    }
    if (fala) dizer(fala, q.agora)
    if (s.comecou !== tinhaComecado || q.agora - pintadoRef.current > 150) {
      pintadoRef.current = q.agora
      const t = s.treinador
      setVisao({
        comecou: s.comecou,
        situacao: t.situacao,
        aviso: t.aviso,
        reps: t.reps,
        certas: t.certas,
        segundos: Math.floor(t.metades[0].certo / 1000),
        tempo: s.comecou ? (q.agora - s.inicio) / 1000 : 0,
      })
    }
  }

  const { videoRef, status, erro, ligar, parar } = usePoseCamera(aoReceber)
  const ligada = status === 'ligada'

  const zerar = () => {
    serieRef.current = novaSerie()
    setVisao(VISAO_INICIAL)
    setVazia(false)
    setResumo(null)
    setSalva(false)
  }

  const encerrar = () => {
    const r = resumir(serieRef.current, padrao)
    parar()
    setVisao(VISAO_INICIAL)
    if (sustentar ? !r.segundos : !r.reps) {
      calar()
      setVazia(true)
      return
    }
    const sugerida = estimarReserva(r.perda)
    setReserva(sugerida)
    setEstimada(sugerida !== null)
    setResumo(r)
    const quanto = sustentar ? `${r.segundos} segundos` : `${r.reps} ${r.reps === 1 ? 'repetição' : 'repetições'}`
    falar(`Série encerrada. ${quanto}. Nota ${r.nota}.`)
  }

  const comecar = () => {
    zerar()
    // A primeira fala precisa sair de um toque (iPhone).
    falar(`${padrao.camera}. Pare na posição inicial para começar.`)
    void ligar()
  }

  const cancelar = () => {
    parar()
    calar()
    zerar()
  }

  const mudarCarga = (delta: number) => {
    const nova = Math.max(0, Math.round((peso + delta) * 10) / 10)
    setCarga(nova ? decimal(nova) : '')
  }

  const topo = (
    <header className="topo-serie">
      <button
        className="botao-icone"
        onClick={() => {
          calar()
          aoVoltar()
        }}
        aria-label="Voltar à lista de exercícios"
      >
        <Icone nome="arrow_back" />
      </button>
      <h2>{exercicio.nome}</h2>
    </header>
  )

  if (resumo) {
    const avaliacao = sustentar
      ? null
      : avaliarCarga({ peso, reps: resumo.reps, reserva, nota: resumo.nota, equipamento: exercicio.equipamento })
    const indicadores = sustentar
      ? [{ valor: `${resumo.segundos} s`, nome: 'no alinhamento' }]
      : [
          { valor: resumo.reps, nome: 'reps' },
          { valor: resumo.certas, nome: 'certas' },
          { valor: resumo.amplitude === null ? '–' : `${resumo.amplitude}%`, nome: 'amplitude' },
          { valor: resumo.simetria === null ? '–' : `${resumo.simetria}%`, nome: 'simetria' },
        ]
    const salvar = () => {
      const detalhe = [sustentar ? `${resumo.segundos} s` : `${resumo.reps} reps`, peso ? `${decimal(peso)} kg` : '', `nota ${resumo.nota}`]
      atualizar((d) => ({
        ...d,
        treinos: [
          ...d.treinos,
          {
            ...carimbo(),
            exercicio: exercicio.nome,
            detalhe: detalhe.filter(Boolean).join(' · '),
            simetria: resumo.simetria ?? undefined,
            peso: peso || undefined,
          },
        ],
      }))
      setSalva(true)
    }

    return (
      <div className="tela-fim">
        {topo}
        <section className="cartao resultado-serie" aria-label="Resultado da série">
          <div className="placar-serie">
            <p className="nota-serie">
              <b>{resumo.nota}</b> de 10
            </p>
            <h3>{veredito(resumo.nota)}</h3>
            <ul className="kpis-serie" style={{ gridTemplateColumns: `repeat(${indicadores.length}, minmax(0, 1fr))` }}>
              {indicadores.map((i) => (
                <li key={i.nome}>
                  <b>{i.valor}</b>
                  <span>{i.nome}</span>
                </li>
              ))}
            </ul>
            {resumo.forca !== null && resumo.retorno !== null ? (
              <p className="nota">
                Força {decimal(resumo.forca)} s · volta {decimal(resumo.retorno)} s
              </p>
            ) : null}
            {resumo.correcoes.length ? (
              resumo.correcoes.slice(0, 2).map(([texto, vezes]) => (
                <p key={texto} className="ajuste">
                  <Icone nome="warning" tamanho={16} />
                  <span>
                    {texto} ({vezes}×)
                  </span>
                </p>
              ))
            ) : (
              <p className="ajuste">
                <Icone nome="check_circle" tamanho={16} />
                <span>Nenhuma correção</span>
              </p>
            )}
          </div>

          {avaliacao ? (
            <div className="carga-serie">
              <fieldset>
                <legend>Quantas ainda faria?</legend>
                <div className="reserva">
                  {RESERVAS.map((o) => (
                    <button
                      key={o.valor}
                      className="chip"
                      aria-pressed={reserva === o.valor}
                      onClick={() => {
                        setReserva(o.valor)
                        setEstimada(false)
                      }}
                    >
                      {o.nome}
                    </button>
                  ))}
                </div>
              </fieldset>
              {estimada ? <p className="nota">Marcado pelo seu ritmo: confira</p> : null}
              <p className="carga-frase">{avaliacao.frase}</p>
              <p className="nota">
                {avaliacao.maximo ? `Máximo estimado: ${decimal(avaliacao.maximo)} kg` : `Série para ${avaliacao.zona}`}
              </p>
            </div>
          ) : null}
        </section>

        <div className="controles">
          <button className="botao botao--principal" onClick={salvar} disabled={salva}>
            <Icone nome={salva ? 'check_circle' : 'save'} tamanho={18} /> {salva ? 'Salva' : 'Salvar'}
          </button>
          <button className="botao" onClick={comecar}>
            <Icone nome="restart_alt" tamanho={18} /> Outra série
          </button>
          <button className="botao" onClick={aoVoltar}>
            <Icone nome="fitness_center" tamanho={18} /> Exercícios
          </button>
        </div>
      </div>
    )
  }

  const faixa: Faixa = !ligada
    ? vazia
      ? { tom: 'alerta', icone: 'warning', texto: 'Nenhuma repetição contada' }
      : { tom: 'guia', icone: 'videocam', texto: padrao.camera }
    : visao.situacao === 'corrigir'
      ? { tom: 'alerta', icone: 'warning', texto: visao.aviso }
      : visao.situacao === 'certo'
        ? { tom: 'ok', icone: 'check_circle', texto: visao.aviso }
        : { tom: 'guia', icone: 'accessibility_new', texto: visao.aviso || 'Apareça na imagem' }

  const cuidados = (
    <>
      {exercicio.apoio ? <p className="cuidado">Use travas ou peça apoio</p> : null}
      {exercicio.lombar ? <p className="cuidado">Com dor lombar, vá leve</p> : null}
    </>
  )

  return (
    <div className="tela-camera tela-serie" data-camera={ligada ? 'ligada' : 'desligada'}>
      {topo}
      <Palco
        videoRef={videoRef}
        canvasRef={canvasRef}
        status={status}
        erro={erro}
        convite={padrao.confere}
        demo={
          <div className="preparo">
            <span className="selo selo--grande">
              <Icone nome="exercise" tamanho={28} />
            </span>
            {cuidados}
          </div>
        }
        faixa={faixa}
        aoLigar={comecar}
      >
        {ligada && visao.comecou ? (
          <div className="marcadores">
            <div className="marcador">
              <span>{sustentar ? 'No alinhamento' : 'Repetições'}</span>
              <b>{sustentar ? visao.segundos : visao.reps}</b>
              <small>{sustentar ? 'segundos' : `${visao.certas} ${visao.certas === 1 ? 'certa' : 'certas'}`}</small>
            </div>
            <div className="marcador">
              <span>Tempo</span>
              <b>{relogio(visao.tempo)}</b>
              <small>{peso ? `${decimal(peso)} kg` : 'da série'}</small>
            </div>
          </div>
        ) : null}
      </Palco>

      <div className="controles">
        {status === 'desligada' || status === 'erro' ? (
          passo ? (
            <div className="campo-carga">
              <label htmlFor="carga">{NOME_DA_CARGA[exercicio.equipamento]}</label>
              <button className="botao-icone" onClick={() => mudarCarga(-passo)} aria-label="Menos carga">
                <Icone nome="remove" />
              </button>
              <input id="carga" inputMode="decimal" placeholder="0" value={carga} onChange={(e) => setCarga(e.target.value)} />
              <span>kg</span>
              <button className="botao-icone" onClick={() => mudarCarga(passo)} aria-label="Mais carga">
                <Icone nome="add" />
              </button>
            </div>
          ) : null
        ) : (
          <>
            <button className="botao botao--principal" onClick={encerrar} disabled={!ligada}>
              <Icone nome="stop_circle" tamanho={18} /> Encerrar série
            </button>
            <button className="botao" onClick={cancelar}>
              <Icone nome="close" tamanho={18} /> Cancelar
            </button>
          </>
        )}
      </div>

      <aside className="lateral lateral--serie">
        <div className="cartao">
          <p className="contador">
            <b>{sustentar ? visao.segundos : visao.reps}</b>
            <span>{sustentar ? 'segundos no alinhamento' : `repetições · ${visao.certas} certas`}</span>
          </p>
        </div>
        <div className="cartao">
          <h3>A câmera confere</h3>
          <p className="nota">{padrao.confere}</p>
          {/* Com a câmera desligada os cuidados já estão sobre a imagem. */}
          {ligada ? cuidados : null}
        </div>
      </aside>
    </div>
  )
}
