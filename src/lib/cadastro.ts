// Cadastro de quem testa, contagem de acessos e área do administrador.
// De quem testa, só nome e e-mail saem do aparelho; nada de saúde.
export type Banco = { url: string; chave: string }
export type Pessoa = { nome: string; email: string; ultimoAcesso: number }
export type SessaoAdm = { token: string; expira: number }
export type Cadastrado = { nome: string; email: string; acessos: number; ultimo_acesso: string }
export type Painel = { pessoas: number; acessos: number; hoje: number; semana: number; lista: Cadastrado[] }
type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const CHAVE = 'sismobilidade:pessoa'
const CHAVE_ADM = 'sismobilidade:adm'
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

function ler<T>(armazem: Armazem, chave: string): T | null {
  try {
    return JSON.parse(armazem.getItem(chave) ?? 'null') as T | null
  } catch {
    return null
  }
}

function gravar(armazem: Armazem, chave: string, valor: unknown) {
  try {
    if (valor === null) armazem.removeItem(chave)
    else armazem.setItem(chave, JSON.stringify(valor))
  } catch {
    // Navegação privada ou sem espaço: vale só até fechar a página.
  }
}

export function lerPessoa(armazem: Armazem = localStorage): Pessoa | null {
  const pessoa = ler<Pessoa>(armazem, CHAVE)
  return pessoa && nomeValido(pessoa.nome) && emailValido(pessoa.email) ? pessoa : null
}

export const salvarPessoa = (pessoa: Pessoa | null, armazem: Armazem = localStorage) => gravar(armazem, CHAVE, pessoa)

/** O login do administrador vale só nesta aba e até o prazo que o Supabase deu. */
export function lerSessaoAdm(armazem: Armazem = sessionStorage, agora = Date.now()): SessaoAdm | null {
  const sessao = ler<SessaoAdm>(armazem, CHAVE_ADM)
  return sessao?.token && sessao.expira > agora ? sessao : null
}

export const salvarSessaoAdm = (sessao: SessaoAdm | null, armazem: Armazem = sessionStorage) =>
  gravar(armazem, CHAVE_ADM, sessao)

async function pedir(banco: Banco, caminho: string, corpo: object, buscar: typeof fetch, token?: string) {
  return buscar(`${banco.url.replace(/\/+$/, '')}${caminho}`, {
    method: 'POST',
    headers: {
      apikey: banco.chave,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(8000),
  })
}

/**
 * Conta um acesso desta pessoa (na primeira vez, também a cadastra).
 * Se não der para falar com o banco, o app segue normal e tenta de novo na próxima abertura.
 */
export async function registrarAcesso(
  banco: Banco,
  pessoa: Pessoa,
  { agora = Date.now(), armazem = localStorage as Armazem, buscar = fetch as typeof fetch } = {},
) {
  const guardada = lerPessoa(armazem) ?? pessoa
  if (agora - guardada.ultimoAcesso < INTERVALO_ACESSO) return
  // Marca antes de chamar, para duas chamadas seguidas não contarem duas vezes.
  salvarPessoa({ ...guardada, ultimoAcesso: agora }, armazem)
  try {
    const corpo = { p_nome: guardada.nome, p_email: guardada.email }
    const resposta = await pedir(banco, '/rest/v1/rpc/registrar_acesso', corpo, buscar)
    if (!resposta.ok) throw new Error(`cadastro: ${resposta.status}`)
  } catch (erro) {
    // Só desfaz se a pessoa ainda é a mesma (ela pode ter saído enquanto isso).
    if (lerPessoa(armazem)?.email === guardada.email) salvarPessoa(guardada, armazem)
    throw erro
  }
}

export async function entrarComoAdm(banco: Banco, email: string, senha: string, buscar: typeof fetch = fetch): Promise<SessaoAdm> {
  const corpo = { email: limparEmail(email), password: senha }
  const resposta = await pedir(banco, '/auth/v1/token?grant_type=password', corpo, buscar)
  if (!resposta.ok) throw new Error(resposta.status === 400 ? 'E-mail ou senha não conferem' : 'Não deu para entrar agora')
  const { access_token, expires_in } = (await resposta.json()) as { access_token: string; expires_in: number }
  return { token: access_token, expira: Date.now() + expires_in * 1000 }
}

/** Totais e cadastros. O banco só entrega para quem está em `administradores`. */
export async function lerPainel(banco: Banco, token: string, buscar: typeof fetch = fetch): Promise<Painel> {
  const resposta = await pedir(banco, '/rest/v1/rpc/painel', {}, buscar, token)
  if (resposta.status === 401) throw new Error('Entre de novo')
  if (resposta.status === 403) throw new Error('Este usuário não é administrador')
  if (!resposta.ok) throw new Error('Não deu para ler agora')
  return (await resposta.json()) as Painel
}
