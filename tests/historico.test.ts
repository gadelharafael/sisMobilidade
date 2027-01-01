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
const { salvarPessoa } = await import('../src/lib/cadastro.ts')
const { juntar, paraConta, sincronizar, textoDaSituacao } = await import('../src/lib/historico.ts')

const banco = { url: 'https://exemplo.supabase.co', chave: 'sb_publishable_teste' }
const EMAIL = 'teste@exemplo.com'
const VAZIO: Dados = { testes: [], treinos: [], dores: [], raiox: [], sensores: [], triagem: null, voz: true, personal: true, perfil: null }

const treino = (id: string, data: string) => ({ id, data: `2026-12-${data}T10:00:00.000Z`, exercicio: id, detalhe: '15 min' })
const perfil = (peso: number, em?: string) => ({ idade: 30, peso, altura: 170, em })
const ids = (d: { treinos: { id: string }[] }) => d.treinos.map((t) => t.id)
const pessoa = (guardar?: boolean, email = EMAIL) => salvarPessoa({ nome: 'Pessoa Teste', email, ultimoAcesso: 0, guardar })

/** O banco de mentira: guarda o que recebe e devolve com os campos em outra ordem, como o de verdade. */
function bancoFalso(dados: object | null = null, falhaAoLer = 0) {
  const banco = { dados, envios: 0, pedidos: [] as string[] }
  const buscar = (async (url: string, opcoes: RequestInit) => {
    // Sem senha: só a chave pública vai no pedido.
    assert.equal('Authorization' in (opcoes.headers as Record<string, string>), false)
    const corpo = JSON.parse(opcoes.body as string) as { p_email: string; p_dados?: object }
    banco.pedidos.push(corpo.p_email)
    if (url.endsWith('/rpc/ler_historico_email')) {
      if (falhaAoLer) return new Response('{}', { status: falhaAoLer })
      const invertido = banco.dados && Object.fromEntries(Object.entries(banco.dados).reverse())
      return Response.json({ dados: invertido })
    }
    assert.ok(url.endsWith('/rpc/guardar_historico_email'))
    banco.envios++
    banco.dados = corpo.p_dados!
    return new Response(null, { status: 204 })
  }) as typeof fetch
  return { conta: banco, buscar }
}

beforeEach(() => {
  guardado.clear()
  atualizar(() => ({ ...VAZIO }))
  pessoa(true)
})

test('juntar soma os dois lados, sem repetir e na ordem do tempo', () => {
  const aqui = { ...VAZIO, treinos: [treino('celular', '02'), treino('os-dois', '03')] }
  const soma = juntar(aqui, { treinos: [treino('pc', '01'), treino('os-dois', '03')] })
  assert.deepEqual(ids(soma), ['pc', 'celular', 'os-dois'])
})

test('e-mail sem nada guardado não apaga o que está no aparelho', () => {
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
  assert.equal(juntar({ ...VAZIO, perfil: perfil(80) }, { perfil: perfil(85) }).perfil?.peso, 85, 'sem data dos dois lados, vale o do e-mail')
  assert.equal(juntar(aqui, {}).voz, false)
  assert.equal('voz' in paraConta(aqui), false)
})

test('a escolha da série do mês vai e volta, e vale a mais nova', () => {
  const escolha = (minutos: 15 | 30 | 45, em: string) => ({ objetivo: 'forca' as const, dias: 5 as const, minutos, local: 'casa' as const, em })
  const aqui = { ...VAZIO, preferencias: escolha(15, '2026-12-02') }
  assert.equal(juntar(aqui, { preferencias: escolha(45, '2026-12-03') }).preferencias?.minutos, 45)
  assert.equal(juntar(aqui, { preferencias: escolha(45, '2026-12-01') }).preferencias?.minutos, 15)
  assert.equal(juntar(aqui, {}).preferencias?.minutos, 15)
  assert.equal(juntar(VAZIO, { preferencias: escolha(30, '2026-12-01') }).preferencias?.minutos, 30)
  assert.equal(juntar(VAZIO, {}).preferencias, undefined)
  assert.equal(paraConta(aqui).preferencias?.minutos, 15)
})

