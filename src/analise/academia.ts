// Padrões de movimento da academia: o que a câmera mede em cada um, onde apoiar o celular e o
// que ela consegue conferir. Ela não enxerga o peso nem a curvatura da coluna.
// Em cada padrão, fase 0 é a posição em que se começa, para a repetição contar ao voltar.
// (O levantamento terra é a exceção: começa embaixo e conta ao ficar em pé.)
// Frases de tela e de voz curtas, para caber em uma linha.
import { anguloArticular, anguloDaVertical, meio, type Corpo } from '../pose/geometria.ts'
import { AVALIADORES, deFrente, lado, limitar, troncoDe, ve, type Avaliador, type Lados, type Medida } from './personal.ts'

export type Padrao = Avaliador & {
  /** Sentido do esforço (vencer o peso): 'ida' vai da fase 0 para a 1; 'volta', da 1 para a 0. */
  esforco: 'ida' | 'volta'
  /** Onde apoiar o celular. */
  camera: string
  /** O que a câmera confere. */
  confere: string
  /** O tronco fica parado o exercício todo: se mudar muito, a pessoa levantou. */
  troncoFixo?: boolean
  /** A série pode começar com a pessoa parada em qualquer ponto do movimento. */
  partidaLivre?: boolean
}

const DE_LADO = 'Celular de lado, a 2 m'
const DE_FRENTE = 'Celular de frente, a 2 m'
const AO_BANCO = 'Celular ao lado do banco'
const NO_CHAO = 'Celular de lado, no chão'
const NO_QUADRIL = 'De lado, altura do quadril'

/** Positivo para qualquer lado: quanto o tronco saiu da vertical. */
const inclinacao = (c: Corpo) => {
  const p = lado(c)
  return Math.abs(anguloDaVertical(p.quadril, p.ombro))
}

const cotovelo = (c: Corpo, l: 'E' | 'D') => anguloArticular(c[`ombro${l}`], c[`cotovelo${l}`], c[`punho${l}`])
const bracoVisivel = (c: Corpo, l: 'E' | 'D') => ve(c[`ombro${l}`], c[`cotovelo${l}`], c[`punho${l}`])

/** Só de frente os dois braços aparecem bem o bastante para comparar. */
function compararBracos(c: Corpo, de: (l: 'E' | 'D') => number): Lados | undefined {
  return deFrente(c) && bracoVisivel(c, 'E') && bracoVisivel(c, 'D') ? { E: de('E'), D: de('D') } : undefined
}

/** A base de quase todos os padrões de repetição. A paciência é curta: embaixo se fica pouco. */
const repeticao = (dados: Omit<Padrao, 'tipo' | 'contar'>): Padrao => ({ tipo: 'repeticao', contar: true, paciencia: 400, ...dados })

/** Supino deitado: a barra desce ao peito e sobe. */
const supino = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  troncoFixo: true,
  incompleta: 'Desça até o peito',
  semCorpo: 'Mostre braço e quadril',
  camera: AO_BANCO,
  confere: 'Amplitude, punhos, quadril e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    const fase = limitar((160 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 75)
    let erro: string | null = null
    if (ve(p.quadril)) {
      const altura = (p.quadril.y - p.ombro.y) / troncoDe(c)
      if (fase < 0.2) m.altura ??= altura
      if (m.altura !== undefined && m.altura - altura > 0.14) erro = 'Quadril no banco'
    }
    // Com a barra embaixo, o antebraço fica em pé.
    if (!erro && fase > 0.6 && Math.abs(anguloDaVertical(p.cotovelo, p.punho)) > 30) erro = 'Punho acima do cotovelo'
    return { erro, fase, lados: fase > 0.6 ? compararBracos(c, (l) => limitar((160 - cotovelo(c, l)) / 75)) : undefined }
  },
})

/** Supino sentado na máquina: começa com as mãos no peito e empurra para a frente. */
const supinoMaquina = repeticao({
  vista: 'lado',
  alvo: 0.75,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Estique os braços',
  camera: DE_LADO,
  confere: 'Amplitude, costas e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    let erro: string | null = null
    if (ve(p.quadril)) {
      const tronco = inclinacao(c)
      m.tronco ??= tronco
      if (Math.abs(tronco - m.tronco) > 12) erro = 'Costas no encosto'
    }
    return { erro, fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 80) / 75) }
  },
})

