// Direita × esquerda com o que o iPhone mede sozinho: o sensor de movimento e, digitado, o número de
// assimetria ao caminhar do app Saúde (um site não consegue lê-lo).
import { useState, type FormEvent } from 'react'
import { ROTEIROS, type TipoDeTeste } from '../analise/sensor.ts'
import { Icone } from '../componentes/Icone.tsx'
import { TesteSensor } from '../componentes/TesteSensor.tsx'
import { ehIphone, pedirSensor } from '../lib/aparelho.ts'
import { atualizar, registrarSensor, useDados, type SensorSalvo } from '../lib/armazenamento.ts'
import { decimal, dia } from '../lib/formato.ts'
import { falar } from '../lib/voz.ts'

/** A última medida de um tipo, em uma linha. */
function ultima(sensores: SensorSalvo[], tipo: TipoDeTeste, vazio: string) {
  const m = sensores.findLast((s) => s.tipo === tipo)
  return m && m.tipo !== 'caminhada' ? `E ${decimal(m.esquerda)}° · D ${decimal(m.direita)}° em ${dia(m.data)}` : vazio
}

function Caminhada({ sensores }: { sensores: SensorSalvo[] }) {
  const [valor, setValor] = useState('')
  const numero = Number(valor.replace(',', '.'))
  const valido = valor.trim() !== '' && numero >= 0 && numero <= 100
  const anterior = sensores.findLast((s) => s.tipo === 'caminhada')

  const salvar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!valido) return
    registrarSensor({ tipo: 'caminhada', assimetria: Math.round(numero * 10) / 10 })
    setValor('')
  }

  return (
    <form className="cartao formulario caminhada" onSubmit={salvar}>
      <label htmlFor="assimetria">Assimetria ao caminhar</label>
      <small>No app Saúde, busque “assimetria”</small>
      <div>
        <input id="assimetria" type="text" inputMode="decimal" placeholder="%" value={valor} onChange={(e) => setValor(e.target.value)} />
        <button className="botao" disabled={!valido}>
          <Icone nome="save" /> Salvar
        </button>
      </div>
      <small role="status">
        {anterior?.tipo === 'caminhada' ? `Último: ${decimal(anterior.assimetria)}% em ${dia(anterior.data)}` : 'Celular no bolso para o iPhone medir'}
      </small>
    </form>
  )
}

export function Sensor() {
  const { sensores } = useDados()
  const [teste, setTeste] = useState<{ tipo: TipoDeTeste; permissao: Promise<string>; vez: number } | null>(null)

  const comecar = (tipo: TipoDeTeste) => {
    // Nesta ordem e sem esperar: o iPhone só atende o pedido e a primeira fala vindos do toque.
    const permissao = pedirSensor()
    atualizar((d) => ({ ...d, voz: true }))
    falar(ROTEIROS[tipo][0].fala)
    setTeste((anterior) => ({ tipo, permissao, vez: (anterior?.vez ?? 0) + 1 }))
  }

  const testes = [
    { tipo: 'inclinacao', nome: 'Inclinação lateral', sobre: 'Quanto cada lado dobra' },
    { tipo: 'equilibrio', nome: 'Equilíbrio', sobre: 'Um pé de cada vez' },
  ] as const

  return (
    <div className="tela-sensor">
      <header className="titulo-pagina">
        <h2>Direita × Esquerda</h2>
      </header>
      {!ehIphone() ? (
        <p className="cartao">Este teste só funciona no iPhone</p>
      ) : (
        <>
          <p className="nota">Celular em pé no peito, tela para fora</p>
          <ul className="testes-sensor">
            {testes.map((t) => (
              <li key={t.tipo} className="cartao">
                <div>
                  <b>{t.nome}</b>
                  <small>{ultima(sensores, t.tipo, t.sobre)}</small>
                </div>
                <button type="button" className="botao botao--principal" onClick={() => comecar(t.tipo)} aria-label={`Começar: ${t.nome}`}>
                  <Icone nome="play_arrow" /> Começar
                </button>
              </li>
            ))}
          </ul>
          <Caminhada sensores={sensores} />
        </>
      )}
      {teste ? (
        <TesteSensor key={teste.vez} tipo={teste.tipo} permissao={teste.permissao} aoRefazer={() => comecar(teste.tipo)} aoFechar={() => setTeste(null)} />
      ) : null}
    </div>
  )
}
