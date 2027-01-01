// A semana: o treino de cada dia da série do mês, o que já foi feito e o que ficou guardado nas
// semanas anteriores.
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { AvisoSilencioso } from '../componentes/AvisoSilencioso.tsx'
import { FichaAcademia } from '../componentes/FichaAcademia.tsx'
import { Icone } from '../componentes/Icone.tsx'
import { Janela } from '../componentes/Janela.tsx'
import { MontarSerie } from '../componentes/MontarSerie.tsx'
import { EscolhaDoSom } from '../componentes/Musica.tsx'
import { itemDaAcademia, PreviaBlocos } from '../componentes/PreviaBlocos.tsx'
import { falarPrevia, PreviaVideos, type ItemPrevia, type Previa } from '../componentes/PreviaVideos.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { EXERCICIOS_ACADEMIA } from '../dados/academia.ts'
import type { Ficha } from '../dados/fichas.ts'
import {
  correcoesDe,
  dataLocal,
  diasDaSemana,
  mesDaSerie,
  nomeDoMes,
  preferenciasPadrao,
  serieDoMes,
  type DiaDaSerie,
} from '../dados/plano.ts'
import type { Bloco } from '../dados/treinos.ts'
import { atualizar, trocarTreino, useDados, type TreinoSalvo } from '../lib/armazenamento.ts'
import { prepararMusica } from '../lib/musica.ts'
import { falar } from '../lib/voz.ts'
import { carregarModelo } from '../pose/modelo.ts'

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const NOMES_DOS_DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

type Sessao =
  | { tipo: 'guiado'; plano: Bloco[]; nome: string; leve: boolean; dia: string }
  | { tipo: 'ficha'; ficha: Ficha; aquecimento: Bloco[]; dia: string }

const diaMes = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const semPrefixo = (nome: string) => nome.replace(/^(Série: |Ficha )/, '')
const achar = (id: string) => EXERCICIOS_ACADEMIA.find((e) => e.id === id)!
const temaDoDia = (d: DiaDaSerie) => (d.tipo === 'ficha' ? 'academia' : d.leve ? 'yoga' : 'calistenia')

/** O treino da série daquele dia (mesmo feito em outro) e os outros treinos feitos nele. */
function feitosEm(treinos: TreinoSalvo[], chave: string) {
  return {
    daSerie: treinos.find((t) => t.planoDia === chave),
    outros: treinos.filter((t) => !t.planoDia && dataLocal(new Date(t.data)) === chave),
  }
}