/** Crucifixo deitado, visto de lado: os braços abrem, então os punhos descem. */
const crucifixoDeitado = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  troncoFixo: true,
  incompleta: 'Abra um pouco mais',
  camera: AO_BANCO,
  confere: 'Amplitude, cotovelos e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    const altura = (p.ombro.y - p.punho.y) / troncoDe(c)
    m.referencia = Math.max(m.referencia, altura)
    const fase = m.referencia > 0.5 ? limitar((m.referencia - altura) / (m.referencia * 0.7)) : 0
    const dobrado = anguloArticular(p.ombro, p.cotovelo, p.punho) < 105
    return { erro: dobrado ? 'Braços quase esticados' : null, fase }
  },
})

/** Voador e crossover, de frente: as mãos se aproximam. */
const voador = repeticao({
  vista: 'frente',
  alvo: 0.65,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Feche mais os braços',
  camera: DE_FRENTE,
  confere: 'Amplitude, os dois lados e ritmo',
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const largura = Math.abs(c.ombroE.x - c.ombroD.x) || 1
    const fase = limitar((2.4 - Math.abs(c.punhoE.x - c.punhoD.x) / largura) / 1.8)
    const centro = meio(c.ombroE, c.ombroD).x
    const E = Math.abs(c.punhoE.x - centro)
    const D = Math.abs(c.punhoD.x - centro)
    const torto = fase < 0.4 && Math.min(E, D) / Math.max(E, D, 1) < 0.72
    return { erro: torto ? 'Abra os dois lados igual' : null, fase, lados: fase < 0.3 ? { E, D } : undefined }
  },
})

const flexao: Padrao = {
  ...AVALIADORES.flexao!,
  esforco: 'volta',
  camera: NO_CHAO,
  confere: 'Amplitude, quadril e ritmo',
}

/** Pullover: os braços vão para trás da cabeça. */
const pullover = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  troncoFixo: true,
  incompleta: 'Leve mais para trás',
  camera: AO_BANCO,
  confere: 'Amplitude, cotovelos e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const fase = limitar((anguloArticular(p.quadril, p.ombro, p.cotovelo) - 95) / 65)
    const dobrado = anguloArticular(p.ombro, p.cotovelo, p.punho) < 110
    return { erro: dobrado ? 'Braços quase esticados' : null, fase }
  },
})

/** Puxada e barra fixa: os cotovelos descem até a barra chegar perto do peito. */
const puxada = repeticao({
  vista: 'frente',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Puxe até o peito',
  camera: 'De frente ou de costas',
  semCorpo: 'Segure a barra no alto',
  confere: 'Amplitude, os dois lados e ritmo',
  medir: (c, m) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const t = troncoDe(c)
    const E = (c.ombroE.y - c.punhoE.y) / t
    const D = (c.ombroD.y - c.punhoD.y) / t
    const altura = (E + D) / 2
    m.referencia = Math.max(m.referencia, altura)
    // Sem os braços no alto ainda não é o exercício.
    if (m.referencia < 0.4) return null
    const fase = limitar((m.referencia - altura) / (m.referencia * 0.8))
    return {
      erro: Math.abs(E - D) > 0.22 ? 'Puxe os dois juntos' : null,
      fase,
      lados: fase > 0.6 ? { E: limitar((m.referencia - E) / m.referencia), D: limitar((m.referencia - D) / m.referencia) } : undefined,
    }
  },
})

const fasePuxandoCotovelo = (angulo: number) => limitar((155 - angulo) / 75)

/** Remada com o tronco inclinado (barra, serrote, cavalinho). */
const remadaCurvada = repeticao({
  vista: 'lado',
  alvo: 0.65,
  esforco: 'ida',
  incompleta: 'Puxe mais o cotovelo',
  camera: DE_LADO,
  confere: 'Amplitude, tronco e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const tronco = inclinacao(c)
    m.tronco ??= tronco
    let erro: string | null = null
    if (tronco < 20) erro = 'Incline mais o tronco'
    else if (Math.abs(tronco - m.tronco) > 15) erro = 'Não levante o tronco'
    return { erro, fase: fasePuxandoCotovelo(anguloArticular(p.ombro, p.cotovelo, p.punho)) }
  },
})

