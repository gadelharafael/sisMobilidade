// Treino de corrida ou de bicicleta: trechos narrados com contagem, GPS na rua e, na esteira ou na
// ergométrica, a câmera avaliando a técnica enquanto o tempo corre.
import { useEffect, useRef, useState } from 'react'
import type { Tecnica } from '../analise/cardio.ts'
import { andar, novoPercurso, pausarPercurso, quilometros, reduzir, ritmo, velocidade, type Ponto, type Trilha } from '../analise/percurso.ts'
import { duracaoDe, duracaoFalada, NIVEIS, roteiroDe, trechoEm, type TreinoCardio } from '../dados/cardio.ts'
import { zonaCardiaca } from '../dados/perfil.ts'
import { registrarTreino, useDados } from '../lib/armazenamento.ts'
import { relogio } from '../lib/formato.ts'
import { prepararMusica, useMusica } from '../lib/musica.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { atrasoDaVoz, calar, falar, falarNaVez, falarSeLivre } from '../lib/voz.ts'
import { Demonstracao } from './Demonstracao.tsx'
import { FontesDaCamera } from './FontesDaCamera.tsx'
import { Icone } from './Icone.tsx'
import { ItensTecnica } from './ItensTecnica.tsx'
import { MapaDoPercurso } from './MapaDoPercurso.tsx'
import { BotaoMusica } from './Musica.tsx'
import { Palco } from './Palco.tsx'
import { useTecnica } from './useTecnica.ts'

type Local = 'dentro' | 'rua'
type Fase = 'preparo' | 'treino' | 'fim'
type Fim = { segundos: number; completo: boolean; metros: number; tecnica: Tecnica | null; salvo: boolean }

/** Tempo que já passou, sem contar as pausas. */
type Cronometro = { acumulado: number; desde: number | null }
const segundosDe = (c: Cronometro) => (c.acumulado + (c.desde === null ? 0 : Date.now() - c.desde)) / 1000

const kmFalado = (km: number) => `${km} ${km === 1 ? 'quilômetro' : 'quilômetros'}`

