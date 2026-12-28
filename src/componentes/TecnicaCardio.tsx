// Avaliação da técnica de corrida ou de pedalada: ao vivo ou de um vídeo gravado por outra pessoa.
import { useEffect, useState } from 'react'
import type { Tecnica } from '../analise/cardio.ts'
import type { Modalidade } from '../dados/cardio.ts'
import { cameraEscolhida, registrarTreino } from '../lib/armazenamento.ts'
import { calar, falar } from '../lib/voz.ts'
import type { Fonte } from '../pose/usePoseCamera.ts'
import { FontesDaCamera } from './FontesDaCamera.tsx'
import { Icone } from './Icone.tsx'
import { ItensTecnica } from './ItensTecnica.tsx'
import { Palco, type Faixa } from './Palco.tsx'
import { useTecnica } from './useTecnica.ts'

const TITULO: Record<Modalidade, string> = { corrida: 'Técnica de corrida', bike: 'Técnica de pedalada' }

export function TecnicaCardio({ modalidade, aoVoltar }: { modalidade: Modalidade; aoVoltar: () => void }) {
  const [resultado, setResultado] = useState<Tecnica | null>(null)
  const [falta, setFalta] = useState('')
  const [salva, setSalva] = useState(false)
  const tecnica = useTecnica(modalidade, () => encerrar())
  const { camera } = tecnica
  const corrida = modalidade === 'corrida'

  useEffect(() => calar, [])

  const zerar = () => {
    tecnica.reiniciar()
    setResultado(null)
    setFalta('')
    setSalva(false)
  }

  const comecar = (fonte: Fonte = { tipo: cameraEscolhida() }) => {
    zerar()
    // A primeira fala precisa sair de um toque (iPhone).
    falar(fonte.tipo === 'video' ? 'Analisando o vídeo.' : `Filme de lado, com o corpo inteiro, e comece a ${corrida ? 'correr' : 'pedalar'}.`)
    void camera.ligar(fonte)
  }

  const encerrar = () => {
    const r = tecnica.avaliar()
    camera.parar()
    if (!r) {
      calar()
      setFalta(tecnica.oQueFalta())
      return
    }
    setResultado(r)
    falar(`Nota ${r.nota}. ${r.itens.find((i) => i.conselho)?.conselho ?? 'Boa técnica.'}`)
  }

  const cancelar = () => {
    camera.parar()
    calar()
    zerar()
  }

  const topo = (
    <header className="topo-serie">
      <button
        className="botao-icone"
        onClick={() => {
          calar()
          aoVoltar()
        }}
        aria-label="Voltar"
      >
        <Icone nome="arrow_back" />
      </button>
      <h2>{TITULO[modalidade]}</h2>
    </header>
  )

  if (resultado) {
    const salvar = () => {
      registrarTreino({
        exercicio: TITULO[modalidade],
        detalhe: `${resultado.cadencia} ${corrida ? 'passos/min' : 'rpm'} · nota ${resultado.nota}`,
      })
      setSalva(true)
    }
    return (
      <div className="tela-fim">
        {topo}
        <section className="cartao resultado-serie" aria-label="Resultado da técnica">
          <div className="placar-serie">
            <p className="nota-serie">
              <b>{resultado.nota}</b> de 10
            </p>
            <ItensTecnica itens={resultado.itens} />
            <p className="nota">Referência do app, não é avaliação clínica</p>
          </div>
        </section>
        <div className="controles">
          <button className="botao botao--principal" onClick={salvar} disabled={salva}>
            <Icone nome={salva ? 'check_circle' : 'save'} tamanho={18} /> {salva ? 'Salva' : 'Salvar'}
          </button>
          <button className="botao" onClick={zerar}>
            <Icone nome="restart_alt" tamanho={18} /> Filmar de novo
          </button>
          <button className="botao" onClick={aoVoltar}>
            <Icone nome={corrida ? 'directions_run' : 'directions_bike'} tamanho={18} /> Treinos
          </button>
        </div>
      </div>
    )
  }

  const faixa: Faixa = !tecnica.ligada && falta ? { tom: 'alerta', icone: 'warning', texto: falta } : tecnica.faixa

  return (
    <div className="tela-camera tela-serie" data-camera={tecnica.ligada ? 'ligada' : 'desligada'}>
      {topo}
      <Palco
        hospedar={camera.hospedar}
        canvasRef={tecnica.canvasRef}
        status={camera.status}
        preparando={camera.preparando}
        erro={camera.erro}
        gravado={camera.fonte === 'video'}
        aoTrocar={tecnica.reiniciar}
        convite={corrida ? 'Cadência, tronco, pisada e braços' : 'Selim, cadência, quadril e tronco'}
        demo={
          <div className="preparo">
            <span className="selo selo--grande">
              <Icone nome={corrida ? 'directions_run' : 'directions_bike'} tamanho={28} />
            </span>
            <p className="cuidado">{corrida ? 'Na esteira ou passando pela câmera' : 'Na ergométrica ou no rolo'}</p>
          </div>
        }
        faixa={faixa}
        passo={tecnica.passo}
        aoLigar={() => comecar()}
        opcoes={<FontesDaCamera aoEscolher={comecar} />}
      />

      <div className="controles">
        {camera.status === 'desligada' || camera.status === 'erro' ? null : (
          <>
            <button className="botao botao--principal" onClick={encerrar} disabled={!tecnica.ligada}>
              <Icone nome="stop_circle" tamanho={18} /> Ver avaliação
            </button>
            <button className="botao" onClick={cancelar}>
              <Icone nome="close" tamanho={18} /> Cancelar
            </button>
          </>
        )}
      </div>

      <aside className="lateral lateral--serie">
        <div className="cartao">
          <h3>A câmera confere</h3>
          <p className="nota">{corrida ? 'Cadência, inclinação do tronco,' : 'Altura do selim, cadência,'}</p>
          <p className="nota">{corrida ? 'sobe e desce, pisada e cotovelos' : 'firmeza do quadril e tronco'}</p>
        </div>
        <div className="cartao">
          <h3>Como filmar</h3>
          <p className="nota">De lado, celular parado</p>
          <p className="nota">Corpo inteiro na imagem</p>
          <p className="nota">Pelo menos 15 segundos</p>
        </div>
      </aside>
    </div>
  )
}
