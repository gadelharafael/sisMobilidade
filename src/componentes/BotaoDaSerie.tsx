// No fim de uma avaliação: confirma os dados, monta a série com o resultado e abre a Semana.
import { useState } from 'react'
import { Icone } from './Icone.tsx'
import { MontarSerie } from './MontarSerie.tsx'

type Props = { className?: string; texto?: string }

export function BotaoDaSerie({ className = 'botao botao--principal botao--largo', texto = 'Montar meu treino' }: Props) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)}>
        <Icone nome="calendar_month" tamanho={18} /> {texto}
      </button>
      {aberto ? (
        <MontarSerie
          aoFechar={() => setAberto(false)}
          aoPronto={() => {
            setAberto(false)
            location.hash = 'semana'
          }}
        />
      ) : null}
    </>
  )
}
