// Idade, peso e altura: o app monta os treinos com eles. Vão para a conta só de quem entra com senha.
import { useState, type FormEvent } from 'react'
import { lerPerfil, type Perfil } from '../dados/perfil.ts'
import { atualizar, useDados } from '../lib/armazenamento.ts'
import { lerPessoa, lerSessao } from '../lib/cadastro.ts'
import { Icone } from './Icone.tsx'
import { Janela } from './Janela.tsx'

export type Campos = { idade: string; peso: string; altura: string }

export const camposDe = (p: Perfil | null): Campos => ({
  idade: p ? String(p.idade) : '',
  peso: p ? String(p.peso).replace('.', ',') : '',
  altura: p ? (p.altura / 100).toFixed(2).replace('.', ',') : '',
})

export const salvarPerfil = (perfil: Perfil, email?: string) =>
  atualizar((d) => ({ ...d, perfil: { ...perfil, email, em: new Date().toISOString() } }))

export function CamposDoCorpo({ valor, aoMudar }: { valor: Campos; aoMudar: (v: Campos) => void }) {
  const campo = (chave: keyof Campos, nome: string, teclado: 'numeric' | 'decimal', exemplo: string) => (
    <label>
      {nome}
      <input
        inputMode={teclado}
        maxLength={6}
        placeholder={exemplo}
        value={valor[chave]}
        onChange={(e) => aoMudar({ ...valor, [chave]: e.target.value })}
        required
      />
    </label>
  )
  return (
    <div className="corpo-campos">
      {campo('idade', 'Idade', 'numeric', 'anos')}
      {campo('peso', 'Peso (kg)', 'decimal', '80')}
      {campo('altura', 'Altura (m)', 'decimal', '1,75')}
    </div>
  )
}

export function DadosDoCorpo({ aoFechar }: { aoFechar: () => void }) {
  const { perfil } = useDados()
  const [campos, setCampos] = useState(() => camposDe(perfil))
  const novo = lerPerfil(campos.idade, campos.peso, campos.altura)
  const salvar = (e: FormEvent) => {
    e.preventDefault()
    if (!novo) return
    salvarPerfil(novo, lerPessoa()?.email)
    aoFechar()
  }
  return (
    <Janela titulo="Seus dados" subtitulo="Para montar seus treinos" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={salvar}>
        <CamposDoCorpo valor={campos} aoMudar={setCampos} />
        <p className="nota">{lerSessao() ? 'Salvos na sua conta' : 'Ficam só neste aparelho'}</p>
        <button className="botao botao--principal botao--largo" disabled={!novo}>
          <Icone nome="check_circle" /> Salvar
        </button>
      </form>
    </Janela>
  )
}
