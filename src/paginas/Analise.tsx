// Análise com IA: um exercício de cada vez, com o vídeo que ensina, a contagem, a correção por voz
// e a câmera avaliando ao mesmo tempo.
import { useState } from 'react'
import { Icone, type NomeIcone } from '../componentes/Icone.tsx'
import { Respiracao, type PassoDaRespiracao } from '../componentes/Respiracao.tsx'
import { falaDeEntrada, SerieAcademia } from '../componentes/SerieAcademia.tsx'
import { TecnicaCardio } from '../componentes/TecnicaCardio.tsx'
import { TreinoPlayer } from '../componentes/TreinoPlayer.tsx'
import { EXERCICIOS_ACADEMIA, GRUPOS, type ExercicioAcademia, type Grupo } from '../dados/academia.ts'
import type { Modalidade } from '../dados/cardio.ts'
import { GRUPOS_ANALISE, planoDeUm } from '../dados/gerador.ts'
import { MOVIMENTOS } from '../dados/movimentos.ts'
import type { TemaMusical } from '../dados/musicas.ts'
import { TECNICAS } from '../dados/respiracao.ts'
import { exercicio, type IdExercicio } from '../dados/treinos.ts'
import { ehIphone } from '../lib/aparelho.ts'
import { atualizar } from '../lib/armazenamento.ts'
import { prepararMusica } from '../lib/musica.ts'
import { falar } from '../lib/voz.ts'

type Lista = 'academia' | keyof typeof GRUPOS_ANALISE | 'respiracao'

type Cartao = { nome: string; sub: string; icone: NomeIcone; soIphone?: boolean } & ({ rota: string } | { lista: Lista } | { tecnica: Modalidade })

const CARTOES: Cartao[] = [
  { nome: 'Agachamento', sub: 'Joelho e tronco', icone: 'fitness_center', rota: 'agachamento' },
  { nome: 'Simetria', sub: 'Direita e esquerda', icone: 'balance', rota: 'simetria' },
  { nome: 'Teste D×E', sub: 'Só no iPhone', icone: 'mobile', rota: 'sensor', soIphone: true },
  { nome: 'Raio-X', sub: 'Postura parada', icone: 'accessibility_new', rota: 'raiox' },
  { nome: 'Academia', sub: `${EXERCICIOS_ACADEMIA.length} exercícios`, icone: 'exercise', lista: 'academia' },
  { nome: 'Calistenia', sub: 'Força', icone: 'sports_gymnastics', lista: 'calistenia' },
  { nome: 'Yoga', sub: 'Posturas', icone: 'self_improvement', lista: 'yoga' },
  { nome: 'Coluna', sub: 'Core e lombar', icone: 'orthopedics', lista: 'coluna' },
  { nome: 'Aquecimento', sub: 'Mobilidade', icone: 'directions_walk', lista: 'cardio' },
  { nome: 'Respiração', sub: 'Ombros soltos', icone: 'pulmonology', lista: 'respiracao' },
  { nome: 'Corrida', sub: 'Sua passada', icone: 'directions_run', tecnica: 'corrida' },
  { nome: 'Bike', sub: 'Sua pedalada', icone: 'directions_bike', tecnica: 'bike' },
]

type Aberto =
  | { tipo: 'exercicio'; id: IdExercicio }
  | { tipo: 'academia'; exercicio: ExercicioAcademia }
  | { tipo: 'tecnica'; modalidade: Modalidade }
  | { tipo: 'respiracao'; passos: PassoDaRespiracao[] }

/** A análise é sempre com a câmera e a voz (ou música); falar e tocar no toque libera o iPhone. */
function preparar(tema: TemaMusical, frase: string) {
  prepararMusica(tema)
  atualizar((d) => ({ ...d, voz: true, personal: true }))
  falar(frase)
}

const temaDa = (lista: Lista | null): TemaMusical => (lista === 'calistenia' || lista === 'yoga' ? lista : 'leve')

/** Usa elástico quem aparece com ele no vídeo. */
const usaElastico = (id: IdExercicio) => MOVIMENTOS[exercicio(id).movimento].desenhar(0).some((p) => p.tipo === 'elastico')

