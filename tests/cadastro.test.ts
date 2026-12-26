import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emailValido,
  encerrar,
  entrar,
  INTERVALO_ACESSO,
  lerPainel,
  lerPessoa,
  lerSessao,
  limparEmail,
  limparNome,
  nomeValido,
  registrarAcesso,
  salvarPessoa,
  salvarSessao,
  sessaoEmDia,
} from '../src/lib/cadastro.ts'

const banco = { url: 'https://exemplo.supabase.co/', chave: 'sb_publishable_teste' }
const maria = { nome: 'Maria Teste', email: 'maria@exemplo.com', ultimoAcesso: 0 }

function armazemFalso() {
  const itens = new Map<string, string>()
  return {
    getItem: (c: string) => itens.get(c) ?? null,
    setItem: (c: string, v: string) => void itens.set(c, v),
    removeItem: (c: string) => void itens.delete(c),
  }
}

/** Faz de conta que é o Supabase e anota o que foi pedido. */
function bancoFalso(status = 200, resposta: unknown = null) {
  const pedidos: { url: string; cabecalhos: Record<string, string>; corpo: unknown }[] = []
  const buscar = (async (url: string, opcoes: RequestInit) => {
    pedidos.push({ url, cabecalhos: opcoes.headers as Record<string, string>, corpo: JSON.parse(opcoes.body as string) })
    return new Response(JSON.stringify(resposta), { status })
  }) as typeof fetch
  return { pedidos, buscar }
}

test('nome e e-mail seguem as regras do banco', () => {
  assert.equal(limparNome('  =Maria   Teste '), 'Maria Teste')
  assert.equal(nomeValido('A'), false)
  assert.equal(nomeValido('@=+'), false)
  assert.equal(emailValido(' Maria@Exemplo.com '), true)
  assert.equal(emailValido('maria@exemplo'), false)
  assert.equal(emailValido('=cmd@exemplo.com'), false)
})

test('o primeiro acesso cadastra só com a chave publicável', async () => {
  const armazem = armazemFalso()
  const { pedidos, buscar } = bancoFalso()
  salvarPessoa(maria, armazem)
  await registrarAcesso(banco, maria, { agora: INTERVALO_ACESSO, armazem, buscar })
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/rest/v1/rpc/registrar_acesso')
  assert.equal(pedidos[0].cabecalhos.apikey, banco.chave)
  assert.equal(pedidos[0].cabecalhos.Authorization, undefined)
  assert.deepEqual(pedidos[0].corpo, { p_nome: maria.nome, p_email: maria.email })
})

test('recarregar logo depois não conta; meia hora depois conta outro acesso', async () => {
  const armazem = armazemFalso()
  const { pedidos, buscar } = bancoFalso()
  const inicio = 10 * INTERVALO_ACESSO
  await registrarAcesso(banco, maria, { agora: inicio, armazem, buscar })
  await registrarAcesso(banco, maria, { agora: inicio + 60_000, armazem, buscar })
  assert.equal(pedidos.length, 1)
  await registrarAcesso(banco, maria, { agora: inicio + INTERVALO_ACESSO, armazem, buscar })
  assert.equal(pedidos.length, 2)
})

test('sem conexão com o banco, o acesso fica para a próxima vez', async () => {
  const armazem = armazemFalso()
  salvarPessoa(maria, armazem)
  await assert.rejects(registrarAcesso(banco, maria, { agora: INTERVALO_ACESSO, armazem, buscar: bancoFalso(503).buscar }))
  assert.equal(lerPessoa(armazem)?.ultimoAcesso, 0)
})

test('quem sai enquanto o pedido falha não volta a ficar cadastrado', async () => {
  const armazem = armazemFalso()
  salvarPessoa(maria, armazem)
  const saindo = (async () => {
    salvarPessoa(null, armazem)
    return new Response('{}', { status: 503 })
  }) as typeof fetch
  await assert.rejects(registrarAcesso(banco, maria, { agora: INTERVALO_ACESSO, armazem, buscar: saindo }))
  assert.equal(lerPessoa(armazem), null)
})

test('cadastro guardado estragado é ignorado', () => {
  const armazem = armazemFalso()
  armazem.setItem('sismobilidade:pessoa', '{"nome":')
  assert.equal(lerPessoa(armazem), null)
})

const resposta = { access_token: 'token-de-teste', refresh_token: 'renovar-1', expires_in: 3600, user: { id: 'u1', email: 'adm@exemplo.com' } }
const sessaoGuardada = { token: 'velho', renovacao: 'renovar-1', expira: 1_000_000, usuario: 'u1', email: 'adm@exemplo.com' }

