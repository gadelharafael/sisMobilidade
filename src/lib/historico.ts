// Histórico na conta de quem entra com senha: o aparelho e a conta ficam com a soma dos dois.
// Nada some por engano: só o que foi apagado de propósito, com a conta aberta.
import { useSyncExternalStore } from 'react'
import { soTrajetosRecentes } from '../analise/percurso.ts'
import { assinarDados, atualizar, lerDados, ligarConta, type Dados } from './armazenamento.ts'
import { guardarHistorico, lerHistorico, lerSessao, SessaoEncerrada, sessaoEmDia, type Banco } from './cadastro.ts'

/** O que vai para a conta. Voz e personal são preferências de cada aparelho. */
export type Historico = Pick<Dados, 'testes' | 'treinos' | 'dores' | 'raiox' | 'triagem' | 'perfil' | 'apagadoEm'>

export const paraConta = ({ testes, treinos, dores, raiox, triagem, perfil, apagadoEm }: Dados): Historico => ({
  testes,
  treinos,
  dores,
  raiox,
  triagem,
  perfil,
  apagadoEm,
})

const unir = <T extends { id: string; data: string }>(aqui: T[], conta: T[] | undefined, apagadoEm = '') =>
  [...new Map([...(conta ?? []), ...aqui].map((r) => [r.id, r])).values()]
    .filter((r) => r.data > apagadoEm)
    .sort((a, b) => a.data.localeCompare(b.data))

// No empate (dados antigos, sem data) vale o da conta: senão cada aparelho regravaria o seu.
const maisNovo = <T>(aqui: T | null, conta: T | null | undefined, quando: (x: T) => string) =>
  conta && (!aqui || quando(conta) >= quando(aqui)) ? conta : aqui

export function juntar(aqui: Dados, conta?: Partial<Historico> | null): Dados {
  const apagadoEm = [aqui.apagadoEm, conta?.apagadoEm].filter(Boolean).sort().at(-1)
  return {
    ...aqui,
    apagadoEm,
    testes: unir(aqui.testes, conta?.testes, apagadoEm),
    treinos: soTrajetosRecentes(unir(aqui.treinos, conta?.treinos, apagadoEm)),
    dores: unir(aqui.dores, conta?.dores, apagadoEm),
    raiox: unir(aqui.raiox, conta?.raiox, apagadoEm),
    triagem: maisNovo(aqui.triagem, conta?.triagem, (t) => t.data),
    perfil: maisNovo(aqui.perfil, conta?.perfil, (p) => p.em ?? ''),
  }
}

/** O mesmo conteúdo dá o mesmo texto, em qualquer ordem de campos (o banco reordena). */
const assinatura = (valor: unknown) =>
  JSON.stringify(valor, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  )

/** Uma volta: traz o que a conta tem, soma com o aparelho e devolve a soma. Sem ler, nada é enviado. */
export async function sincronizar(banco: Banco, buscar: typeof fetch = fetch) {
  const sessao = await sessaoEmDia(banco, { buscar })
  const resposta = await lerHistorico(banco, sessao.token, buscar)
  const nome = resposta.nome
  const dados = resposta.dados as Partial<Historico> | null
  // Saiu enquanto esperava: não mexe em nada.
  if (lerSessao()?.usuario !== sessao.usuario) throw new SessaoEncerrada()
  ligarConta(sessao.usuario)
  if (assinatura(juntar(lerDados(), dados)) !== assinatura(lerDados())) atualizar((d) => juntar(d, dados))
  const envio = paraConta(lerDados())
  if (assinatura(envio) !== assinatura(dados)) await guardarHistorico(banco, sessao.token, envio, buscar)
  return { nome, enviado: assinatura(envio) }
}

export type Situacao = { estado: 'parado' | 'enviando' | 'salvo' | 'falhou'; motivo?: string }

let situacao: Situacao = { estado: 'parado' }
const ouvintes = new Set<() => void>()

function mudarSituacao(nova: Situacao) {
  situacao = nova
  ouvintes.forEach((avisar) => avisar())
}

function assinarSituacao(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

export const useSituacao = () => useSyncExternalStore(assinarSituacao, () => situacao)

/** Uma linha para a tela. */
export function textoDaSituacao({ estado, motivo }: Situacao) {
  if (estado === 'salvo') return 'Histórico salvo na sua conta'
  if (estado !== 'falhou') return 'Sincronizando…'
  return motivo === 'Sem conexão' ? 'Sem conexão: salvo só neste aparelho' : motivo
}

/**
 * Enquanto houver login: sincroniza ao entrar, ao sair e voltar ao app, ao abrir a Evolução, quando
 * a internet volta e dois segundos depois de cada registro novo. Devolve como desligar.
 */
export function manterNaConta(banco: Banco, aoSincronizar: (nome: string | null) => void, aoEncerrar: () => void) {
  let enviado = ''
  let rodando = false
  let denovo = false
  let ligado = true
  let espera: ReturnType<typeof setTimeout> | undefined
  const jaFoi = () => assinatura(paraConta(lerDados())) === enviado

  const rodar = async () => {
    clearTimeout(espera)
    if (rodando) {
      denovo = true
      return
    }
    rodando = true
    do {
      denovo = false
      mudarSituacao({ estado: 'enviando' })
      try {
        const volta = await sincronizar(banco)
        if (!ligado) break
        enviado = volta.enviado
        // O que a própria volta mudou no aparelho não pede outra.
        if (jaFoi()) clearTimeout(espera)
        mudarSituacao({ estado: 'salvo' })
        aoSincronizar(volta.nome)
      } catch (erro) {
        if (!ligado) break
        const { name, message } = erro as Error
        mudarSituacao({ estado: 'falhou', motivo: name === 'TypeError' || name === 'TimeoutError' ? 'Sem conexão' : message })
        if (erro instanceof SessaoEncerrada) aoEncerrar()
      }
    } while (denovo && ligado)
    rodando = false
  }
  const mudou = () => {
    if (jaFoi()) return
    clearTimeout(espera)
    espera = setTimeout(rodar, 2000)
  }

  // Na hora de olhar o histórico, busca o que o outro aparelho enviou.
  const aoTrocarDeTela = () => {
    if (location.hash === '#evolucao') rodar()
  }

  const pararDeOuvir = assinarDados(mudou)
  document.addEventListener('visibilitychange', rodar)
  addEventListener('online', rodar)
  addEventListener('focus', rodar)
  addEventListener('hashchange', aoTrocarDeTela)
  rodar()
  return () => {
    ligado = false
    clearTimeout(espera)
    pararDeOuvir()
    document.removeEventListener('visibilitychange', rodar)
    removeEventListener('online', rodar)
    removeEventListener('focus', rodar)
    removeEventListener('hashchange', aoTrocarDeTela)
    mudarSituacao({ estado: 'parado' })
  }
}
