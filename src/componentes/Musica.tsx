// Os botões da música: o de ícone, no alto das telas de treino, e a escolha antes de começar.
import type { TemaMusical } from '../dados/musicas.ts'
import { useDados } from '../lib/armazenamento.ts'
import { escolherMusica, prepararMusica } from '../lib/musica.ts'
import { Icone } from './Icone.tsx'

export function BotaoMusica() {
  const { musica = false } = useDados()
  return (
    <button className="botao-icone botao-som" onClick={() => escolherMusica(!musica)} aria-label={musica ? 'Desligar a música' : 'Ligar a música'}>
      <Icone nome={musica ? 'music_note' : 'music_off'} />
    </button>
  )
}

/** Voz ou música. A música toca uns segundos de amostra; a voz diz uma frase de teste. */
export function EscolhaDoSom({ tema, aoEscolherVoz }: { tema: TemaMusical; aoEscolherVoz: () => void }) {
  const { musica = false } = useDados()
  return (
    <span className="par-opcoes">
      <button
        className="chip"
        aria-pressed={!musica}
        onClick={() => {
          escolherMusica(false)
          aoEscolherVoz()
        }}
      >
        <Icone nome="volume_up" tamanho={14} /> Voz
      </button>
      <button
        className="chip"
        aria-pressed={musica}
        onClick={() => {
          escolherMusica(true)
          prepararMusica(tema, 6000)
        }}
      >
        <Icone nome="music_note" tamanho={14} /> Música
      </button>
    </span>
  )
}
