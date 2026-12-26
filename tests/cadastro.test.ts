import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emailValido,
  INTERVALO_ACESSO,
  lerPessoa,
  limparNome,
  nomeValido,
  registrarAcesso,
  salvarPessoa,
} from '../src/lib/cadastro.ts'

const banco = { url: 'https://exemplo.supabase.co/', chave: 'sb_publishable_teste' }
const maria = { nome: 'Maria Teste', email: 'maria@exemplo.com', ultimoAcesso: 0 }

function armazemFalso() {
  const itens = new Map<string, string>()
  return { getItem: (c: string) => itens.get(c) ?? null, setItem: (c: string, v: string) => void itens.set(c, v) }
}

/** Faz de conta que é o Supabase e anota o que foi pedido. */
function bancoFalso(status = 200) {
  const pedidos: { url: string; cabecalhos: Record<string, string>; corpo: unknown }[] = []
  const buscar = (async (url: string, opcoes: RequestInit) => {
    pedidos.push({ url, cabecalhos: opcoes.headers as Record<string, string>, corpo: JSON.parse(opcoes.body as string) })
    return new Response(JSON.stringify({ pessoas: 1, acessos: 1 }), { status })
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

test('o primeiro acesso cadastra com a chave publicável', async () => {
  const armazem = armazemFalso()
  const { pedidos, buscar } = bancoFalso()
  salvarPessoa(maria, armazem)
  const contadores = await registrarAcesso(banco, maria, { agora: INTERVALO_ACESSO, armazem, buscar })
  assert.deepEqual(contadores, { pessoas: 1, acessos: 1 })
  assert.equal(pedidos[0].url, 'https://exemplo.supabase.co/rest/v1/rpc/registrar_acesso')
  assert.equal(pedidos[0].cabecalhos.apikey, banco.chave)
  assert.equal(pedidos[0].cabecalhos.Authorization, undefined)
  assert.deepEqual(pedidos[0].corpo, { p_nome: maria.nome, p_email: maria.email })
})

test('recarregar logo depois só lê os contadores; meia hora depois conta outro acesso', async () => {
  const armazem = armazemFalso()
  const { pedidos, buscar } = bancoFalso()
  const inicio = 10 * INTERVALO_ACESSO
  await registrarAcesso(banco, maria, { agora: inicio, armazem, buscar })
  await registrarAcesso(banco, maria, { agora: inicio + 60_000, armazem, buscar })
  await registrarAcesso(banco, maria, { agora: inicio + INTERVALO_ACESSO, armazem, buscar })
  assert.deepEqual(
    pedidos.map((p) => p.url.split('/rpc/')[1]),
    ['registrar_acesso', 'contadores', 'registrar_acesso'],
  )
})

test('sem conexão com o banco, o acesso fica para a próxima vez', async () => {
  const armazem = armazemFalso()
  salvarPessoa(maria, armazem)
  await assert.rejects(registrarAcesso(banco, maria, { agora: INTERVALO_ACESSO, armazem, buscar: bancoFalso(503).buscar }))
  assert.equal(lerPessoa(armazem)?.ultimoAcesso, 0)
})

test('cadastro guardado estragado é ignorado', () => {
  const armazem = armazemFalso()
  armazem.setItem('sismobilidade:pessoa', '{"nome":')
  assert.equal(lerPessoa(armazem), null)
})