test('entrar com e-mail e senha guarda quem entrou e como renovar', async () => {
  const { pedidos, buscar } = bancoFalso(200, resposta)
  const antes = Date.now()
  const sessao = await entrar(banco, ' Adm@Exemplo.com ', 'senha-de-teste', buscar)
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/auth/v1/token?grant_type=password')
  assert.deepEqual(pedidos[0].corpo, { email: 'adm@exemplo.com', password: 'senha-de-teste' })
  assert.deepEqual([sessao.token, sessao.renovacao, sessao.usuario, sessao.email], ['token-de-teste', 'renovar-1', 'u1', 'adm@exemplo.com'])
  assert.ok(sessao.expira >= antes + 3_600_000)
  await assert.rejects(entrar(banco, 'adm@exemplo.com', 'errada', bancoFalso(400).buscar), /não conferem/)
})

test('o painel vai com o login, e o banco decide quem é administrador', async () => {
  const painel = { pessoas: 1, acessos: 2, hoje: 1, semana: 2, lista: [] }
  const { pedidos, buscar } = bancoFalso(200, painel)
  assert.deepEqual(await lerPainel(banco, 'token-de-teste', buscar), painel)
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/rest/v1/rpc/painel')
  assert.equal(pedidos[0].cabecalhos.Authorization, 'Bearer token-de-teste')
  assert.equal(pedidos[0].cabecalhos.apikey, banco.chave)
  await assert.rejects(lerPainel(banco, 'x', bancoFalso(403).buscar), /não é administrador/)
  await assert.rejects(lerPainel(banco, 'x', bancoFalso(401).buscar), /Entre de novo/)
})

test('erro de digitação no fim do e-mail é corrigido', () => {
  assert.equal(limparEmail(' Maria@Gamil.com '), 'maria@gmail.com')
  assert.equal(limparEmail('maria@hotmial.com'), 'maria@hotmail.com')
  assert.equal(limparEmail('maria@empresa.com.br'), 'maria@empresa.com.br')
})

test('quando o login não passa, o app diz o que falta', async () => {
  const supabase = (painel: number, corpo = '{}') =>
    (async (url: string) => new Response(corpo, { status: url.includes('/rpc/painel') ? painel : 400 })) as typeof fetch
  await assert.rejects(entrar(banco, 'adm@exemplo.com', 'x', supabase(404)), /Banco não preparado/)
  await assert.rejects(entrar(banco, 'adm@exemplo.com', 'x', supabase(401, '{"error_code":"email_not_confirmed"}')), /sem confirmação/)
  await assert.rejects(entrar(banco, 'adm@exemplo.com', 'x', supabase(401)), /não conferem/)
  await assert.rejects(lerPainel(banco, 'x', bancoFalso(404).buscar), /Banco não preparado/)
})

test('o login fica no aparelho até sair', () => {
  const armazem = armazemFalso()
  salvarSessao(sessaoGuardada, armazem)
  assert.equal(lerSessao(armazem)?.usuario, 'u1')
  salvarSessao(null, armazem)
  assert.equal(lerSessao(armazem), null)
})

test('a sessão é renovada só perto de vencer', async () => {
  const armazem = armazemFalso()
  salvarSessao(sessaoGuardada, armazem)
  const { pedidos, buscar } = bancoFalso(200, { ...resposta, access_token: 'novo', refresh_token: 'renovar-2' })
  assert.equal((await sessaoEmDia(banco, { armazem, buscar, agora: 900_000 })).token, 'velho')
  assert.equal(pedidos.length, 0)
  const [a, b] = await Promise.all([1, 2].map(() => sessaoEmDia(banco, { armazem, buscar, agora: 990_000 })))
  assert.equal(pedidos.length, 1, 'duas chamadas juntas renovam uma vez')
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/auth/v1/token?grant_type=refresh_token')
  assert.deepEqual(pedidos[0].corpo, { refresh_token: 'renovar-1' })
  assert.deepEqual([a.token, b.token, lerSessao(armazem)?.renovacao], ['novo', 'novo', 'renovar-2'])
})

test('sessão recusada pede para entrar de novo; sem conexão, continua guardada', async () => {
  const armazem = armazemFalso()
  salvarSessao(sessaoGuardada, armazem)
  await assert.rejects(sessaoEmDia(banco, { armazem, buscar: bancoFalso(503).buscar, agora: 2_000_000 }))
  assert.equal(lerSessao(armazem)?.renovacao, 'renovar-1')
  await assert.rejects(sessaoEmDia(banco, { armazem, buscar: bancoFalso(400).buscar, agora: 2_000_000 }), /Entre de novo/)
  assert.equal(lerSessao(armazem), null)
})

test('sair avisa o banco só sobre este aparelho', async () => {
  const { pedidos, buscar } = bancoFalso()
  await encerrar(banco, sessaoGuardada, buscar)
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/auth/v1/logout?scope=local')
  assert.equal(pedidos[0].cabecalhos.Authorization, 'Bearer velho')
})
