import type { Item } from '../analise/cardio.ts'
import { Icone } from './Icone.tsx'

/** O que a câmera mediu, um item por linha, com o conselho quando há o que ajustar. */
export function ItensTecnica({ itens }: { itens: Item[] }) {
  return (
    <ul className="linhas linhas--tecnica">
      {itens.map((i) => (
        <li key={i.nome} className={i.ok ? undefined : 'ruim'}>
          <Icone nome={i.ok ? 'check_circle' : 'warning'} tamanho={16} />
          <span>{i.nome}</span>
          <b>{i.valor}</b>
          {i.conselho ? <small>{i.conselho}</small> : null}
        </li>
      ))}
    </ul>
  )
}