/** Remada sentada (cabo, máquina) e face pull. */
const remadaSentada = repeticao({
  vista: 'lado',
  alvo: 0.65,
  esforco: 'ida',
  incompleta: 'Puxe mais o cotovelo',
  camera: DE_LADO,
  confere: 'Amplitude, tronco e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: inclinacao(c) > 25 ? 'Tronco parado' : null,
      fase: fasePuxandoCotovelo(anguloArticular(p.ombro, p.cotovelo, p.punho)),
    }
  },
})

/** Pulldown de braços retos. */
const bracosRetos = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Leve até a coxa',
  camera: DE_LADO,
  confere: 'Amplitude, cotovelos e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const fase = limitar((125 - anguloArticular(p.quadril, p.ombro, p.punho)) / 90)
    const dobrado = anguloArticular(p.ombro, p.cotovelo, p.punho) < 135
    return { erro: dobrado ? 'Braços quase retos' : null, fase }
  },
})

/** Levantamento terra: conta ao ficar em pé. */
const terra = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  partidaLivre: true,
  incompleta: 'Desça um pouco mais',
  semCorpo: 'Apareça inteiro, com os pés',
  camera: NO_QUADRIL,
  confere: 'Amplitude, barra junto e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho, p.tornozelo)) return null
    const fase = limitar((inclinacao(c) - 10) / 55)
    const longe = fase > 0.3 && ve(p.punho) && Math.abs(p.punho.x - p.tornozelo.x) > troncoDe(c) * 0.45
    return { erro: longe ? 'Barra junto ao corpo' : null, fase }
  },
})

/** Stiff e bom dia: o quadril vai para trás com os joelhos quase retos. */
const stiff = repeticao({
  vista: 'lado',
  alvo: 0.65,
  esforco: 'volta',
  incompleta: 'Quadril mais para trás',
  semCorpo: 'Apareça inteiro, com os pés',
  camera: NO_QUADRIL,
  confere: 'Amplitude, joelhos e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho, p.tornozelo)) return null
    const fase = limitar((inclinacao(c) - 10) / 55)
    let erro: string | null = null
    if (fase > 0.4 && anguloArticular(p.quadril, p.joelho, p.tornozelo) < 135) erro = 'Dobre menos os joelhos'
    // No bom dia as mãos ficam nos ombros: só confere a barra quando ela está embaixo.
    else if (fase > 0.3 && ve(p.punho) && p.punho.y > p.quadril.y && Math.abs(p.punho.x - p.tornozelo.x) > troncoDe(c) * 0.45)
      erro = 'Barra junto à perna'
    return { erro, fase }
  },
})

/** Extensão no banco romano. */
const lombar = repeticao({
  vista: 'lado',
  alvo: 0.65,
  esforco: 'volta',
  incompleta: 'Desça um pouco mais',
  camera: DE_LADO,
  confere: 'Amplitude e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    return { erro: null, fase: limitar((165 - anguloArticular(p.ombro, p.quadril, p.joelho)) / 65) }
  },
})

const desenvolvimento: Padrao = {
  ...AVALIADORES.desenvolvimento!,
  esforco: 'ida',
  camera: DE_FRENTE,
  confere: 'Amplitude, tronco, os dois lados',
}

const elevacaoLateral: Padrao = {
  ...AVALIADORES.elevacaoLateral!,
  esforco: 'ida',
  camera: DE_FRENTE,
  confere: 'Altura, tronco, os dois lados',
}

