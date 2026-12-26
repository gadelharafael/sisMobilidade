// Cadastro de quem testa e contagem de acessos. Só nome e e-mail saem do aparelho; nada de saúde.
export type Banco = { url: string; chave: string }
export type Pessoa = { nome: string; email: string; ultimoAcesso: number }
export type Contadores = { pessoas: number; acessos: number }
type Armazem = Pick<Storage, 'getItem' | 'setItem'>

const CHAVE = 'sismobilidade:pessoa'
/** Recarregar a página logo depois não conta como outro acesso. */
export const INTERVALO_ACESSO = 30 * 60_000

// As mesmas regras do banco (supabase/cadastro.sql).
export const limparNome = (texto: string) => texto.replace(/\s+/g, ' ').replace(/^[=+@ -]+/, '').trim().slice(0, 60)
export const limparEmail = (texto: string) => texto.trim().toLowerCase()
export const nomeValido = (texto: string) => limparNome(texto).length >= 2
export const emailValido = (texto: string) => {
  const email = limparEmail(texto)
  return email.length <= 120 && /^[^@\s=+-][^@\s]*@[^@\s]+\.[^@\s]+$/.test(email)
}

export function lerPessoa(armazem: Armazem = localStorage): Pessoa | null {
  try {
    const pessoa = JSON.parse(armazem.getItem(CHAVE) ?? 'null') as Pessoa | null
    return pessoa && nomeValido(pessoa.nome) && emailValido(pessoa.email) ? pessoa : null
  } catch {
    return null
  }
}

export function salvarPessoa(pessoa: Pessoa, armazem: Armazem = localStorage) {
  try {
    armazem.setItem(CHAVE, JSON.stringify(pessoa))
  } catch {
    // Navegação privada ou sem espaço: vale só até fechar a página.
  }
}

async function chamar(banco: Banco, funcao: string, corpo: object, buscar: typeof fetch): Promise<Contadores> {
  const resposta = await buscar(`${banco.url.replace(/\/+$/, '')}/rest/v1/rpc/${funcao}`, {
    method: 'POST',
    headers: { apikey: banco.chave, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(8000),
  })
  if (!resposta.ok) throw new Error(`cadastro: ${resposta.status}`)
  return (await resposta.json()) as Contadores
}

export const lerContadores = (banco: Banco, buscar: typeof fetch = fetch) => chamar(banco, 'contadores', {}, buscar)

/**
 * Conta um acesso desta pessoa (na primeira vez, também a cadastra) e devolve os contadores.
 * Se não der para falar com o banco, o app segue normal e tenta de novo na próxima abertura.
 */
export async function registrarAcesso(
  banco: Banco,
  pessoa: Pessoa,
  { agora = Date.now(), armazem = localStorage as Armazem, buscar = fetch as typeof fetch } = {},
) {
  const guardada = lerPessoa(armazem) ?? pessoa
  if (agora - guardada.ultimoAcesso < INTERVALO_ACESSO) return lerContadores(banco, buscar)
  // Marca antes de chamar, para duas chamadas seguidas não contarem duas vezes.
  salvarPessoa({ ...guardada, ultimoAcesso: agora }, armazem)
  try {
    return await chamar(banco, 'registrar_acesso', { p_nome: guardada.nome, p_email: guardada.email }, buscar)
  } catch (erro) {
    salvarPessoa(guardada, armazem)
    throw erro
  }
}
