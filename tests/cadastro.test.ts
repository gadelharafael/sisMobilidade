import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emailValido,
  entrarComoAdm,
  INTERVALO_ACESSO,
  lerPainel,
  lerPessoa,
  lerSessaoAdm,
  limparEmail,
  limparNome,
  nomeValido,
  registrarAcesso,
  salvarPessoa,
  salvarSessaoAdm,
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

test('o administrador entra com e-mail e senha', async () => {
  const { pedidos, buscar } = bancoFalso(200, { access_token: 'token-de-teste', expires_in: 3600 })
  const antes = Date.now()
  const sessao = await entrarComoAdm(banco, ' Adm@Exemplo.com ', 'senha-de-teste', buscar)
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/auth/v1/token?grant_type=password')
  assert.deepEqual(pedidos[0].corpo, { email: 'adm@exemplo.com', password: 'senha-de-teste' })
  assert.equal(sessao.token, 'token-de-teste')
  assert.ok(sessao.expira >= antes + 3_600_000)
  await assert.rejects(entrarComoAdm(banco, 'adm@exemplo.com', 'errada', bancoFalso(400).buscar), /não conferem/)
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
  await assert.rejects(entrarComoAdm(banco, 'adm@exemplo.com', 'x', supabase(404)), /Banco não preparado/)
  await assert.rejects(entrarComoAdm(banco, 'adm@exemplo.com', 'x', supabase(401, '{"error_code":"email_not_confirmed"}')), /sem confirmação/)
  await assert.rejects(entrarComoAdm(banco, 'adm@exemplo.com', 'x', supabase(401)), /não conferem/)
  await assert.rejects(lerPainel(banco, 'x', bancoFalso(404).buscar), /Banco não preparado/)
})

test('o login do administrador vence e some ao sair', () => {
  const armazem = armazemFalso()
  salvarSessaoAdm({ token: 'token-de-teste', expira: 1000 }, armazem)
  assert.equal(lerSessaoAdm(armazem, 999)?.token, 'token-de-teste')
  assert.equal(lerSessaoAdm(armazem, 1000), null)
  salvarSessaoAdm(null, armazem)
  assert.equal(lerSessaoAdm(armazem, 0), null)
})