test('o treino trocado vale nos outros aparelhos: em cada dia, a troca mais nova', () => {
  const troca = (n: number, em: string) => ({ n, em })
  const aqui = { ...VAZIO, trocas: { '2027-01-04': troca(1, '2027-01-04T10:00:00.000Z'), '2027-01-05': troca(2, '2027-01-05T10:00:00.000Z') } }
  const conta = { trocas: { '2027-01-04': troca(0, '2027-01-04T11:00:00.000Z'), '2027-01-06': troca(1, '2027-01-06T10:00:00.000Z') } }
  assert.deepEqual(juntar(aqui, conta).trocas, {
    '2027-01-04': troca(0, '2027-01-04T11:00:00.000Z'),
    '2027-01-05': troca(2, '2027-01-05T10:00:00.000Z'),
    '2027-01-06': troca(1, '2027-01-06T10:00:00.000Z'),
  })
  assert.equal(juntar(VAZIO, {}).trocas, undefined)
  // O que é de antes de um "apagar" não volta.
  assert.equal(juntar(aqui, { apagadoEm: '2027-01-06T00:00:00.000Z' }).trocas, undefined)
  assert.deepEqual(paraConta(aqui).trocas, aqui.trocas)
})

test('quem aceita manda o histórico, sem o percurso no mapa', async () => {
  const percurso = { ...treino('corrida', '01'), trajeto: { pontos: [[-15.8, -47.9]] } } as unknown as Dados['treinos'][number]
  atualizar((d) => ({ ...d, treinos: [percurso], perfil: perfil(80) }))
  const { conta, buscar } = bancoFalso()
  assert.equal((await sincronizar(banco, EMAIL, buscar)).salvo, true)
  assert.deepEqual(ids(conta.dados as Dados), ['corrida'])
  assert.equal('trajeto' in (conta.dados as Dados).treinos[0], false)
  assert.ok('trajeto' in lerDados().treinos[0], 'no aparelho o percurso continua')
  assert.deepEqual(conta.pedidos, [EMAIL, EMAIL])
  assert.equal(lerDados().conta, EMAIL)
  // O que veio sem percurso não apaga o que o aparelho tem, nem é reenviado.
  await sincronizar(banco, EMAIL, buscar)
  assert.ok('trajeto' in lerDados().treinos[0])
  assert.equal(conta.envios, 1)
})

test('sem resposta ou com recusa, nada sai do aparelho', async () => {
  for (const guardar of [undefined, false]) {
    pessoa(guardar)
    atualizar(() => ({ ...VAZIO, treinos: [treino('a', '01')] }))
    const { conta, buscar } = bancoFalso()
    assert.equal((await sincronizar(banco, EMAIL, buscar)).salvo, false)
    assert.equal(conta.envios, 0)
  }
})

test('o aparelho novo recebe o histórico só de entrar com o e-mail', async () => {
  pessoa(undefined)
  const { conta, buscar } = bancoFalso({ ...paraConta(VAZIO), treinos: [treino('do-celular', '01')], perfil: perfil(80) })
  assert.equal((await sincronizar(banco, EMAIL, buscar)).salvo, true)
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular'])
  assert.equal(lerDados().perfil?.peso, 80)
  assert.equal(conta.envios, 0)
})

test('quem recusou neste aparelho não envia nem recebe, mesmo com o e-mail em uso', async () => {
  pessoa(false)
  atualizar((d) => ({ ...d, treinos: [treino('daqui', '01')] }))
  const { conta, buscar } = bancoFalso({ ...paraConta(VAZIO), treinos: [treino('de-la', '02')] })
  assert.equal((await sincronizar(banco, EMAIL, buscar)).salvo, false)
  assert.deepEqual(ids(lerDados()), ['daqui'])
  assert.equal(conta.envios, 0)
})

test('o que cada aparelho fez chega ao outro', async () => {
  const { conta, buscar } = bancoFalso()
  atualizar((d) => ({ ...d, treinos: [treino('do-celular', '01')] }))
  await sincronizar(banco, EMAIL, buscar)
  const celular = lerDados()
  atualizar(() => ({ ...VAZIO, treinos: [treino('do-pc', '02')] }))
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular', 'do-pc'])
  atualizar(() => celular)
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), ['do-celular', 'do-pc'])
  assert.equal(conta.envios, 2)
})

