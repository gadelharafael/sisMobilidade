// Cadastro de quem testa, contagem de acessos, histórico guardado pelo e-mail e, com senha, a
// área do administrador. Treinos e medidas só saem do aparelho de quem aceitar guardá-los.
export type Banco = { url: string; chave: string }
/** `guardar`: aceitou (ou não) guardar o histórico no e-mail; sem resposta, fica vazio. */
export type Pessoa = { nome: string; email: string; ultimoAcesso: number; guardar?: boolean }
/** Login com senha do administrador: fica no aparelho até tocar em Sair. */
export type Sessao = { token: string; expira: number; renovacao: string; usuario: string; email: string }
export type Cadastrado = { nome: string; email: string; acessos: number; ultimo_acesso: string }
export type Painel = { pessoas: number; acessos: number; hoje: number; semana: number; lista: Cadastrado[] }
type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const CHAVE = 'sismobilidade:pessoa'
const CHAVE_SESSAO = 'sismobilidade:conta'
/** Recarregar a página logo depois não conta como outro acesso. */
export const INTERVALO_ACESSO = 30 * 60_000

// As mesmas regras do banco (supabase/cadastro.sql).
export const limparNome = (texto: string) => texto.replace(/\s+/g, ' ').replace(/^[=+@ -]+/, '').trim().slice(0, 60)
// Erros de digitação comuns no fim do e-mail (gamil.com no lugar de gmail.com): corrigidos sozinhos.
const DOMINIOS_ERRADOS = new Map([
  ['gamil.com', 'gmail.com'],
  ['gmial.com', 'gmail.com'],
  ['gmai.com', 'gmail.com'],
  ['gmal.com', 'gmail.com'],
  ['gnail.com', 'gmail.com'],
  ['gmail.con', 'gmail.com'],
  ['gmail.com.br', 'gmail.com'],
  ['hotmial.com', 'hotmail.com'],
  ['hotmal.com', 'hotmail.com'],
  ['hotmail.con', 'hotmail.com'],
  ['outlok.com', 'outlook.com'],
  ['yahoo.con', 'yahoo.com'],
])
export const limparEmail = (texto: string) =>
  texto
    .trim()
    .toLowerCase()
    .replace(/@([^@]+)$/, (tudo, dominio: string) => (DOMINIOS_ERRADOS.has(dominio) ? `@${DOMINIOS_ERRADOS.get(dominio)}` : tudo))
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

export function lerSessao(armazem: Armazem = localStorage): Sessao | null {
  const sessao = ler<Sessao>(armazem, CHAVE_SESSAO)
  return sessao?.token && sessao.renovacao && sessao.usuario ? sessao : null
}

export const salvarSessao = (sessao: Sessao | null, armazem: Armazem = localStorage) => gravar(armazem, CHAVE_SESSAO, sessao)