export function Analise() {
  const [lista, setLista] = useState<Lista | null>(null)
  const [grupo, setGrupo] = useState<Grupo>(GRUPOS[0].id)
  // A calistenia é grande demais para uma tela: com elástico e peso do corpo aparecem em separado.
  const [comElastico, setComElastico] = useState(true)
  const [aberto, setAberto] = useState<Aberto | null>(null)
  const fechar = () => setAberto(null)

  if (aberto?.tipo === 'academia') return <SerieAcademia key={aberto.exercicio.id} exercicio={aberto.exercicio} aoVoltar={fechar} />
  if (aberto?.tipo === 'tecnica') return <TecnicaCardio modalidade={aberto.modalidade} aoVoltar={fechar} />

  const titulo = lista ? CARTOES.find((c) => 'lista' in c && c.lista === lista)!.nome : 'Análise com IA'

  return (
    <div className="tela-analise">
      <header className={lista ? 'topo-area' : 'titulo-pagina'}>
        {lista ? (
          <button className="botao-icone" onClick={() => setLista(null)} aria-label="Voltar à análise">
            <Icone nome="arrow_back" />
          </button>
        ) : null}
        <h2>{titulo}</h2>
      </header>

      {!lista ? (
        <ul className="temas temas--analise">
          {CARTOES.map((c) => {
            const miolo = (
              <>
                <span className="selo">
                  <Icone nome={c.icone} tamanho={22} />
                </span>
                <span>
                  <b>{c.nome}</b>
                  <small>{c.sub}</small>
                </span>
              </>
            )
            return (
              <li key={c.nome}>
                {c.soIphone && !ehIphone() ? (
                  <button className="cartao tema" disabled>
                    {miolo}
                  </button>
                ) : 'rota' in c ? (
                  <a className="cartao tema" href={`#${c.rota}`}>
                    {miolo}
                  </a>
                ) : (
                  <button
                    className="cartao tema"
                    onClick={() => ('lista' in c ? setLista(c.lista) : setAberto({ tipo: 'tecnica', modalidade: c.tecnica }))}
                  >
                    {miolo}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      ) : null}

      {lista === 'academia' ? (
        <>
          <div className="grupos" role="group" aria-label="Grupo muscular">
            {GRUPOS.map((g) => (
              <button key={g.id} className="chip" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)}>
                {g.nome}
              </button>
            ))}
          </div>
          <ul className="lista-academia">
            {EXERCICIOS_ACADEMIA.filter((e) => e.grupo === grupo).map((e) => (
              <li key={e.id}>
                <button
                  className="cartao"
                  onClick={() => {
                    preparar('academia', falaDeEntrada(e))
                    setAberto({ tipo: 'academia', exercicio: e })
                  }}
                >
                  <span>{e.nome}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {lista === 'respiracao' ? (
        <ul className="lista-academia lista-academia--larga">
          {TECNICAS.map((t) => (
            <li key={t.id}>
              <button
                className="cartao"
                onClick={() => {
                  preparar('respiracao', t.preparo)
                  setAberto({ tipo: 'respiracao', passos: [{ tecnica: t, minutos: 3 }] })
                }}
              >
                <b>{t.nome}</b>
                <small>{t.resumo}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {lista === 'calistenia' ? (
        <div className="grupos" role="group" aria-label="Equipamento">
          {[true, false].map((v) => (
            <button key={String(v)} className="chip" aria-pressed={comElastico === v} onClick={() => setComElastico(v)}>
              {v ? 'Com elástico' : 'Peso do corpo'}
            </button>
          ))}
        </div>
      ) : null}

      {lista && lista !== 'academia' && lista !== 'respiracao' ? (
        <ul className="lista-academia lista-analise">
          {GRUPOS_ANALISE[lista].filter((id) => lista !== 'calistenia' || usaElastico(id) === comElastico).map((id) => (
            <li key={id}>
              <button
                className="cartao"
                onClick={() => {
                  preparar(temaDa(lista), MOVIMENTOS[exercicio(id).movimento].chaves[0].legenda)
                  setAberto({ tipo: 'exercicio', id })
                }}
              >
                <span>{exercicio(id).nome}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {aberto?.tipo === 'exercicio' ? (
        <TreinoPlayer plano={planoDeUm(aberto.id)} nome={`Análise: ${exercicio(aberto.id).nome}`} yoga={lista === 'yoga'} tema={temaDa(lista)} aoFechar={fechar} />
      ) : null}
      {aberto?.tipo === 'respiracao' ? <Respiracao passos={aberto.passos} aoFechar={fechar} /> : null}
    </div>
  )
}