const elevacaoFrontal = repeticao({
  vista: 'lado',
  alvo: 0.8,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Suba até o ombro',
  camera: DE_LADO,
  confere: 'Altura, balanço do tronco e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.punho, p.quadril)) return null
    const altura = (p.quadril.y - p.punho.y) / troncoDe(c)
    const tronco = anguloDaVertical(p.quadril, p.ombro)
    m.tronco ??= tronco
    let erro: string | null = null
    if (altura > 1.35) erro = 'Só até a linha do ombro'
    else if (Math.abs(tronco - m.tronco) > 10) erro = 'Não balance o tronco'
    return { erro, fase: limitar(altura) }
  },
})

/** Crucifixo inverso (posterior de ombro), de frente: as mãos se afastam. */
const crucifixoInverso = repeticao({
  vista: 'frente',
  alvo: 0.65,
  esforco: 'ida',
  incompleta: 'Abra um pouco mais',
  camera: DE_FRENTE,
  confere: 'Amplitude, os dois lados e ritmo',
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD)) return null
    const largura = Math.abs(c.ombroE.x - c.ombroD.x) || 1
    const fase = limitar((Math.abs(c.punhoE.x - c.punhoD.x) / largura - 1) / 1.6)
    const centro = meio(c.ombroE, c.ombroD).x
    const E = Math.abs(c.punhoE.x - centro)
    const D = Math.abs(c.punhoD.x - centro)
    const torto = fase > 0.5 && Math.min(E, D) / Math.max(E, D, 1) < 0.75
    return { erro: torto ? 'Abra os dois lados igual' : null, fase, lados: fase > 0.6 ? { E, D } : undefined }
  },
})

const remadaAlta = repeticao({
  vista: 'frente',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Puxe mais alto',
  camera: DE_FRENTE,
  confere: 'Altura, cotovelos, os dois lados',
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.cotoveloE, c.cotoveloD, c.punhoE, c.punhoD, c.quadrilE, c.quadrilD)) return null
    const t = troncoDe(c)
    const E = (c.quadrilE.y - c.punhoE.y) / t
    const D = (c.quadrilD.y - c.punhoD.y) / t
    const fase = limitar(((E + D) / 2 - 0.1) / 0.7)
    const ombros = meio(c.ombroE, c.ombroD).y
    let erro: string | null = null
    if (Math.min(c.cotoveloE.y, c.cotoveloD.y) < ombros - t * 0.18) erro = 'Cotovelo até o ombro'
    else if (Math.abs(E - D) > 0.2) erro = 'Suba os dois juntos'
    return { erro, fase, lados: fase > 0.6 ? { E: limitar(E), D: limitar(D) } : undefined }
  },
})

/** Encolhimento: os ombros sobem em direção às orelhas. */
const encolhimento = repeticao({
  vista: 'frente',
  alvo: 0.6,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Suba mais os ombros',
  camera: DE_FRENTE,
  confere: 'Amplitude e ritmo',
  medir: (c, m) => {
    if (!deFrente(c) || !ve(c.nariz, c.ombroE, c.ombroD)) return null
    const altura = (meio(c.ombroE, c.ombroD).y - c.nariz.y) / troncoDe(c)
    m.referencia = Math.max(m.referencia, altura)
    return { erro: null, fase: limitar((m.referencia - altura) / (m.referencia * 0.18 || 1)) }
  },
})

/** Rosca em pé: só o cotovelo trabalha. */
const rosca = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Suba até o fim',
  camera: DE_LADO,
  confere: 'Amplitude, cotovelos e balanço',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const tronco = anguloDaVertical(p.quadril, p.ombro)
    m.tronco ??= tronco
    let erro: string | null = null
    if (Math.abs(p.cotovelo.x - p.ombro.x) > troncoDe(c) * (deFrente(c) ? 0.45 : 0.3)) erro = 'Cotovelos junto ao corpo'
    else if (Math.abs(tronco - m.tronco) > 10) erro = 'Não balance o tronco'
    return { erro, fase: limitar((155 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 100) }
  },
})

/** Rosca com o braço apoiado ou afastado (Scott, concentrada, inclinada). */
const roscaApoiada = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Suba até o fim',
  camera: DE_LADO,
  confere: 'Amplitude e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    return { erro: null, fase: limitar((155 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 100) }
  },
})