async function pedir(banco: Banco, caminho: string, corpo: object, buscar: typeof fetch, token?: string, prazo = 8000) {
  return buscar(`${banco.url.replace(/\/+$/, '')}${caminho}`, {
    method: 'POST',
    headers: {
      apikey: banco.chave,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(prazo),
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

async function sessaoDe(resposta: Response): Promise<Sessao> {
  const r = (await resposta.json()) as { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email: string } }
  return { token: r.access_token, renovacao: r.refresh_token, expira: Date.now() + r.expires_in * 1000, usuario: r.user.id, email: r.user.email }
}

export async function entrar(banco: Banco, email: string, senha: string, buscar: typeof fetch = fetch): Promise<Sessao> {
  const corpo = { email: limparEmail(email), password: senha }
  const resposta = await pedir(banco, '/auth/v1/token?grant_type=password', corpo, buscar)
  if (!resposta.ok) throw new Error(resposta.status === 400 ? await motivoDaRecusa(banco, resposta, buscar) : 'Não deu para entrar agora')
  return sessaoDe(resposta)
}

export class SessaoEncerrada extends Error {
  constructor() {
    super('Entre de novo')
  }
}

let renovando: Promise<Sessao> | null = null

/** A sessão pronta para usar: perto de vencer, é renovada; recusada, o login acaba. */
export async function sessaoEmDia(
  banco: Banco,
  { agora = Date.now(), armazem = localStorage as Armazem, buscar = fetch as typeof fetch } = {},
): Promise<Sessao> {
  const sessao = lerSessao(armazem)
  if (!sessao) throw new SessaoEncerrada()
  if (sessao.expira - agora > 60_000) return sessao
  // O código de renovar vale uma vez: duas chamadas juntas gastam um pedido só.
  renovando ??= renovar(banco, sessao, armazem, buscar).finally(() => {
    renovando = null
  })
  return renovando
}

async function renovar(banco: Banco, sessao: Sessao, armazem: Armazem, buscar: typeof fetch) {
  const resposta = await pedir(banco, '/auth/v1/token?grant_type=refresh_token', { refresh_token: sessao.renovacao }, buscar)
  // Enquanto isso, a pessoa pode ter saído ou outra aba pode ter renovado primeiro.
  const guardada = lerSessao(armazem)
  if (!guardada) throw new SessaoEncerrada()
  if (guardada.renovacao !== sessao.renovacao) return guardada
  if ([400, 401, 403].includes(resposta.status)) {
    salvarSessao(null, armazem)
    throw new SessaoEncerrada()
  }
  if (!resposta.ok) throw new Error('Não deu para entrar agora')
  const nova = await sessaoDe(resposta)
  salvarSessao(nova, armazem)
  return nova
}

/** Avisa o banco que este aparelho saiu; os outros continuam conectados. */
export async function encerrar(banco: Banco, sessao: Sessao, buscar: typeof fetch = fetch) {
  await pedir(banco, '/auth/v1/logout?scope=local', {}, buscar, sessao.token).catch(() => {})
}

async function funcaoDoHistorico(banco: Banco, funcao: string, corpo: object, buscar: typeof fetch) {
  // Um histórico grande demora mais que um login numa internet fraca.
  const resposta = await pedir(banco, `/rest/v1/rpc/${funcao}`, corpo, buscar, undefined, 20_000)
  if (resposta.status === 404) throw new Error('Falta rodar o SQL do histórico')
  if (!resposta.ok) throw new Error('Não deu para salvar agora')
  return resposta
}

/** O que está guardado neste e-mail (supabase/historico.sql); nada, se a pessoa nunca guardou. */
export async function lerHistorico(banco: Banco, email: string, buscar: typeof fetch = fetch): Promise<unknown> {
  const resposta = await funcaoDoHistorico(banco, 'ler_historico_email', { p_email: email }, buscar)
  return ((await resposta.json()) as { dados: unknown }).dados
}

export async function guardarHistorico(banco: Banco, email: string, dados: object, buscar: typeof fetch = fetch) {
  await funcaoDoHistorico(banco, 'guardar_historico_email', { p_email: email, p_dados: dados }, buscar)
}

const SEM_BANCO = 'Banco não preparado: rode o SQL'

/** Por que o login não passou: banco sem preparo, e-mail sem confirmação ou dados que não batem. */
async function motivoDaRecusa(banco: Banco, recusa: Response, buscar: typeof fetch) {
  // Sem login, o painel responde 401 quando o SQL já foi rodado e 404 quando ainda não.
  const painel = await pedir(banco, '/rest/v1/rpc/painel', {}, buscar)
  if (painel.status === 404) return SEM_BANCO
  const corpo = (await recusa.json().catch(() => null)) as { error_code?: string } | null
  return corpo?.error_code === 'email_not_confirmed' ? 'E-mail sem confirmação no Supabase' : 'E-mail ou senha não conferem'
}

/** Totais e cadastros. O banco só entrega para quem está em `administradores`. */
export async function lerPainel(banco: Banco, token: string, buscar: typeof fetch = fetch): Promise<Painel> {
  const resposta = await pedir(banco, '/rest/v1/rpc/painel', {}, buscar, token)
  if (resposta.status === 401) throw new Error('Entre de novo')
  if (resposta.status === 403) throw new Error('Este usuário não é administrador')
  if (resposta.status === 404) throw new Error(SEM_BANCO)
  if (!resposta.ok) throw new Error('Não deu para ler agora')
  return (await resposta.json()) as Painel
}
