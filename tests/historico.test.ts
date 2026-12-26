import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Dados } from '../src/lib/armazenamento.ts'

// O armazenamento do navegador, de mentira, antes de o app ser carregado.
const guardado = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (c: string) => guardado.get(c) ?? null,
    setItem: (c: string, v: string) => void guardado.set(c, v),
    removeItem: (c: string) => void guardado.delete(c),
  },
})

const { apagarTudo, atualizar, lerDados, ligarConta } = await import('../src/lib/armazenamento.ts')
const { salvarSessao } = await import('../src/lib/cadastro.ts')
const { juntar, paraConta, sincronizar, textoDaSituacao } = await import('../src/lib/historico.ts')

const banco = { url: 'https://exemplo.supabase.co', chave: 'sb_publishable_teste' }
const sessao = { token: 'token', renovacao: 'renovar', expira: Date.now() + 3_600_000, usuario: 'u1', email: 'teste@exemplo.com' }
const VAZIO: Dados = { testes: [], treinos: [], dores: [], raiox: [], triagem: null, voz: true, personal: true, perfil: null }

const treino = (id: string, data: string) => ({ id, data: `2026-12-${data}T10:00:00.000Z`, exercicio: id, detalhe: '15 min' })
const perfil = (peso: number, em?: string) => ({ idade: 30, peso, altura: 170, em })
const ids = (d: { treinos: { id: string }[] }) => d.treinos.map((t) => t.id)

/** A conta de mentira: guarda o que recebe e devolve com os campos em outra ordem, como o banco. */
function contaFalsa(dados: object | null = null, falhaAoLer = 0) {
  const conta = { dados, envios: 0 }
  const buscar = (async (url: string, opcoes: RequestInit) => {
    assert.equal((opcoes.headers as Record<string, string>).Authorization, 'Bearer token')
    if (url.endsWith('/rpc/ler_historico')) {
      if (falhaAoLer) return new Response('{}', { status: falhaAoLer })
      const invertido = conta.dados && Object.fromEntries(Object.entries(conta.dados).reverse())
      return Response.json({ nome: 'Pessoa Teste', dados: invertido })
    }
    assert.ok(url.endsWith('/rpc/guardar_historico'))
    conta.envios++
    conta.dados = JSON.parse(opcoes.body as string).p_dados
    return new Response(null, { status: 204 })
  }) as typeof fetch
  return { conta, buscar }
}

beforeEach(() => {
  guardado.clear()
  atualizar(() => ({ ...VAZIO }))
  salvarSessao(sessao)
})

test('juntar soma os dois lados, sem repetir e na ordem do tempo', () => {
  const aqui = { ...VAZIO, treinos: [treino('celular', '02'), treino('os-dois', '03')] }
  const soma = juntar(aqui, { treinos: [treino('pc', '01'), treino('os-dois', '03')] })
  assert.deepEqual(ids(soma), ['pc', 'celular', 'os-dois'])
})

test('conta vazia não apaga o que está no aparelho', () => {
  const aqui = { ...VAZIO, treinos: [treino('a', '01')], perfil: perfil(80) }
  for (const conta of [null, undefined, {}, { treinos: [], perfil: null, triagem: null }]) {
    const soma = juntar(aqui, conta)
    assert.deepEqual(ids(soma), ['a'])
    assert.equal(soma.perfil?.peso, 80)
  }
})

test('o que foi apagado não volta; o que veio depois fica', () => {
  const aqui = { ...VAZIO, treinos: [treino('antigo', '01'), treino('novo', '05')] }
  const soma = juntar(aqui, { treinos: [treino('antigo-da-conta', '02')], apagadoEm: '2026-12-03T00:00:00.000Z' })
  assert.deepEqual(ids(soma), ['novo'])
  assert.equal(soma.apagadoEm, '2026-12-03T00:00:00.000Z')
})