/** Um braço de cada vez, de frente: a mão sai do quadril e chega perto do ombro. */
const roscaAlternada: Padrao = {
  vista: 'frente',
  tipo: 'alternado',
  contar: true,
  alvo: 0.6,
  esforco: 'ida',
  incompleta: 'Suba até o fim',
  camera: DE_FRENTE,
  confere: 'Amplitude, cotovelos e simetria',
  medir: (c) => {
    if (!deFrente(c) || !ve(c.ombroE, c.ombroD, c.punhoE, c.punhoD, c.quadrilE, c.quadrilD)) return null
    const t = troncoDe(c)
    const sobe = (l: 'E' | 'D') =>
      limitar(((c[`quadril${l}`].y - c[`punho${l}`].y) / (c[`quadril${l}`].y - c[`ombro${l}`].y || 1) - 0.05) / 0.75)
    const E = sobe('E')
    const D = sobe('D')
    const aberto = (l: 'E' | 'D') => ve(c[`cotovelo${l}`]) && Math.abs(c[`cotovelo${l}`].x - c[`ombro${l}`].x) > t * 0.35
    return {
      erro: aberto('E') || aberto('D') ? 'Cotovelos junto ao corpo' : null,
      fase: Math.max(E, D),
      ativo: E > D ? 'E' : 'D',
      lados: { E, D },
    } satisfies Medida
  },
}

const tricepsPulley: Padrao = {
  ...AVALIADORES.tricepsPorta!,
  esforco: 'ida',
  troncoFixo: true,
  camera: DE_LADO,
  confere: 'Amplitude, cotovelos e tronco',
}

/** Tríceps testa: deitado, só o antebraço se mexe. */
const tricepsTesta = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  troncoFixo: true,
  incompleta: 'Desça até perto da testa',
  camera: AO_BANCO,
  confere: 'Amplitude, cotovelos e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    const solto = Math.abs(anguloDaVertical(p.ombro, p.cotovelo)) > 40
    return { erro: solto ? 'Cotovelos parados' : null, fase: limitar((155 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 80) }
  },
})

/** Tríceps francês (acima da cabeça), com os braços esticados como início. */
const tricepsFrances = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  incompleta: 'Desça um pouco mais',
  camera: DE_LADO,
  confere: 'Amplitude, cotovelos e lombar',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    const sentido = Math.sign(c.nariz.x - p.ombro.x) || 1
    let erro: string | null = null
    if (p.cotovelo.y > p.ombro.y) erro = 'Cotovelos para o alto'
    else if (-anguloDaVertical(p.quadril, p.ombro) * sentido > 10) erro = 'Sem arquear a lombar'
    return { erro, fase: limitar((160 - anguloArticular(p.ombro, p.cotovelo, p.punho)) / 80) }
  },
})

/** Coice: o braço fica colado no tronco e só o cotovelo estica. */
const tricepsCoice = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Estique o braço',
  camera: DE_LADO,
  confere: 'Amplitude, braço colado e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho, p.quadril)) return null
    return {
      erro: anguloArticular(p.quadril, p.ombro, p.cotovelo) > 40 ? 'Braço colado no tronco' : null,
      fase: limitar((anguloArticular(p.ombro, p.cotovelo, p.punho) - 95) / 65),
    }
  },
})

/** Mergulho nas paralelas ou no banco. */
const mergulho = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  incompleta: 'Desça um pouco mais',
  camera: DE_LADO,
  confere: 'Profundidade segura e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.cotovelo, p.punho)) return null
    const angulo = anguloArticular(p.ombro, p.cotovelo, p.punho)
    return { erro: angulo < 65 ? 'Não desça demais' : null, fase: limitar((160 - angulo) / 70) }
  },
})

const agachamento: Padrao = {
  ...AVALIADORES.agachamentoElastico!,
  vista: 'lado',
  semCorpo: 'Apareça inteiro, com os pés',
  esforco: 'volta',
  camera: NO_QUADRIL,
  confere: 'Profundidade, tronco e joelhos',
}

const afundo: Padrao = {
  ...AVALIADORES.afundo!,
  semCorpo: 'Apareça inteiro, com os pés',
  esforco: 'volta',
  camera: DE_LADO,
  confere: 'Profundidade, tronco e ritmo',
}

