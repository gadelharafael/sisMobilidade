// Janela para ver os vídeos antes de treinar: um exercício por vez, com explicação falada.
import { useState } from 'react'
import { MOVIMENTOS, type NomeMovimento } from '../dados/movimentos.ts'
import { falar } from '../lib/voz.ts'
import { AvisoSilencioso } from './AvisoSilencioso.tsx'
import { Demonstracao } from './Demonstracao.tsx'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

export type ItemPrevia = { nome: string; movimento: NomeMovimento; dicas: readonly string[] }
export type Previa = { titulo: string; itens: ItemPrevia[]; inicio: number }

/** Falar dentro do toque que abre libera a voz no iPhone. */
export const falarPrevia = (item: ItemPrevia) => falar(MOVIMENTOS[item.movimento].chaves[0].legenda)

export function PreviaVideos({ titulo, itens, inicio, aoFechar }: Previa & { aoFechar: () => void }) {
  const [i, setI] = useState(inicio)
  const item = itens[i]
  const total = itens.length

  return (
    <Janela titulo={titulo} subtitulo={total > 1 ? `${i + 1} de ${total}` : 'Como fazer'} aoFechar={aoFechar}>
      <Demonstracao key={i} movimento={item.movimento} titulo={item.nome} narrar />
      <p className="player-titulo">{item.nome}</p>
      <AvisoSilencioso />
      <ul className="dicas">
        {item.dicas.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      {total > 1 ? (
        <div className="opcoes">
          <button className="botao" onClick={() => setI((v) => (v - 1 + total) % total)}>
            <Icone nome="arrow_back" /> Anterior
          </button>
          <button className="botao botao--principal" onClick={() => setI((v) => (v + 1) % total)}>
            Próximo <Icone nome="arrow_forward" />
          </button>
        </div>
      ) : null}
    </Janela>
  )
}