export function CardioPlayer({ treino, aoVoltar }: { treino: TreinoCardio; aoVoltar: () => void }) {
  const corrida = treino.modalidade === 'corrida'
  const total = duracaoDe(treino)
  const [local, setLocal] = useState<Local>('dentro')
  const [fase, setFase] = useState<Fase>('preparo')
  const [segundos, setSegundos] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [metros, setMetros] = useState(0)
  const [trajeto, setTrajeto] = useState<{ trilha: Trilha; marcos: Ponto[] }>({ trilha: [], marcos: [] })
  const [gps, setGps] = useState('Procurando o GPS…')
  const [comCamera, setComCamera] = useState(false)
  const [fim, setFim] = useState<Fim | null>(null)

  const cronometroRef = useRef<Cronometro>({ acumulado: 0, desde: null })
  // O tempo dos trechos pulados anda no treino, mas não conta como feito.
  const puladoRef = useRef(0)
  const feitos = () => segundosDe(cronometroRef.current) - puladoRef.current
  const percursoRef = useRef(novoPercurso())
  const trechoRef = useRef(0)
  const contagemRef = useRef(0)
  const avisoRef = useRef(0)
  const terminadoRef = useRef(false)
  const tecnica = useTecnica(treino.modalidade)
  const { camera } = tecnica
  const { perfil, personal } = useDados()
  const video = corrida ? 'ac-corrida' : 'ac-bike'
  useTelaLigada()
  useMusica('cardio', fase !== 'preparo')

  useEffect(() => calar, [])

  const posicao = trechoEm(treino, segundos)
  const atual = treino.trechos[posicao?.indice ?? treino.trechos.length - 1]
  const proximo = posicao ? treino.trechos[posicao.indice + 1] : undefined
  // "Corrida contínua 30 min" já diz o que é; os outros ganham a modalidade na frente.
  const esporte = corrida ? 'Corrida' : 'Bike'
  const nome = treino.nome.startsWith(esporte) ? treino.nome : `${esporte} · ${treino.nome}`

  /** O caminho feito, enxugado, para rever no histórico. */
  const trajetoParaGuardar = (metrosFeitos: number, segundosFeitos: number) => {
    const { trilha, marcos, quilometros: tempos } = percursoRef.current
    const enxuta = reduzir(trilha)
    return enxuta.length ? { modalidade: treino.modalidade, trilha: enxuta, marcos, metros: metrosFeitos, segundos: segundosFeitos, quilometros: tempos } : undefined
  }

  const terminar = () => {
    // O relógio pode bater mais uma vez antes de a tela trocar: registra só uma.
    if (terminadoRef.current) return
    terminadoRef.current = true
    const andado = segundosDe(cronometroRef.current)
    const completo = andado >= total - 1
    const feito = feitos()
    cronometroRef.current = { acumulado: andado * 1000, desde: null }
    const avaliada = tecnica.avaliar()
    camera.parar()
    setComCamera(false)
    const distancia = percursoRef.current.metros
    const salvo = feito >= 60
    if (salvo) {
      const media = corrida ? ritmo(distancia, feito) : null
      const vel = corrida ? null : velocidade(distancia, feito)
      registrarTreino({
        exercicio: nome,
        detalhe: [
          `${Math.round(feito / 60)} min`,
          distancia >= 50 ? `${quilometros(distancia)} km` : '',
          media ? `${media}/km` : vel ? `${vel.toFixed(1).replace('.', ',')} km/h` : '',
          avaliada ? `nota ${avaliada.nota}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        minutos: Math.round(feito / 60),
        trajeto: local === 'rua' ? trajetoParaGuardar(distancia, feito) : undefined,
      })
    }
    setFim({ segundos: feito, completo, metros: distancia, tecnica: avaliada, salvo })
    setFase('fim')
    falar(completo ? 'Treino concluído. Muito bem!' : 'Treino encerrado.')
  }

  // O relógio do treino: troca de trecho, contagem final e lembretes.
  const passar = () => {
    const agora = segundosDe(cronometroRef.current)
    setSegundos(agora)
    const p = trechoEm(treino, agora)
    if (!p) {
      terminar()
      return
    }
    const t = treino.trechos[p.indice]
    if (p.indice !== trechoRef.current) {
      trechoRef.current = p.indice
      contagemRef.current = 0
      avisoRef.current = 0
      falarNaVez(`${t.nome}. ${duracaoFalada(t.segundos)}.`, 'urgente')
      return
    }
    // "3, 2, 1" antes de trocar, adiantado pelo atraso da voz.
    const resta = Math.ceil(p.resta - atrasoDaVoz() / 1000)
    if (resta >= 1 && resta <= 3 && resta !== contagemRef.current) {
      contagemRef.current = resta
      falarNaVez(String(resta), 'urgente')
      return
    }
    // Nos trechos longos, um lembrete a cada 5 minutos.
    const blocos = Math.floor((t.segundos - p.resta) / 300)
    if (blocos > avisoRef.current && p.resta > 60) {
      avisoRef.current = blocos
      falarSeLivre(`Muito bem. Faltam ${Math.ceil(p.resta / 60)} minutos.`)
    }
  }

  const passarRef = useRef(passar)
  useEffect(() => {
    passarRef.current = passar
  })
  useEffect(() => {
    if (fase !== 'treino' || pausado) return
    const relogioId = window.setInterval(() => passarRef.current(), 250)
    return () => clearInterval(relogioId)
  }, [fase, pausado])

  // GPS só na rua; as leituras da pausa não contam.
  useEffect(() => {
    if (fase !== 'treino' || local !== 'rua') return
    if (!navigator.geolocation) {
      setGps('Este aparelho não tem GPS')
      return
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setGps('')
        if (cronometroRef.current.desde === null) return
        const km = andar(
          percursoRef.current,
          { lat: p.coords.latitude, lon: p.coords.longitude, precisao: p.coords.accuracy, t: p.timestamp },
          feitos(),
          corrida ? 12 : 25,
        )
        const { metros: total, trilha, marcos } = percursoRef.current
        setMetros(total)
        setTrajeto((t) => (t.trilha === trilha ? t : { trilha, marcos }))
        if (!km) return
        const tempos = percursoRef.current.quilometros
        const doKm = tempos[km - 1] - (tempos[km - 2] ?? 0)
        const min = Math.floor(doKm / 60)
        falarNaVez(
          corrida
            ? `${kmFalado(km)}. Ritmo ${min} e ${Math.round(doKm % 60)}.`
            : `${kmFalado(km)}. ${Math.round(3600 / doKm)} quilômetros por hora.`,
          'aviso',
        )
      },
      (erro) => setGps(erro.code === erro.PERMISSION_DENIED ? 'GPS bloqueado: libere-o' : 'Sem sinal de GPS'),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [fase, local, corrida])

  const comecar = () => {
    cronometroRef.current = { acumulado: 0, desde: Date.now() }
    percursoRef.current = novoPercurso()
    setMetros(0)
    setTrajeto({ trilha: [], marcos: [] })
    trechoRef.current = 0
    setFase('treino')
    const primeiro = treino.trechos[0]
    const olhando = personal && local === 'dentro'
    prepararMusica('cardio')
    falar(`${primeiro.nome}. ${duracaoFalada(primeiro.segundos)}.${olhando ? ' Filme de lado para eu corrigir.' : ''}`)
    // Dentro de casa, a câmera já acompanha a técnica.
    if (olhando) {
      tecnica.reiniciar()
      setComCamera(true)
      void camera.ligar()
    }
  }

  const pausar = () => {
    const c = cronometroRef.current
    if (c.desde === null) {
      c.desde = Date.now()
      setPausado(false)
      falar('Continuando.')
    } else {
      cronometroRef.current = { acumulado: c.acumulado + Date.now() - c.desde, desde: null }
      pausarPercurso(percursoRef.current)
      setPausado(true)
      falar('Treino pausado.')
    }
  }

  const pular = () => {
    const p = trechoEm(treino, segundosDe(cronometroRef.current))
    if (!p) return
    const c = cronometroRef.current
    puladoRef.current += p.resta
    cronometroRef.current = { acumulado: p.fim * 1000, desde: c.desde === null ? null : Date.now() }
    passar()
  }

  const alternarCamera = () => {
    if (comCamera) {
      camera.desligarCamera()
    } else {
      tecnica.reiniciar()
    }
    setComCamera(!comCamera)
  }

  const topo = (
    <header className="topo-serie">
      <button
        className="botao-icone"
        onClick={() => {
          // No meio do treino, voltar leva ao resumo para não perder o que foi feito.
          if (fase === 'treino') terminar()
          else {
            calar()
            aoVoltar()
          }
        }}
        aria-label="Voltar"
      >
        <Icone nome="arrow_back" />
      </button>
      <h2>{treino.nome}</h2>
      {fase === 'treino' ? <span className="meta-serie">{local === 'rua' ? 'Na rua' : corrida ? 'Esteira' : 'Ergométrica'}</span> : null}
      <BotaoMusica />
    </header>
  )

  /** A barra do treino: a largura é o tempo e a altura, a intensidade. */
  const barraDoTreino = (
    <ol className="perfil" aria-hidden="true">
      {treino.trechos.map((t, i) => (
        <li
          key={i}
          data-nivel={t.nivel}
          className={posicao && fase !== 'preparo' ? (i < posicao.indice ? 'feito' : i === posicao.indice ? 'atual' : undefined) : undefined}
          style={{ flexGrow: t.segundos }}
        />
      ))}
    </ol>
  )

  const distancia = (valor: number, tempo: number) => [
    { nome: 'km', valor: quilometros(valor) },
    corrida
      ? { nome: 'por km', valor: ritmo(valor, tempo) ?? '–' }
      : { nome: 'km/h', valor: velocidade(valor, tempo)?.toFixed(1).replace('.', ',') ?? '–' },
  ]
  const kpis = (lista: { nome: string; valor: string | number }[]) => (
    <ul className="kpis-serie" style={{ gridTemplateColumns: `repeat(${lista.length}, minmax(0, 1fr))` }}>
      {lista.map((i) => (
        <li key={i.nome}>
          <b>{i.valor}</b>
          <span>{i.nome}</span>
        </li>
      ))}
    </ul>
  )

  /** Batimentos esperados no trecho, pela idade. */
  const zona = (nivel: keyof typeof NIVEIS) => {
    if (!perfil) return ''
    const [de, ate] = zonaCardiaca(perfil.idade, nivel === 'moderado' ? 'moderada' : nivel)
    return ` · ${de}–${ate} bpm`
  }

  if (fase === 'preparo')
    return (
      <div className="tela-fim">
        {topo}
        <section className="cartao resultado-serie" aria-label="Como é o treino">
          <div className="placar-serie">
            <div className="video-cardio">
              <Demonstracao movimento={video} titulo={treino.nome} />
            </div>
            {barraDoTreino}
            <ul className="roteiro">
              {roteiroDe(treino).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <div className="duracoes" role="group" aria-label="Onde vai ser">
              <button className="chip" aria-pressed={local === 'dentro'} onClick={() => setLocal('dentro')}>
                {corrida ? 'Na esteira' : 'Na ergométrica'}
              </button>
              <button className="chip" aria-pressed={local === 'rua'} onClick={() => setLocal('rua')}>
                Na rua
              </button>
            </div>
            <p className="nota">{local === 'rua' ? 'O mapa traça o caminho: deixe a tela ligada' : 'A câmera pode avaliar a técnica'}</p>
          </div>
        </section>
        <div className="controles">
          <button className="botao botao--principal" onClick={comecar}>
            <Icone nome="play_arrow" tamanho={18} /> Começar · {Math.round(total / 60)} min
          </button>
        </div>
      </div>
    )

  if (fase === 'fim' && fim)
    return (
      <div className="tela-fim">
        {topo}
        <section className="cartao resultado-serie" aria-label="Resumo do treino">
          <div className="placar-serie">
            {fim.tecnica ? (
              <p className="nota-serie">
                <b>{fim.tecnica.nota}</b> de 10
              </p>
            ) : null}
            <h3>{fim.completo ? 'Treino concluído' : 'Treino encerrado'}</h3>
            {local === 'rua' && trajeto.trilha.length ? <MapaDoPercurso trilha={trajeto.trilha} marcos={trajeto.marcos} /> : null}
            {kpis([{ nome: 'tempo', valor: relogio(fim.segundos) }, ...(local === 'rua' ? distancia(fim.metros, fim.segundos) : [])])}
            {fim.tecnica ? <ItensTecnica itens={fim.tecnica.itens} /> : null}
            <p className="nota">{fim.salvo ? 'Salvo em Evolução' : 'Menos de 1 minuto: não salvo'}</p>
          </div>
        </section>
        <div className="controles">
          <button className="botao botao--principal" onClick={aoVoltar}>
            <Icone nome="check_circle" tamanho={18} /> Concluir
          </button>
        </div>
      </div>
    )

  const resta = posicao?.resta ?? 0
  const treinado = segundos - puladoRef.current
  return (
    <div className="tela-cardio" data-camera={comCamera ? 'ligada' : 'desligada'} data-mapa={local === 'rua' ? '' : undefined}>
      {topo}
      <section className="cartao agora" data-nivel={atual.nivel} aria-label="Trecho atual">
        <p className="selo-nivel">
          {NIVEIS[atual.nivel].nome}
          {zona(atual.nivel) || ` · ${NIVEIS[atual.nivel].sinal.toLowerCase()}`}
        </p>
        <p className="relogio-grande" role="timer" aria-live="off">
          {relogio(Math.ceil(resta))}
        </p>
        <h3>{pausado ? 'Pausado' : atual.nome}</h3>
        <p className="nota">{proximo ? `A seguir: ${proximo.nome} · ${relogio(proximo.segundos)}` : 'Último trecho'}</p>
      </section>

      {local === 'rua' ? (
        <MapaDoPercurso trilha={trajeto.trilha} marcos={trajeto.marcos} aoVivo vazio={gps || 'Esperando o primeiro ponto…'} />
      ) : comCamera ? (
        <Palco
          hospedar={camera.hospedar}
          canvasRef={tecnica.canvasRef}
          status={camera.status}
          preparando={camera.preparando}
          erro={camera.erro}
          aoTrocar={tecnica.reiniciar}
          convite={corrida ? 'De lado para a esteira' : 'De lado para a bicicleta'}
          faixa={tecnica.faixa}
          passo={tecnica.passo}
          demo={
            <div className="video-cardio">
              <Demonstracao movimento={video} titulo={treino.nome} />
            </div>
          }
          aoLigar={() => void camera.ligar()}
        />
      ) : (
        <div className="video-cardio">
          <Demonstracao movimento={video} titulo={treino.nome} />
        </div>
      )}

      <div className="dados-cardio">
        {barraDoTreino}
        {kpis([
          { nome: 'tempo', valor: relogio(Math.max(0, treinado)) },
          ...(local === 'rua' ? distancia(metros, treinado) : [{ nome: 'faltam', valor: relogio(Math.ceil(total - segundos)) }]),
        ])}
        {local === 'rua' ? (
          <p className="ajuste">
            <Icone nome={gps ? 'location_on' : 'monitoring'} tamanho={16} />
            <span>{gps || `${NIVEIS[atual.nivel].nome}${zona(atual.nivel) || ` · ${NIVEIS[atual.nivel].sinal.toLowerCase()}`}`}</span>
          </p>
        ) : null}
      </div>

      <div className="controles">
        <button className="botao botao--principal" onClick={pausar}>
          <Icone nome={pausado ? 'play_arrow' : 'pause'} tamanho={18} /> {pausado ? 'Continuar' : 'Pausar'}
        </button>
        <button className="botao" onClick={pular}>
          <Icone nome="skip_next" tamanho={18} /> Pular
        </button>
        {local === 'dentro' ? (
          <button className="botao" onClick={alternarCamera} aria-pressed={comCamera}>
            <Icone nome="videocam" tamanho={18} /> Câmera
          </button>
        ) : null}
        <button className="botao" onClick={terminar}>
          <Icone nome="stop_circle" tamanho={18} /> Encerrar
        </button>
      </div>
    </div>
  )
}
