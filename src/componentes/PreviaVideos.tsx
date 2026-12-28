// Janela para ver os vídeos antes de treinar. Um bloco abre como lista numerada, com a posição de cada
// exercício; o vídeo, com a explicação falada, só começa quando a pessoa escolhe.
import { useState } from 'react'
import { MOVIMENTOS, type NomeMovimento } from '../dados/movimentos.ts'
import { calar, falar } from '../lib/voz.ts'
import { AvisoSilencioso } from './AvisoSilencioso.tsx'
import { Demonstracao, Posicao } from './Demonstracao.tsx'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

export type ItemPrevia = { nome: string; movimento: NomeMovimento; dicas: readonly string[] }
/** Sem `inicio`, abre na lista; com ele, a pessoa já tocou num exercício. */
export type Previa = { titulo: string; itens: ItemPrevia[]; inicio?: number }

/** Falar dentro do toque que abre libera a voz no iPhone. */
export const falarPrevia = (item: ItemPrevia) => falar(MOVIMENTOS[item.movimento].chaves[0].legenda)

export function PreviaVideos({ titulo, itens, inicio, aoFechar }: Previa & { aoFechar: () => void }) {
  /** Qual vídeo está aberto; null é a lista. */
  const [i, setI] = useState<number | null>(inicio ?? null)
  const item = i === null ? null : itens[i]
  const total = itens.length

  const abrir = (n: number) => {
    falarPrevia(itens[n])
    setI(n)
  }
  const passar = (sentido: 1 | -1) => setI((v) => ((v ?? 0) + sentido + total) % total)
  const voltar = () => {
    calar()
    setI(null)
  }

  const subtitulo = i === null ? `${total} ${total === 1 ? 'vídeo' : 'vídeos'} · toque para ver` : `${i + 1} de ${total}`

  return (
    <Janela titulo={titulo} subtitulo={subtitulo} aoFechar={aoFechar}>
      {item === null ? (
        <ol className="lista-videos">
          {itens.map((v, n) => (
            <li key={n}>
              <button type="button" className="cartao video-item" onClick={() => abrir(n)}>
                <b>{n + 1}</b>
                <Posicao movimento={v.movimento} />
                <span className="video-nome">{v.nome}</span>
                <Icone nome="play_arrow" tamanho={18} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <Demonstracao key={i} movimento={item.movimento} titulo={item.nome} narrar />
          <p className="player-titulo">{item.nome}</p>
          <AvisoSilencioso />
          <ul className="dicas">
            {item.dicas.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <div className="opcoes opcoes--videos">
            {total > 1 ? (
              <button className="botao" onClick={() => passar(-1)}>
                <Icone nome="arrow_back" /> Anterior
              </button>
            ) : null}
            <button className="botao" onClick={voltar}>
              <Icone nome="format_list_numbered" /> Lista
            </button>
            {total > 1 ? (
              <button className="botao botao--principal" onClick={() => passar(1)}>
                Próximo <Icone nome="arrow_forward" />
              </button>
            ) : null}
          </div>
        </>
      )}
    </Janela>
  )
}