test('sem conseguir ler o e-mail, nada é enviado nem muda', async () => {
  atualizar((d) => ({ ...d, treinos: [treino('a', '01')] }))
  const antes = lerDados()
  for (const status of [404, 500]) {
    const { conta, buscar } = bancoFalso({ treinos: [] }, status)
    await assert.rejects(sincronizar(banco, EMAIL, buscar), status === 404 ? /rodar o SQL/ : /salvar agora/)
    assert.equal(conta.envios, 0)
  }
  assert.equal(lerDados(), antes)
})

test('trocar de e-mail enquanto espera a resposta não mistura nada', async () => {
  const { conta, buscar } = bancoFalso({ ...paraConta(VAZIO), treinos: [treino('de-quem-saiu', '01')] })
  const volta = sincronizar(banco, EMAIL, buscar)
  pessoa(true, 'outra@exemplo.com')
  assert.equal((await volta).salvo, false)
  assert.deepEqual(ids(lerDados()), [])
  assert.equal(conta.envios, 0)
})

test('apagar guardando no e-mail apaga lá; só no aparelho, os registros voltam', async () => {
  const { conta, buscar } = bancoFalso()
  atualizar((d) => ({ ...d, treinos: [treino('a', '01')] }))
  await sincronizar(banco, EMAIL, buscar)
  apagarTudo()
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), ['a'])
  apagarTudo(true)
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), [])
  assert.deepEqual(ids(conta.dados as Dados), [])
})

test('um "apagar" de antes de o aparelho ter dono não atinge o e-mail', async () => {
  const { conta, buscar } = bancoFalso({ ...paraConta(VAZIO), treinos: [treino('guardado', '01')] })
  apagarTudo(true)
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(ids(lerDados()), ['guardado'])
  assert.equal(conta.envios, 0)
})

test('os dados de um e-mail não entram no outro', () => {
  atualizar((d) => ({ ...d, treinos: [treino('de-a', '01')] }))
  ligarConta('a@exemplo.com')
  ligarConta('b@exemplo.com')
  assert.deepEqual(ids(lerDados()), [])
  atualizar((d) => ({ ...d, treinos: [treino('de-b', '02')] }))
  ligarConta('a@exemplo.com')
  assert.deepEqual(ids(lerDados()), ['de-a'])
  ligarConta('b@exemplo.com')
  assert.deepEqual(ids(lerDados()), ['de-b'])
})

test('o que a versão com senha marcou continua sendo de quem está no aparelho', () => {
  atualizar((d) => ({ ...d, conta: 'codigo-da-conta', treinos: [treino('a', '01')] }))
  ligarConta(EMAIL)
  assert.deepEqual(ids(lerDados()), ['a'])
  assert.equal(lerDados().conta, EMAIL)
})

test('as medidas do sensor também vão e voltam pelo e-mail, e somem ao apagar', async () => {
  const medida = { id: 's1', data: '2026-12-01T10:00:00.000Z', tipo: 'inclinacao' as const, direita: 28, esquerda: 36 }
  atualizar((d) => ({ ...d, sensores: [medida] }))
  const { conta, buscar } = bancoFalso()
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual((conta.dados as Dados).sensores, [medida])
  atualizar(() => ({ ...VAZIO }))
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(lerDados().sensores, [medida])
  apagarTudo(true)
  await sincronizar(banco, EMAIL, buscar)
  assert.deepEqual(lerDados().sensores, [])
  assert.deepEqual((conta.dados as Dados).sensores, [])
})

test('a situação cabe em uma linha e diz onde está', () => {
  assert.equal(textoDaSituacao({ estado: 'salvo' }), 'Histórico salvo no seu e-mail')
  assert.equal(textoDaSituacao({ estado: 'local' }), 'Salvo só neste aparelho')
  assert.equal(textoDaSituacao({ estado: 'falhou', motivo: 'Sem conexão' }), 'Sem conexão: salvo só neste aparelho')
  assert.equal(textoDaSituacao({ estado: 'falhou', motivo: 'Falta rodar o SQL do histórico' }), 'Falta rodar o SQL do histórico')
})
