// O que o app precisa saber para montar a série do mês: o peso de agora, o objetivo, quantos dias,
// quanto tempo e onde. Aparece depois de cada avaliação e no "Ajustar" da Semana.
import { useState, type FormEvent } from 'react'
import { DURACOES } from '../dados/gerador.ts'
import { lerPerfil } from '../dados/perfil.ts'
import { DIAS_POR_SEMANA, LOCAIS, OBJETIVOS, preferenciasPadrao, type Preferencias } from '../dados/plano.ts'
import { salvarPreferencias, useDados } from '../lib/armazenamento.ts'
import { lerPessoa } from '../lib/cadastro.ts'
import { camposDe, CamposDoCorpo, salvarPerfil } from './DadosDoCorpo.tsx'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

type Props = { aoFechar: () => void; aoPronto: () => void }

export function MontarSerie({ aoFechar, aoPronto }: Props) {
  const { perfil, preferencias } = useDados()
  const [campos, setCampos] = useState(() => camposDe(perfil))
  const [escolha, setEscolha] = useState<Preferencias>(
    () => preferencias ?? preferenciasPadrao(perfil ?? { idade: 30, peso: 70, altura: 170 }),
  )
  const novo = lerPerfil(campos.idade, campos.peso, campos.altura)

  const salvar = (e: FormEvent) => {
    e.preventDefault()
    if (!novo) return
    // O peso só muda de data quando muda de valor: senão apagaria um mais novo de outro aparelho.
    if (!perfil || novo.peso !== perfil.peso || novo.idade !== perfil.idade || novo.altura !== perfil.altura) {
      salvarPerfil(novo, lerPessoa()?.email)
    }
    salvarPreferencias(escolha)
    aoPronto()
  }

  const chips = <T extends string | number>(titulo: string, opcoes: { id: T; nome: string }[], atual: T, mudar: (v: T) => void) => (
    <fieldset className="pergunta">
      <legend>{titulo}</legend>
      <div className="escolha">
        {opcoes.map((o) => (
          <button key={o.id} type="button" className="chip" aria-pressed={atual === o.id} onClick={() => mudar(o.id)}>
            {o.nome}
          </button>
        ))}
      </div>
    </fieldset>
  )

  return (
    <Janela titulo="Seu treino do mês" subtitulo="Muda todo mês, um treino por dia" aoFechar={aoFechar}>
      <form className="formulario montar-serie" onSubmit={salvar}>
        {perfil ? (
          <label>
            Peso de hoje (kg)
            <input inputMode="decimal" maxLength={6} value={campos.peso} onChange={(e) => setCampos({ ...campos, peso: e.target.value })} required />
          </label>
        ) : (
          <CamposDoCorpo valor={campos} aoMudar={setCampos} />
        )}
        {chips('Objetivo', OBJETIVOS, escolha.objetivo, (objetivo) => setEscolha({ ...escolha, objetivo }))}
        {chips('Dias de treino por semana', DIAS_POR_SEMANA.map((d) => ({ id: d, nome: String(d) })), escolha.dias, (dias) => setEscolha({ ...escolha, dias }))}
        {chips('Minutos por dia', DURACOES.map((d) => ({ id: d, nome: `${d} min` })), escolha.minutos, (minutos) => setEscolha({ ...escolha, minutos }))}
        {chips('Onde você treina', LOCAIS, escolha.local, (local) => setEscolha({ ...escolha, local }))}
        <button className="botao botao--principal botao--largo" disabled={!novo}>
          <Icone nome="calendar_month" /> Montar meu treino
        </button>
      </form>
    </Janela>
  )
}