test('entre dois aparelhos valem os dados do corpo mais novos; voz e personal são de cada um', () => {
  const aqui = { ...VAZIO, voz: false, perfil: perfil(80, '2026-12-01') }
  assert.equal(juntar(aqui, { perfil: perfil(85, '2026-12-02') }).perfil?.peso, 85)
  assert.equal(juntar(aqui, { perfil: perfil(85, '2026-11-30') }).perfil?.peso, 80)
  assert.equal(juntar(aqui, { perfil: perfil(85) }).perfil?.peso, 80)
  assert.equal(juntar({ ...VAZIO, perfil: perfil(80) }, { perfil: perfil(85) }).perfil?.peso, 85, 'sem data dos dois lados, vale a conta')
  assert.equal(juntar(aqui, {}).voz, false)
  assert.equal('voz' in paraConta(aqui), false)
})

test('o primeiro login no celular manda o histórico dele para a conta', async () => {
  atualizar((d) => ({ ...d, treinos: [treino('do-celular', '01')], perfil: perfil(80) }))
  const { conta, buscar } = contaFalsa()
  const volta = await sincronizar(banco, buscar)
  assert.equal(volta.nome, 'Pessoa Teste')
  assert.deepEqual(ids(conta.dados as Dados), ['do-celular'])
  assert.equal(lerDados().conta, 'u1')
})

test('o aparelho novo recebe o histórico, e nada é reenviado à toa', async () => {
  const { conta, buscar } = contaFalsa({ ...paraConta(VAZIO), treinos: [treino('do-celular', '01')], perfil: perfil(80) })
  await sincronizar(banco, buscar)
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular'])
  assert.equal(lerDados().perfil?.peso, 80)
  assert.equal(conta.envios, 0)
})

test('o que cada aparelho fez chega ao outro', async () => {
  const { conta, buscar } = contaFalsa()
  atualizar((d) => ({ ...d, treinos: [treino('do-celular', '01')] }))
  await sincronizar(banco, buscar)
  const celular = lerDados()
  atualizar(() => ({ ...VAZIO, treinos: [treino('do-pc', '02')] }))
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular', 'do-pc'])
  atualizar(() => celular)
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular', 'do-pc'])
  assert.equal(conta.envios, 2)
})

test('sem conseguir ler a conta, nada é enviado nem muda', async () => {
  atualizar((d) => ({ ...d, treinos: [treino('a', '01')] }))
  const antes = lerDados()
  for (const status of [404, 500]) {
    const { conta, buscar } = contaFalsa({ treinos: [] }, status)
    await assert.rejects(sincronizar(banco, buscar), status === 404 ? /rodar o SQL/ : /salvar agora/)
    assert.equal(conta.envios, 0)
  }
  assert.equal(lerDados(), antes)
})

test('apagar com a conta aberta apaga nela; sem login, os registros voltam dela', async () => {
  const { conta, buscar } = contaFalsa()
  atualizar((d) => ({ ...d, treinos: [treino('a', '01')] }))
  await sincronizar(banco, buscar)
  apagarTudo()
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), ['a'])
  apagarTudo(true)
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), [])
  assert.deepEqual(ids(conta.dados as Dados), [])
})

test('um "apagar" de antes do login não atinge a conta', async () => {
  const { conta, buscar } = contaFalsa({ ...paraConta(VAZIO), treinos: [treino('da-conta', '01')] })
  apagarTudo(true)
  await sincronizar(banco, buscar)
  assert.deepEqual(ids(lerDados()), ['da-conta'])
  assert.equal(conta.envios, 0)
})

test('os dados de uma conta não entram na outra', () => {
  atualizar((d) => ({ ...d, treinos: [treino('de-u1', '01')] }))
  ligarConta('u1')
  ligarConta('u2')
  assert.deepEqual(ids(lerDados()), [])
  atualizar((d) => ({ ...d, treinos: [treino('de-u2', '02')] }))
  ligarConta('u1')
  assert.deepEqual(ids(lerDados()), ['de-u1'])
  ligarConta('u2')
  assert.deepEqual(ids(lerDados()), ['de-u2'])
})

test('a situação cabe em uma linha e diz o que fazer', () => {
  assert.equal(textoDaSituacao({ estado: 'salvo' }), 'Histórico salvo na sua conta')
  assert.equal(textoDaSituacao({ estado: 'falhou', motivo: 'Sem conexão' }), 'Sem conexão: salvo só neste aparelho')
  assert.equal(textoDaSituacao({ estado: 'falhou', motivo: 'Falta rodar o SQL do histórico' }), 'Falta rodar o SQL do histórico')
})
