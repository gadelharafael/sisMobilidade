// Histórico guardado pelo e-mail: o aparelho e o e-mail ficam com a soma dos dois.
// Sem senha, então só é enviado o que a pessoa aceitou guardar; os percursos no mapa nunca vão.
import { useSyncExternalStore } from 'react'
import { soTrajetosRecentes } from '../analise/percurso.ts'
import { assinarDados, atualizar, lerDados, ligarConta, type Dados } from './armazenamento.ts'
import { guardarHistorico, lerHistorico, lerPessoa, type Banco } from './cadastro.ts'

/** O que vai para o e-mail. Voz e personal são preferências de cada aparelho. */
export type Historico = Pick<Dados, 'testes' | 'treinos' | 'dores' | 'raiox' | 'sensores' | 'triagem' | 'perfil' | 'preferencias' | 'trocas' | 'apagadoEm'>

export const paraConta = ({ testes, treinos, dores, raiox, sensores, triagem, perfil, preferencias, trocas, apagadoEm }: Dados): Historico => ({
  testes,
  // O percurso mostraria onde a pessoa mora a quem digitasse o e-mail dela.
  treinos: treinos.map(({ trajeto: _, ...resto }) => resto),
  dores,
  raiox,
  sensores,
  triagem,
  perfil,
  preferencias,
  trocas,
  apagadoEm,
})

const unir = <T extends { id: string; data: string }>(aqui: T[], conta: T[] | undefined, apagadoEm = '') =>
  [...new Map([...(conta ?? []), ...aqui].map((r) => [r.id, r])).values()]
    .filter((r) => r.data > apagadoEm)
    .sort((a, b) => a.data.localeCompare(b.data))

// No empate (dados antigos, sem data) vale o do e-mail: senão cada aparelho regravaria o seu.
const maisNovo = <T>(aqui: T | null, conta: T | null | undefined, quando: (x: T) => string) =>
  conta && (!aqui || quando(conta) >= quando(aqui)) ? conta : aqui

/** Em cada dia vale a troca mais nova; o que é de antes de um "apagar" não volta. */
function juntarTrocas(aqui: Dados['trocas'], conta: Dados['trocas'], apagadoEm = '') {
  // Só as 30 datas mais recentes: trocas antigas não servem mais para nada.
  const dias = [...new Set([...Object.keys(aqui ?? {}), ...Object.keys(conta ?? {})])].sort().slice(-30)
  const juntas = dias.flatMap((dia) => {
    const troca = maisNovo(aqui?.[dia] ?? null, conta?.[dia], (t) => t.em)
    return troca && troca.em > apagadoEm ? [[dia, troca] as const] : []
  })
  return juntas.length ? Object.fromEntries(juntas) : undefined
}

export function juntar(aqui: Dados, conta?: Partial<Historico> | null): Dados {
  const apagadoEm = [aqui.apagadoEm, conta?.apagadoEm].filter(Boolean).sort().at(-1)
  return {
    ...aqui,
    apagadoEm,
    testes: unir(aqui.testes, conta?.testes, apagadoEm),
    treinos: soTrajetosRecentes(unir(aqui.treinos, conta?.treinos, apagadoEm)),
    dores: unir(aqui.dores, conta?.dores, apagadoEm),
    raiox: unir(aqui.raiox, conta?.raiox, apagadoEm),
    sensores: unir(aqui.sensores, conta?.sensores, apagadoEm),
    triagem: maisNovo(aqui.triagem, conta?.triagem, (t) => t.data),
    perfil: maisNovo(aqui.perfil, conta?.perfil, (p) => p.em ?? ''),
    preferencias: maisNovo(aqui.preferencias ?? null, conta?.preferencias, (p) => p.em ?? '') ?? undefined,
    trocas: juntarTrocas(aqui.trocas, conta?.trocas, apagadoEm),
  }
}

/** O mesmo conteúdo dá o mesmo texto, em qualquer ordem de campos (o banco reordena). */
const assinatura = (valor: unknown) =>
  JSON.stringify(valor, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  )

/**
 * Uma volta: traz o que o e-mail tem, soma com o aparelho e devolve a soma. Sem ler, nada é
 * enviado. Só guarda quem aceitou, aqui ou em outro aparelho, e nunca quem recusou neste.
 */
export async function sincronizar(banco: Banco, email: string, buscar: typeof fetch = fetch) {
  const dados = (await lerHistorico(banco, email, buscar)) as Partial<Historico> | null
  const pessoa = lerPessoa()
  // Saiu ou trocou de e-mail enquanto esperava, ou não é para guardar: não mexe em nada.
  if (pessoa?.email !== email || pessoa.guardar === false || (!dados && !pessoa.guardar)) {
    return { salvo: false, enviado: assinatura(paraConta(lerDados())) }
  }
  ligarConta(email)
  if (assinatura(juntar(lerDados(), dados)) !== assinatura(lerDados())) atualizar((d) => juntar(d, dados))
  const envio = paraConta(lerDados())
  if (assinatura(envio) !== assinatura(dados)) await guardarHistorico(banco, email, envio, buscar)
  return { salvo: true, enviado: assinatura(envio) }
}

export type Situacao = { estado: 'parado' | 'enviando' | 'salvo' | 'local' | 'falhou'; motivo?: string }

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

/** Se o que se apaga ou informa aqui também vale no e-mail. */
export const noEmail = ({ estado }: Situacao) => estado === 'salvo' || lerPessoa()?.guardar === true

/** Uma linha para a tela. */
export function textoDaSituacao({ estado, motivo }: Situacao) {
  if (estado === 'salvo') return 'Histórico salvo no seu e-mail'
  if (estado === 'local') return 'Salvo só neste aparelho'
  if (estado !== 'falhou') return 'Sincronizando…'
  return motivo === 'Sem conexão' ? 'Sem conexão: salvo só neste aparelho' : motivo
}

/**
 * Enquanto a pessoa estiver no app: confere ao entrar, ao sair e voltar, ao abrir a Evolução, quando
 * a internet volta e dois segundos depois de cada registro novo. Devolve como desligar.
 */
export function manterNoEmail(banco: Banco, email: string) {
  // Os dados deste aparelho passam a ser deste e-mail; os de outro ficam à parte.
  ligarConta(email)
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
      // Quem já viu o resultado não precisa de "Sincronizando" a cada volta.
      if (situacao.estado === 'parado' || situacao.estado === 'falhou') mudarSituacao({ estado: 'enviando' })
      try {
        const volta = await sincronizar(banco, email)
        if (!ligado) break
        enviado = volta.enviado
        // O que a própria volta mudou no aparelho não pede outra.
        if (jaFoi()) clearTimeout(espera)
        mudarSituacao({ estado: volta.salvo ? 'salvo' : 'local' })
      } catch (erro) {
        if (!ligado) break
        const { name, message } = erro as Error
        mudarSituacao({ estado: 'falhou', motivo: name === 'TypeError' || name === 'TimeoutError' ? 'Sem conexão' : message })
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