export function Semana() {
  const dados = useDados()
  const { perfil, preferencias, treinos, personal } = dados
  /** 0 é esta semana; negativo, as que passaram; 1, a próxima. */
  const [semanas, setSemanas] = useState(0)
  const [aberto, setAberto] = useState<number | null>(null)
  const [previa, setPrevia] = useState<Previa | null>(null)
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [ajustando, setAjustando] = useState(false)

  const hoje = new Date()
  const hojeChave = dataLocal(hoje)
  const dias = diasDaSemana(hoje, semanas)
  const mes = mesDaSerie(dias)
  const passada = semanas < 0
  const correcoes = correcoesDe(dados)
  const trocas = dias.map((d) => dados.trocas?.[dataLocal(d)]?.n ?? 0)
  const serie = perfil && !passada ? serieDoMes(mes, perfil, preferencias ?? preferenciasPadrao(perfil), correcoes.exercicios, trocas) : null

  if (sessao?.tipo === 'ficha') {
    return <FichaAcademia ficha={sessao.ficha} aquecimento={sessao.aquecimento} iniciar planoDia={sessao.dia} aoVoltar={() => setSessao(null)} />
  }

  const linhas = dias.map((data, i) => {
    const chave = dataLocal(data)
    const { daSerie, outros } = feitosEm(treinos, chave)
    const dia = serie?.[i]
    const eHoje = chave === hojeChave
    const passou = chave < hojeChave
    if (!dia) {
      const feitos = daSerie ? [daSerie, ...outros] : outros
      const titulo = feitos.length ? semPrefixo(feitos[0].exercicio) : 'Sem treino'
      const detalhe = feitos.length ? `${feitos[0].detalhe}${feitos.length > 1 ? ` · +${feitos.length - 1}` : ''}` : '–'
      return { data, chave, titulo, detalhe, feito: feitos.length > 0, eHoje, passou }
    }
    if (daSerie) {
      const quando = new Date(daSerie.data)
      const detalhe = dataLocal(quando) === chave ? `Feito · ${daSerie.detalhe}` : `Feito em ${diaMes(quando)}`
      return { data, chave, titulo: semPrefixo(daSerie.exercicio), detalhe, feito: true, eHoje, passou }
    }
    const detalhe = eHoje
      ? `Hoje · ${dia.minutos} min`
      : !passou
        ? `${dia.minutos} min`
        : outros.length
          ? `Fez ${semPrefixo(outros[0].exercicio)}`
          : dia.leve
            ? 'Descanso'
            : 'Não feito'
    return { data, chave, titulo: dia.nome, detalhe, feito: false, eHoje, passou }
  })

  const doTreino = serie?.filter((d) => !d.leve).length ?? 0
  const cumpridos = serie ? serie.filter((d, i) => !d.leve && linhas[i].feito).length : 0
  const resumo = serie
    ? `Série de ${nomeDoMes(mes)} · ${cumpridos} de ${doTreino} feitos`
    : `${treinos.filter((t) => linhas.some((l) => l.chave === (t.planoDia ?? dataLocal(new Date(t.data))))).length} treinos feitos`
  const temAntes = treinos.some((t) => (t.planoDia ?? dataLocal(new Date(t.data))) < linhas[0].chave)

  const ver = (titulo: string, itens: ItemPrevia[], inicio?: number) => {
    if (inicio !== undefined) falarPrevia(itens[inicio])
    setPrevia({ titulo, itens, inicio })
  }

  const comecar = (dia: DiaDaSerie, chave: string) => {
    // Adianta o download do modelo da câmera; o treino é narrado, e falar no toque libera o iPhone.
    if (personal) carregarModelo().catch(() => {})
    prepararMusica(temaDoDia(dia))
    atualizar((d) => ({ ...d, voz: true }))
    // A janela do dia cala a voz ao fechar: fecha antes, para a fala do toque sair.
    flushSync(() => setAberto(null))
    if (dia.tipo === 'ficha') {
      falar('Vamos aquecer.')
      setSessao({ tipo: 'ficha', ficha: dia.ficha, aquecimento: dia.aquecimento, dia: chave })
    } else {
      falar(dia.leve ? 'Preparando a sessão.' : 'Preparando o treino.')
      setSessao({ tipo: 'guiado', plano: dia.plano, nome: `Série: ${dia.nome}`, leve: dia.leve, dia: chave })
    }
  }

  const escolhido = aberto === null ? null : serie?.[aberto]
  // O que já foi feito não se troca.
  const podeTrocar = aberto !== null && !linhas[aberto].feito
  const trocar = () => aberto !== null && trocarTreino(linhas[aberto].chave, trocas[aberto] + 1)
  const botaoTrocar = podeTrocar ? (
    <button className="botao" onClick={trocar}>
      <Icone nome="swap_horiz" /> Trocar treino
    </button>
  ) : null

  return (
    <div className="tela-area tela-semana">
      <header className="titulo-pagina titulo-inicio">
        <h2>Sua semana</h2>
        <button className="chip chip--perfil" onClick={() => setAjustando(true)}>
          <Icone nome="tune" tamanho={14} />
          <span>Ajustar</span>
        </button>
      </header>

      <div className="navega-semana">
        <button className="botao-icone" onClick={() => setSemanas(semanas - 1)} disabled={!temAntes} aria-label="Semana anterior">
          <Icone nome="chevron_left" />
        </button>
        <p>
          <b>
            {diaMes(dias[0])} a {diaMes(dias[6])}
          </b>
          <small>{resumo}</small>
        </p>
        <button className="botao-icone" onClick={() => setSemanas(semanas + 1)} disabled={semanas >= 1} aria-label="Próxima semana">
          <Icone nome="chevron_right" />
        </button>
      </div>

      {!perfil && !passada ? (
        <div className="cartao sem-perfil">
          <p>Informe seus dados para montar</p>
          <button className="botao botao--principal" onClick={() => setAjustando(true)}>
            <Icone nome="calendar_month" /> Montar meu treino
          </button>
        </div>
      ) : (
        <ul className="dias">
          {linhas.map((l, i) => (
            <li key={l.chave}>
              <button
                className={['cartao dia', l.eHoje ? 'dia--hoje' : '', l.feito ? 'dia--feito' : l.passou ? 'dia--passou' : ''].join(' ')}
                onClick={() => setAberto(i)}
                disabled={passada}
              >
                <span className="dia-data">
                  <b>{DIAS[i]}</b>
                  <small>{l.data.getDate()}</small>
                </span>
                <span className="dia-texto">
                  <b>{l.titulo}</b>
                  <small>{l.detalhe}</small>
                </span>
                {l.feito ? <Icone nome="check_circle" tamanho={22} /> : passada ? null : <Icone nome="chevron_right" tamanho={20} />}
              </button>
            </li>
          ))}
        </ul>
      )}

      {passada || !perfil ? null : correcoes.origem.length ? (
        <p className="nota centro">Ajustada pela avaliação: {correcoes.origem.join(', ')}</p>
      ) : (
        <a className="nota centro dica-raiox" href="#raiox">
          Faça o raio-X: a série se ajusta a você
        </a>
      )}

      {escolhido && aberto !== null ? (
        <Janela
          titulo={escolhido.nome}
          subtitulo={`${NOMES_DOS_DIAS[aberto]}, ${diaMes(dias[aberto])} · ${escolhido.minutos} min${linhas[aberto].feito ? ' · feito' : ''}`}
          aoFechar={() => setAberto(null)}
        >
          <div className="dia-aberto">
            <PreviaBlocos nomes plano={escolhido.tipo === 'blocos' ? escolhido.plano : escolhido.aquecimento} aoVer={ver} />
            {escolhido.tipo === 'ficha' ? (
              <ul className="previa-ficha">
                {escolhido.ficha.itens.map((item, n) => (
                  <li key={item.exercicio}>
                    <button onClick={() => ver(escolhido.nome, escolhido.ficha.itens.map((x) => itemDaAcademia(achar(x.exercicio))), n)}>
                      <Icone nome="play_arrow" tamanho={15} />
                      <span>{achar(item.exercicio).nome}</span>
                      <b>
                        {item.series} × {item.reps}
                      </b>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {podeTrocar && trocas[aberto] ? (
            <p className="nota centro troca-feita">
              Treino trocado ·{' '}
              <button className="link" onClick={() => trocarTreino(linhas[aberto].chave, trocas[aberto] - 1)}>
                voltar ao anterior
              </button>
            </p>
          ) : null}
          {semanas > 0 ? (
            <>
              <div className="acoes-dia">{botaoTrocar}</div>
              <p className="nota centro">Começa na segunda, {diaMes(dias[0])}</p>
            </>
          ) : (
            <>
              <div className="opcoes escolhas" role="group" aria-label="Câmera e som">
                {escolhido.tipo === 'blocos' ? (
                  <span className="par-opcoes">
                    {[true, false].map((v) => (
                      <button key={String(v)} className="chip" aria-pressed={personal === v} onClick={() => atualizar((d) => ({ ...d, personal: v }))}>
                        {v ? 'Com câmera' : 'Sem câmera'}
                      </button>
                    ))}
                  </span>
                ) : null}
                <EscolhaDoSom
                  tema={temaDoDia(escolhido)}
                  aoEscolherVoz={() => {
                    atualizar((d) => ({ ...d, voz: true }))
                    falar('A voz está funcionando. Bom treino!')
                  }}
                />
              </div>
              <AvisoSilencioso />
              <div className="acoes-dia">
                {botaoTrocar}
                <button className="botao botao--principal botao--largo botao--comecar" onClick={() => comecar(escolhido, linhas[aberto].chave)}>
                  <Icone nome="play_arrow" /> Começar · {escolhido.minutos} min
                </button>
              </div>
            </>
          )}
        </Janela>
      ) : null}

      {previa ? <PreviaVideos key={`${previa.titulo}-${previa.inicio}`} {...previa} aoFechar={() => setPrevia(null)} /> : null}
      {ajustando ? <MontarSerie aoFechar={() => setAjustando(false)} aoPronto={() => setAjustando(false)} /> : null}
      {sessao?.tipo === 'guiado' ? (
        <TreinoPlayer plano={sessao.plano} nome={sessao.nome} yoga={sessao.leve} musculo={!sessao.leve} planoDia={sessao.dia} aoFechar={() => setSessao(null)} />
      ) : null}
    </div>
  )
}