const legPress = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'volta',
  troncoFixo: true,
  incompleta: 'Desça um pouco mais',
  semCorpo: 'Mostre as pernas inteiras',
  camera: DE_LADO,
  confere: 'Profundidade, joelhos e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.quadril, p.joelho, p.tornozelo)) return null
    const joelho = anguloArticular(p.quadril, p.joelho, p.tornozelo)
    let erro: string | null = null
    if (joelho > 174) erro = 'Não trave os joelhos'
    else if (joelho < 60) erro = 'Não desça demais'
    return { erro, fase: limitar((160 - joelho) / 70) }
  },
})

const extensora = repeticao({
  vista: 'lado',
  alvo: 0.75,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Estique mais as pernas',
  semCorpo: 'Mostre as pernas inteiras',
  camera: DE_LADO,
  confere: 'Amplitude e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.quadril, p.joelho, p.tornozelo)) return null
    return { erro: null, fase: limitar((anguloArticular(p.quadril, p.joelho, p.tornozelo) - 100) / 60) }
  },
})

const flexora = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Dobre mais os joelhos',
  semCorpo: 'Mostre as pernas inteiras',
  camera: DE_LADO,
  confere: 'Amplitude, quadril e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.quadril, p.joelho, p.tornozelo)) return null
    const fase = limitar((165 - anguloArticular(p.quadril, p.joelho, p.tornozelo)) / 75)
    let erro: string | null = null
    // Na mesa flexora (deitado), o quadril não pode subir do apoio.
    if (ve(p.ombro) && inclinacao(c) > 60) {
      const altura = (p.quadril.y - p.ombro.y) / troncoDe(c)
      if (fase < 0.2) m.altura ??= altura
      if (m.altura !== undefined && m.altura - altura > 0.14) erro = 'Quadril no apoio'
    }
    return { erro, fase }
  },
})

/** Panturrilha: em pé o tornozelo sobe; sentado, o joelho sobe. */
const panturrilha = repeticao({
  vista: 'lado',
  alvo: 0.6,
  esforco: 'ida',
  troncoFixo: true,
  incompleta: 'Suba mais na ponta',
  semCorpo: 'Mostre as pernas inteiras',
  camera: DE_LADO,
  confere: 'Amplitude e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.quadril, p.joelho, p.tornozelo)) return null
    const sentado = anguloArticular(p.quadril, p.joelho, p.tornozelo) < 130
    const altura = (sentado ? p.joelho : p.tornozelo).y
    // A posição mais baixa vista é o calcanhar no chão.
    m.referencia = Math.max(m.referencia, altura)
    return { erro: null, fase: limitar((m.referencia - altura) / (troncoDe(c) * 0.09)) }
  },
})

const elevacaoPelvica = repeticao({
  vista: 'lado',
  alvo: 0.75,
  esforco: 'ida',
  incompleta: 'Suba mais o quadril',
  camera: DE_LADO,
  confere: 'Altura do quadril e ritmo',
  medir: (c) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    return { erro: null, fase: limitar((anguloArticular(p.ombro, p.quadril, p.joelho) - 115) / 55) }
  },
})

/** Coice de glúteo: o joelho se afasta de onde começou, em relação ao quadril. */
const coice = repeticao({
  vista: 'lado',
  alvo: 0.65,
  esforco: 'ida',
  incompleta: 'Leve a perna mais longe',
  camera: 'Perna ativa perto da câmera',
  confere: 'Amplitude e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril, p.joelho)) return null
    const t = troncoDe(c)
    const x = (p.joelho.x - p.quadril.x) / t
    const y = (p.joelho.y - p.quadril.y) / t
    m.x ??= x
    m.altura ??= y
    return { erro: null, fase: limitar(Math.hypot(x - m.x, y - m.altura) / 0.55) }
  },
})

