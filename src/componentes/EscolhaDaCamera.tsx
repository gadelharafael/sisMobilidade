// Selfie ou traseira, em toda tela que filma. A escolha fica guardada no aparelho.
import { escolherCamera, useCameraEscolhida } from '../lib/armazenamento.ts'
import { Icone } from './Icone.tsx'

const OPCOES = [
  { camera: 'frontal', nome: 'Selfie' },
  { camera: 'traseira', nome: 'Traseira' },
] as const

/** Antes de ligar: as duas opções lado a lado. */
export function EscolhaDaCamera() {
  const escolhida = useCameraEscolhida()
  return (
    <div className="escolha-camera" role="group" aria-label="Qual câmera filma">
      {OPCOES.map((o) => (
        <button type="button" key={o.camera} className="chip" aria-pressed={escolhida === o.camera} onClick={() => escolherCamera(o.camera)}>
          {o.nome}
        </button>
      ))}
    </div>
  )
}

/** Com a imagem ligada: um toque passa para a outra câmera. */
export function TrocarCamera({ aoTrocar }: { aoTrocar?: () => void }) {
  const escolhida = useCameraEscolhida()
  return (
    <button
      type="button"
      className="botao-icone trocar-camera"
      aria-label={escolhida === 'frontal' ? 'Usar a câmera de trás' : 'Usar a câmera de selfie'}
      onClick={() => {
        // Quem mede pela posição na imagem recomeça: o ponto de vista muda.
        aoTrocar?.()
        escolherCamera(escolhida === 'frontal' ? 'traseira' : 'frontal')
      }}
    >
      <Icone nome="cameraswitch" />
    </button>
  )
}
