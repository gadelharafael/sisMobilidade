// Aviso de quando parar e procurar um médico. Só informa: o app não faz perguntas sobre dor; a
// proteção da lombar já vem na escolha dos exercícios.
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

const SINAIS = [
  'Sem controle de urina ou fezes',
  'Dormência na virilha',
  'Perna cada vez mais fraca',
  'Formigamento que desce a perna',
  'Febre ou perda de peso estranha',
  'Queda ou batida forte recente',
  'Dor no peito ou falta de ar',
]

export function Alertas({ aoFechar }: { aoFechar: () => void }) {
  return (
    <Janela titulo="Quando parar" subtitulo="Procure um médico se tiver" aoFechar={aoFechar}>
      <ul className="base">
        {SINAIS.map((s) => (
          <li key={s}>
            <Icone nome="warning" tamanho={16} />
            <span>{s}</span>
          </li>
        ))}
      </ul>
      <p className="nota">O app não substitui o médico</p>
    </Janela>
  )
}