/** Cadeiras abdutora e adutora, de frente: a distância entre os joelhos. */
const joelhos = (abrindo: boolean): Padrao =>
  repeticao({
    vista: 'frente',
    alvo: 0.6,
    esforco: 'ida',
    troncoFixo: true,
    incompleta: abrindo ? 'Abra um pouco mais' : 'Feche um pouco mais',
    camera: DE_FRENTE,
    confere: 'Amplitude, os dois lados e ritmo',
    medir: (c, m) => {
      if (!deFrente(c) || !ve(c.quadrilE, c.quadrilD, c.joelhoE, c.joelhoD)) return null
      const quadril = Math.abs(c.quadrilE.x - c.quadrilD.x) || 1
      const separacao = Math.abs(c.joelhoE.x - c.joelhoD.x) / quadril
      m.referencia = !m.referencia ? separacao : abrindo ? Math.min(m.referencia, separacao) : Math.max(m.referencia, separacao)
      const fase = limitar((abrindo ? separacao - m.referencia : m.referencia - separacao) / 1.2)
      const centro = meio(c.quadrilE, c.quadrilD).x
      const E = Math.abs(c.joelhoE.x - centro)
      const D = Math.abs(c.joelhoD.x - centro)
      const torto = fase > 0.5 && Math.min(E, D) / Math.max(E, D, 1) < 0.7
      return {
        erro: torto ? (abrindo ? 'Abra os dois lados igual' : 'Feche os dois lados igual') : null,
        fase,
        lados: abrindo && fase > 0.6 ? { E, D } : undefined,
      }
    },
  })

const abdominal = repeticao({
  vista: 'lado',
  alvo: 0.6,
  esforco: 'ida',
  incompleta: 'Suba um pouco mais',
  camera: NO_CHAO,
  confere: 'Amplitude e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril)) return null
    const subida = 90 - inclinacao(c)
    m.altura = Math.min(m.altura ?? subida, subida)
    return { erro: null, fase: limitar((subida - m.altura) / 25) }
  },
})

const abdominalInfra = repeticao({
  vista: 'lado',
  alvo: 0.7,
  esforco: 'ida',
  incompleta: 'Suba mais as pernas',
  camera: DE_LADO,
  confere: 'Altura das pernas e ritmo',
  medir: (c) => {
    const p = lado(c)
    const pe = ve(p.tornozelo) ? p.tornozelo : p.joelho
    if (!ve(p.ombro, p.quadril, pe)) return null
    return { erro: null, fase: limitar((165 - anguloArticular(p.ombro, p.quadril, pe)) / 60) }
  },
})

const abdominalMaquina = repeticao({
  vista: 'lado',
  alvo: 0.6,
  esforco: 'ida',
  incompleta: 'Flexione um pouco mais',
  camera: DE_LADO,
  confere: 'Amplitude e ritmo',
  medir: (c, m) => {
    const p = lado(c)
    if (!ve(p.ombro, p.quadril)) return null
    const tronco = inclinacao(c)
    m.altura = Math.min(m.altura ?? tronco, tronco)
    return { erro: null, fase: limitar((tronco - m.altura) / 35) }
  },
})

const prancha: Padrao = {
  ...AVALIADORES.pranchaLateral!,
  esforco: 'ida',
  camera: NO_CHAO,
  confere: 'Quadril alinhado e tempo',
}

export const PADROES = {
  supino,
  supinoMaquina,
  crucifixoDeitado,
  voador,
  flexao,
  pullover,
  puxada,
  remadaCurvada,
  remadaSentada,
  bracosRetos,
  terra,
  stiff,
  lombar,
  desenvolvimento,
  elevacaoLateral,
  elevacaoFrontal,
  crucifixoInverso,
  remadaAlta,
  encolhimento,
  rosca,
  roscaApoiada,
  roscaAlternada,
  tricepsPulley,
  tricepsTesta,
  tricepsFrances,
  tricepsCoice,
  mergulho,
  agachamento,
  afundo,
  legPress,
  extensora,
  flexora,
  panturrilha,
  elevacaoPelvica,
  coice,
  abdutora: joelhos(true),
  adutora: joelhos(false),
  abdominal,
  abdominalInfra,
  abdominalMaquina,
  prancha,
} satisfies Record<string, Padrao>

export type IdPadrao = keyof typeof PADROES
