// O teste em andamento. O celular fica no peito, então quem guia é a voz; a tela é só apoio.
import { useEffect, useState } from 'react'
import {
  alisar,
  desvio,
  emPe,
  inclinacaoDosLados,
  leitura,
  media,
  NOMES,
  oscilacao,
  rolagem,
  ROTEIROS,
  type Lados,
  type TipoDeTeste,
  type Vetor,
} from '../analise/sensor.ts'
import { registrarSensor } from '../lib/armazenamento.ts'
import { anotar } from '../lib/diario.ts'
import { decimal } from '../lib/formato.ts'
import { useTelaLigada } from '../lib/tela.ts'
import { falar, vozOcupada } from '../lib/voz.ts'
import { BotaoDaSerie } from './BotaoDaSerie.tsx'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

type Props = {
  tipo: TipoDeTeste
  /** Resposta do pedido do sensor, feito no toque que abriu o teste. */
  permissao: Promise<string>
  aoRefazer: () => void
  aoFechar: () => void
}

const esperar = (ms: number) => new Promise<void>((pronto) => setTimeout(pronto, ms))

export function TesteSensor({ tipo, permissao, aoRefazer, aoFechar }: Props) {
  useTelaLigada()
  const [texto, setTexto] = useState('Toque em Permitir')
  const [numero, setNumero] = useState('')
  const [erro, setErro] = useState('')
  const [lados, setLados] = useState<Lados | null>(null)

  useEffect(() => {
    let vivo = true
    let atual: Vetor | null = null
    let antes = 0
    let recebidas = 0
    let janela: Vetor[] | null = null
    let reto: Vetor | null = null
    let fim = 0

    const ouvir = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity
      if (a?.x == null || a.y == null || a.z == null) return
      const agora = performance.now()
      atual = alisar(atual, { x: a.x, y: a.y, z: a.z }, (agora - antes) / 1000)
      antes = agora
      recebidas++
      janela?.push(atual)
    }
    const parar = () => {
      vivo = false
      removeEventListener('devicemotion', ouvir)
      clearInterval(relogio)
    }
    const falhar = (motivo: string) => {
      anotar(`sensor: ${motivo} (${recebidas} leituras)`)
      parar()
      setErro(motivo)
      falar(motivo)
    }
    // Na inclinação, mostra o ângulo; no equilíbrio, quanto falta.
    const relogio = setInterval(() => {
      if (tipo === 'inclinacao') setNumero(reto && atual ? `${Math.round(Math.abs(desvio(rolagem(reto), rolagem(atual))))}°` : '')
      else setNumero(fim > performance.now() ? `${Math.ceil((fim - performance.now()) / 1000)} s` : '')
    }, 200)
    const dizer = async (frase: string) => {
      falar(frase)
      const limite = performance.now() + 8000
      do await esperar(100)
      while (vivo && vozOcupada() && performance.now() < limite)
    }

    const rodar = async () => {
      const resposta = await permissao
      if (!vivo) return
      anotar(`sensor: permissão ${resposta}`)
      if (resposta !== 'granted') return falhar('O sensor não foi liberado')
      addEventListener('devicemotion', ouvir)
      await esperar(800)
      if (!vivo) return
      if (!recebidas) return falhar('O sensor não respondeu')

      const pilhas = { reto: [] as Vetor[], direita: [] as Vetor[], esquerda: [] as Vetor[] }
      let primeiraDireita: Vetor[] = []
      for (const etapa of ROTEIROS[tipo]) {
        setTexto(etapa.texto)
        const colhidas: Vetor[] = []
        if (etapa.movimento) janela = colhidas
        await dizer(etapa.fala)
        if (!vivo) return
        if (etapa.medir) janela = colhidas
        fim = performance.now() + etapa.segundos * 1000
        await esperar(etapa.segundos * 1000)
        if (!vivo) return
        janela = null
        if (!etapa.medir) continue
        pilhas[etapa.medir].push(...colhidas)
        if (etapa.medir === 'direita' && !primeiraDireita.length) primeiraDireita = colhidas
        if (!emPe(media(pilhas[etapa.medir])) && !etapa.movimento) return falhar('Segure o celular em pé')
        if (etapa.medir === 'reto') reto = media(colhidas)
      }

      const medido =
        tipo === 'inclinacao'
          ? inclinacaoDosLados(reto!, primeiraDireita, [...pilhas.direita, ...pilhas.esquerda])
          : { direita: oscilacao(pilhas.direita), esquerda: oscilacao(pilhas.esquerda) }
      if (typeof medido === 'string') return falhar(medido)
      anotar(`sensor: ${tipo} ok (${recebidas} leituras)`)
      parar()
      registrarSensor({ tipo, ...medido })
      setLados(medido)
      const graus = tipo === 'inclinacao' ? `Direita, ${medido.direita} graus. Esquerda, ${medido.esquerda} graus.` : `${leitura(tipo, medido)}.`
      falar(`Pronto. ${graus}`)
    }

    // Uma ligação ou a tela apagada estragam a medida.
    const saiu = () => {
      if (document.visibilityState === 'hidden' && vivo) falhar('Teste interrompido')
    }
    document.addEventListener('visibilitychange', saiu)
    void rodar()
    return () => {
      parar()
      document.removeEventListener('visibilitychange', saiu)
    }
  }, [tipo, permissao])

  const valor = (v: number) => `${decimal(v)}°`

  return (
    <Janela titulo={NOMES[tipo]} subtitulo="Celular no peito" className="conta" aoFechar={aoFechar}>
      <div className="sensor-teste">
        {lados ? (
          <>
            <div className="kpis kpis--dois">
              <div className="cartao kpi">
                <b>{valor(lados.esquerda)}</b>
                <span>Esquerda</span>
              </div>
              <div className="cartao kpi">
                <b>{valor(lados.direita)}</b>
                <span>Direita</span>
              </div>
            </div>
            <p className="destaque" role="status">
              {leitura(tipo, lados)}
            </p>
            <p className="nota">{tipo === 'inclinacao' ? 'Referência do app, não clínica' : 'Menor balanço é mais firme'}</p>
          </>
        ) : erro ? (
          <>
            <Icone nome="warning" tamanho={36} />
            <p className="destaque" role="alert">
              {erro}
            </p>
            <p className="nota">Toque em Permitir quando o iPhone pedir</p>
          </>
        ) : (
          <>
            <p className="destaque" role="status">
              {texto}
            </p>
            <b className="sensor-numero">{numero || '…'}</b>
          </>
        )}
        {lados ? (
          <>
            <BotaoDaSerie />
            <div className="acoes">
              <button type="button" className="botao" onClick={aoRefazer}>
                <Icone nome="restart_alt" tamanho={16} /> Fazer de novo
              </button>
              <button type="button" className="botao" onClick={aoFechar}>
                Fechar
              </button>
            </div>
          </>
        ) : (
          <>
            {erro ? (
              <button type="button" className="botao botao--principal botao--largo" onClick={aoRefazer}>
                <Icone nome="restart_alt" /> Tentar de novo
              </button>
            ) : null}
            <button type="button" className="botao botao--largo" onClick={aoFechar}>
              Parar
            </button>
          </>
        )}
      </div>
    </Janela>
  )
}
