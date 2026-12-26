// Roteiro do vídeo de 60 segundos (1080 × 1920). Texto importante fica entre y 250 e 1600, fora dos botões do Instagram.
import { COR, caixa, celular, entra, escrever, fundo, item, limitar, marca, noCelular, pilulas, por, qrcode, recorte, selo, titulo, vaivem } from './comum.js'
import { POSES, angulo, desenharCorpo, leitura, naSequencia } from './corpo.js'

export const W = 1080
export const H = 1920
export const DUR = 60
const CENAS = ['abertura', 'pontos', 'temas', 'monta', 'personal', 'academia', 'corrida', 'filmar', 'raiox', 'emCasa', 'lombar', 'acompanhamento', 'chamada']
export const CORTES = [0, 3.5, 7, 10, 16, 22, 28, 34.5, 39, 44, 47.5, 51, 54.5]
// Cada cena foi escrita no próprio relógio (início, fim); ele é encaixado no trecho que a cena ocupa.
const RELOGIOS = [[0, 4], [4, 9], [0, 3.5], [0, 6], [9, 16], [16, 25], [0, 7], [33, 39], [0, 6], [39, 44], [44, 49], [49, 53], [53, 60]]
const passo = (i) => ((CORTES[i + 1] ?? DUR) - CORTES[i]) / (RELOGIOS[i][1] - RELOGIOS[i][0])
const noRelogio = (i, t) => RELOGIOS[i][0] + (t - CORTES[i]) / passo(i)
/** Instante do vídeo em que a cena chega ao momento `local` do relógio dela (usado pela trilha). */
export const quando = (nome, local) => {
  const i = CENAS.indexOf(nome)
  return CORTES[i] + (local - RELOGIOS[i][0]) * passo(i)
}
export const ITENS_LOMBAR = [44.5, 45.2, 45.9, 46.6]

// Trechos das capturas (1320 × 2640) ampliados, para dar para ler num celular.
export const AREAS = {
  banner: [111, 258, 1098, 123],
  reps: [111, 2028, 231, 176],
  lados: [873, 2118, 336, 87],
  serie: [44, 1992, 292, 262],
  supino: [48, 280, 1224, 142],
  carga: [250, 1220, 820, 250],
  kpis: [24, 2030, 1272, 176],
  fontes: [136, 1660, 1048, 142],
  cadencia: [68, 1058, 1184, 158],
  nota: [1132, 250, 180, 136],
  achados: [24, 1690, 1272, 406],
  alertas: [40, 780, 1240, 1080],
  sopro: [0.366, 0.833, 0.086],
}

export function criarVideo({ telas, icone, qr }) {
  const bg = fundo(W, H)
  const fone = {
    inicio: celular(telas.inicio, 450),
    dados: celular(telas.dados, 470),
    monta15: celular(telas.monta15, 470),
    monta30: celular(telas.monta30, 470),
    monta45: celular(telas.monta45, 470),
    certo: celular(telas.personal, 580),
    erro: celular(telas.correcao, 580),
    acerto: celular(telas.acerto, 580),
    lista: celular(telas.lista, 480),
    supino: celular(telas.supino, 480),
    descanso: celular(telas.descanso, 480),
    mapa1: celular(telas.mapa1, 470),
    mapa2: celular(telas.mapa2, 470),
    mapa3: celular(telas.mapa3, 470),
    percurso: celular(telas.percurso, 430),
    mapaBike: celular(telas['mapa-bike'], 430),
    filmar: celular(telas.filmar, 460),
    tecnica: celular(telas.tecnica, 460),
    flexao: celular(telas.video, 340),
    yoga: celular(telas.yoga, 340),
    respira: celular(telas.respiracao, 440),
    simetria: celular(telas.simetria, 430),
    historico: celular(telas.historico, 430),
    raioxFoto: celular(telas['raiox-camera'], 470),
    raiox: celular(telas.raiox, 470),
  }
  const rosa = { raio: 24, borda: '#ff8aa3', luz: 'rgba(255,60,100,.85)' }
  const verde = { raio: 24, borda: '#6ff0c2', luz: 'rgba(40,220,160,.8)' }
  const azul = { raio: 30, borda: '#8ec0ff' }
  const ambar = { raio: 30, borda: '#ffc04d', luz: 'rgba(255,180,50,.7)' }
  const zoom = {
    erro: recorte(telas.correcao, AREAS.banner, 930, rosa),
    certo: recorte(telas.acerto, AREAS.banner, 930, verde),
    reps: recorte(telas.personal, AREAS.reps, 300, { ...azul, raio: 34 }),
    lados: recorte(telas.personal, AREAS.lados, 470, { ...ambar, raio: 58 }),
    serie: recorte(telas.supino, AREAS.serie, 310, { ...azul, raio: 34 }),
    supino: recorte(telas.supino, AREAS.supino, 900, verde),
    carga: recorte(telas.descanso, AREAS.carga, 900, verde),
    kpis: recorte(telas.mapa3, AREAS.kpis, 940, azul),
    fontes: recorte(telas.filmar, AREAS.fontes, 940, { ...azul, raio: 60 }),
    cadencia: recorte(telas.tecnica, AREAS.cadencia, 920, rosa),
    nota: recorte(telas.raiox, AREAS.nota, 300, { ...azul, raio: 34 }),
    achados: recorte(telas.raiox, AREAS.achados, 940, ambar),
  }
  const cartaoAlertas = recorte(telas.alertas, AREAS.alertas, 720)

  /** Destaque que salta da tela entre os instantes `de` e `ate`. */
  const amplia = (g, t, peca, x, y, de, ate) => {
    const p = entra(t, de, 0.35)
    por(g, peca, x, y, { alfa: p * (1 - entra(t, ate, 0.25)), escala: 0.7 + 0.3 * p })
  }

  function abertura(g, t) {
    desenharCorpo(g, naSequencia([[1.9, POSES.emPe], [2.9, POSES.abertos], [3.6, POSES.abertos], [4.3, POSES.emPe]], t), { x: 540, y: 690, s: 420, montagem: limitar((t + 0.25) / 1.8) })
    const sobe = (1 - entra(t, 0, 0.55)) * 40
    titulo(g, 'Uma IA analisa', 540, 400 + sobe, { tam: 150 })
    titulo(g, 'seu corpo ao vivo', 540, 535 + sobe, { tam: 150, lados: true })
    escrever(g, 'Pela câmera do celular, sem instalar nada', 540, 620, { tam: 42, cor: COR.suave, alfa: entra(t, 0.8) })
    escrever(g, 'Na academia, na rua e em casa', 540, 1610, { tam: 46, peso: 800, cor: COR.ambarClaro, alfa: entra(t, 1.7) })
  }

  function pontos(g, t) {
    const u = t - 4
    const n = Math.round(limitar((u - 0.1) / 1.1) * 33)
    titulo(g, `${n} pontos`, 540, 420, { tam: 210 })
    escrever(g, 'do seu corpo mapeados pela IA', 540, 500, { tam: 48, peso: 700, alfa: entra(u, 0.2) })
    const p = naSequencia([[5.2, POSES.emPe], [5.8, POSES.bracos], [6.7, POSES.bracos], [7.2, POSES.agacha], [8.3, POSES.agacha], [8.8, POSES.emPe]], t)
    const pts = desenharCorpo(g, p, { x: 540, y: 590, s: 430, revelados: n })
    const nos = (a, b, c) => angulo(pts[a], pts[b], pts[c])
    const ombro = entra(t, 5.8, 0.25) * (1 - entra(t, 6.7, 0.2))
    if (ombro > 0) {
      const aberto = (o, c) => angulo([pts[o][0], pts[o][1] + 100], pts[o], pts[c])
      leitura(g, `OMBRO ${aberto(11, 13)}°`, pts[11], [-95, -110], COR.azulClaro, ombro)
      leitura(g, `OMBRO ${aberto(12, 14)}°`, pts[12], [95, -110], COR.ambarClaro, ombro)
    }
    const joelho = entra(t, 7.25, 0.25) * (1 - entra(t, 8.25, 0.2))
    if (joelho > 0) {
      leitura(g, `JOELHO ${nos(23, 25, 27)}°`, pts[25], [-190, 40], COR.azulClaro, joelho)
      leitura(g, `JOELHO ${nos(24, 26, 28)}°`, pts[26], [190, 40], COR.ambarClaro, joelho)
    }
    const a = entra(u, 1)
    escrever(g, '● esquerda', 370, 1540, { tam: 36, peso: 700, cor: '#6aa8ff', alfa: a })
    escrever(g, '● direita', 710, 1540, { tam: 36, peso: 700, cor: COR.ambarClaro, alfa: a })
    escrever(g, 'Postura, simetria e repetições', 540, 1610, { tam: 34, cor: COR.suave, alfa: entra(u, 1.5) })
  }

  function temas(g, u) {
    titulo(g, '8 jeitos', 540, 325, { tam: 150 })
    titulo(g, 'de treinar', 540, 455, { tam: 150, lados: true })
    escrever(g, 'Escolha o tema e o personal te guia', 540, 530, { tam: 46, peso: 800, alfa: entra(u, 0.3) })
    por(g, fone.inicio, 540, 1070 + (1 - entra(u, 0, 0.7)) * 800)
    selo(g, 'NOVO VISUAL', 190, 600, entra(u, 0.6))
    escrever(g, 'Do treino lombar à corrida, tudo num lugar', 540, 1612, { tam: 40, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 0.9) })
  }

  function monta(g, u) {
    titulo(g, 'Treino montado', 540, 318, { tam: 128 })
    titulo(g, 'para você', 540, 440, { tam: 150, lados: true })
    const fase = u < 2 ? 0 : u < 3.3 ? 1 : u < 4.6 ? 2 : 3
    const inicio = [0, 2, 3.3, 4.6][fase]
    escrever(g, ['Idade, peso e altura: uma vez só', 'Tem só 15 minutos?', 'Meia hora?', 'Ou 45 minutos'][fase], 540, 522, { tam: 50, peso: 800, cor: fase ? COR.gelo : COR.verde, alfa: entra(u, inicio, 0.25) })
    const cy = 1062 + (1 - entra(u, 0, 0.7)) * 800
    por(g, [fone.dados, fone.monta15, fone.monta30, fone.monta45][fase], 540, cy, { escala: 0.97 + 0.03 * entra(u, inicio, 0.25) })
    selo(g, 'NOVIDADE', 188, 590, entra(u, 0.5))
    pilulas(g, ['15, 30 ou 45 min', 'Você escolhe só o tempo'], 1606, { alfa: entra(u, 2.2), tam: 36 })
  }

  function personal(g, t) {
    const errado = t >= 12.4 && t < 14.2
    titulo(g, 'Seu personal com IA', 540, 340, { tam: 124, lados: true })
    const [frase, cor] =
      t < 11 ? ['Ensina em vídeo e conta junto', COR.gelo]
        : t < 12.4 ? ['Compara os dois lados', COR.gelo]
          : errado ? ['Errou? Ela corrige na hora', COR.rosa]
            : ['Acertou? Ela incentiva', COR.verde]
    escrever(g, frase, 540, 420, { tam: 52, peso: 800, cor })
    const cel = errado ? fone.erro : t >= 14.2 ? fone.acerto : fone.certo
    const cy = 1096 + (1 - entra(t, 9.05, 0.7)) * 700
    const troca = errado ? entra(t, 12.4, 0.25) : t >= 14.2 ? entra(t, 14.2, 0.25) : 1
    por(g, cel, 540, cy, { escala: 0.975 + 0.025 * troca })
    selo(g, 'DEMONSTRAÇÃO', 862, 490, entra(t, 9.8))
    amplia(g, t, zoom.reps, 230, 1330, 9.8, 10.8)
    amplia(g, t, zoom.lados, 772, 1385, 11.05, 12.15)
    amplia(g, t, zoom.erro, 540, 700, 12.5, 13.95)
    amplia(g, t, zoom.certo, 540, 700, 14.3, 15.9)
  }

  function academia(g, t) {
    const u = t - 16
    const fase = t < 19 ? 0 : t < 22 ? 1 : 2
    const inicio = [16, 19, 22][fase]
    titulo(g, 'Personal online', 540, 318, { tam: 132, lados: true })
    escrever(g, 'na academia', 540, 388, { tam: 48, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 0.2) })
    escrever(g, ['73 exercícios: é só escolher', 'Conta, corrige e dá nota', 'No descanso, sugere a carga'][fase], 540, 470, { tam: 54, peso: 800, alfa: entra(t, inicio, 0.3) })
    const cy = 1045 + (1 - entra(u, 0, 0.7)) * 800
    por(g, [fone.lista, fone.supino, fone.descanso][fase], 540, cy, { escala: 0.965 + 0.035 * entra(t, inicio, 0.3) })
    if (fase) selo(g, 'DEMONSTRAÇÃO', 838, 540, entra(t, 19.2))
    amplia(g, t, zoom.serie, 238, 1330, 19.7, 21.8)
    amplia(g, t, zoom.supino, 540, 700, 20.3, 21.8)
    amplia(g, t, zoom.carga, 540, 1340, 22.6, 24.9)
    pilulas(g, ['Fichas prontas', 'Descanso narrado', 'Vídeo ou ao vivo'], 1606, { alfa: entra(u, 1.2), tam: 34 })
  }

  function corrida(g, u) {
    titulo(g, 'Seu percurso', 540, 322, { tam: 136 })
    titulo(g, 'no mapa', 540, 446, { tam: 150, lados: true })
    if (u < 4.4) {
      escrever(g, 'Corrida e bike na rua, com GPS', 540, 525, { tam: 50, peso: 800, alfa: entra(u, 0.2) })
      const cy = 1080 + (1 - entra(u, 0, 0.7)) * 800
      // O caminho cresce: três instantes do mesmo treino, um sobre o outro.
      por(g, fone.mapa1, 540, cy)
      por(g, fone.mapa2, 540, cy, { alfa: entra(u, 1.4, 0.35) })
      por(g, fone.mapa3, 540, cy, { alfa: entra(u, 2.8, 0.35) })
      selo(g, 'NOVIDADE', 188, 600, entra(u, 0.4))
      selo(g, 'DADOS DE EXEMPLO', 850, 600, entra(u, 0.7))
      amplia(g, u, zoom.kpis, 540, 1420, 2.1, 4.2)
      escrever(g, 'Tempo, distância e ritmo, quilômetro a quilômetro', 540, 1612, { tam: 40, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1) })
      return
    }
    escrever(g, 'E o caminho fica salvo para rever', 540, 525, { tam: 50, peso: 800, cor: COR.verde, alfa: entra(u, 4.4, 0.25) })
    por(g, fone.percurso, 292 - (1 - entra(u, 4.4, 0.6)) * 600, 1050, { giro: -0.035 })
    por(g, fone.mapaBike, 788 + (1 - entra(u, 4.5, 0.6)) * 600, 1075, { giro: 0.035 })
    selo(g, 'DADOS DE EXEMPLO', 540, 1560, entra(u, 5))
    escrever(g, 'O percurso fica guardado só no seu celular', 540, 1612, { tam: 40, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 4.8) })
  }

  function filmar(g, t) {
    const u = t - 33
    const resultado = t >= 36
    titulo(g, 'Alguém filma,', 540, 322, { tam: 112 })
    titulo(g, 'a IA analisa', 540, 436, { tam: 128, lados: true })
    escrever(g, resultado ? 'Sua passada e sua pedalada, com nota' : 'Ou escolha um vídeo já gravado', 540, 505, { tam: 46, peso: 800, cor: resultado ? COR.verde : COR.gelo, alfa: entra(t, resultado ? 36 : 33.3, 0.35) })
    const sai = entra(t, 36, 0.45)
    if (sai < 1) por(g, fone.filmar, 540 - sai * 1100, 1055 + (1 - entra(u, 0, 0.7)) * 800)
    if (sai > 0) por(g, fone.tecnica, 540 + (1 - sai) * 1100, 1055)
    amplia(g, t, zoom.fontes, 540, 1345, 33.7, 35.8)
    amplia(g, t, zoom.cadencia, 540, 1400, 36.9, 39)
    if (resultado) selo(g, 'DEMONSTRAÇÃO', 830, 570, entra(t, 36.4))
    escrever(g, 'Analisado no celular: o vídeo não é enviado', 540, 1612, { tam: 40, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1) })
  }

  function raiox(g, u) {
    const pronto = u >= 2.5
    titulo(g, 'Raio-X', 540, 316, { tam: 132 })
    titulo(g, 'da postura', 540, 438, { tam: 146, lados: true })
    escrever(g, pronto ? 'Nota, ângulos e o que corrigir' : 'Uma foto de frente e outra de lado', 540, 510, { tam: 48, peso: 800, cor: pronto ? COR.verde : COR.gelo, alfa: entra(u, pronto ? 2.5 : 0.25, 0.3) })
    por(g, pronto ? fone.raiox : fone.raioxFoto, 540, 1062 + (1 - entra(u, 0, 0.6)) * 800)
    selo(g, 'DEMONSTRAÇÃO', 838, 578, entra(u, 0.7))
    amplia(g, u, zoom.nota, 830, 778, 3.1, 5.9)
    amplia(g, u, zoom.achados, 540, 1385, 3.7, 5.9)
    escrever(g, 'Indica exercícios em vídeo e compara depois', 540, 1612, { tam: 40, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1) })
    // O clarão da foto.
    if (u >= 2.4 && u < 2.8) {
      g.fillStyle = `rgba(225,240,255,${0.7 * (1 - entra(u, 2.4, 0.4))})`
      g.fillRect(0, 0, W, H)
    }
  }

  function emCasa(g, t) {
    const u = t - 39
    titulo(g, 'Calistenia, força,', 540, 308, { tam: 116 })
    titulo(g, 'yoga e respiração', 540, 424, { tam: 116, lados: true })
    por(g, fone.flexao, 232 - (1 - entra(u, 0.1, 0.7)) * 300, 1000, { giro: -0.085, alfa: entra(u, 0.05) })
    por(g, fone.yoga, 848 + (1 - entra(u, 0.25, 0.7)) * 300, 1000, { giro: 0.085, alfa: entra(u, 0.2) })
    const cy = 985 + (1 - entra(u, 0, 0.6)) * 120
    por(g, fone.respira, 540, cy, { alfa: entra(u, 0, 0.4) })
    // Anéis no ritmo de uma respiração calma, sobre o círculo da própria tela.
    const [fx, fy, raio] = AREAS.sopro
    const [x, y] = noCelular(fone.respira, 540, cy, fx, fy)
    const folego = 0.5 - 0.5 * Math.cos((u * Math.PI * 2) / 4)
    const r = fone.respira.tela * raio
    g.save()
    g.strokeStyle = '#8ec0ff'
    g.shadowColor = '#5b95ff'
    g.shadowBlur = 30
    for (let i = 0; i < 2; i++) {
      g.globalAlpha = entra(u, 0.8) * (0.75 - i * 0.4)
      g.lineWidth = 5 - i * 2
      g.beginPath()
      g.arc(x, y, r * (1.02 + folego * (0.18 + i * 0.16)), 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
    pilulas(g, ['Elásticos e peso do corpo', 'Yoga suave', 'Vídeos narrados'], 1520, { alfa: entra(u, 1), tam: 34 })
    escrever(g, 'Sempre no tempo que você tem', 540, 1606, { tam: 46, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1.6) })
  }

  function lombar(g, t) {
    const u = t - 44
    titulo(g, 'Pensado para', 540, 305, { tam: 116 })
    titulo(g, 'a sua lombar', 540, 435, { tam: 150, lados: true })
    const itens = ['Treinos montados sem saltos', 'Academia montada sem carga na coluna', 'Core no treino lombar e calistenia', 'Mostra os sinais para ver um médico']
    itens.forEach((s, i) => item(g, s, 150, 535 + i * 80, entra(t, ITENS_LOMBAR[i], 0.4), { tam: 44 }))
    por(g, cartaoAlertas, 540, 1250 + (1 - entra(u, 0.3, 0.8)) * 900)
  }

  function acompanhamento(g, t) {
    const u = t - 49
    titulo(g, 'Acompanhamento', 540, 322, { tam: 118 })
    titulo(g, 'completo', 540, 446, { tam: 142, lados: true })
    por(g, fone.simetria, 300, 955 + (1 - entra(u, 0, 0.6)) * 800, { giro: -0.035 })
    por(g, fone.historico, 780, 955 + (1 - entra(u, 0.15, 0.6)) * 800, { giro: 0.035 })
    selo(g, 'DEMONSTRAÇÃO', 300, 1462, entra(u, 0.7))
    selo(g, 'DADOS DE EXEMPLO', 780, 1462, entra(u, 0.7))
    escrever(g, 'Simetria, treinos e percursos no mesmo lugar', 540, 1545, { tam: 44, peso: 800, alfa: entra(u, 0.7) })
    escrever(g, 'E planilha para levar ao seu fisio', 540, 1610, { tam: 40, peso: 700, cor: COR.ambarClaro, alfa: entra(u, 1.3) })
  }

  function chamada(g, t) {
    const u = t - 53
    marca(g, icone, 540, 222, 56)
    const bate = 1 + 0.015 * Math.sin(u * Math.PI * 2)
    g.save()
    g.translate(540, 450)
    g.scale(bate, bate)
    titulo(g, 'Teste grátis', 0, 0, { tam: 220, lados: true })
    g.restore()
    escrever(g, 'e me conta o que achou', 540, 545, { tam: 62, peso: 800 })
    qrcode(g, qr, 540, 835, 440, entra(u, 0.4))
    escrever(g, 'Link na bio ou aponte a câmera', 540, 1118, { tam: 34, cor: COR.suave, alfa: entra(u, 0.6) })
    const a = entra(u, 0.6)
    g.save()
    g.globalAlpha = a
    caixa(g, 80, 1148, 920, 88, 44)
    g.fillStyle = 'rgba(30,62,128,.65)'
    g.fill()
    g.lineWidth = 2.5
    g.strokeStyle = 'rgba(140,180,255,.75)'
    g.stroke()
    g.restore()
    escrever(g, 'gadelharafael.github.io/sisMobilidade', 540, 1205, { tam: 42, peso: 800, largura: 860, alfa: a })
    escrever(g, 'Comente ou me chame no direct', 540, 1328, { tam: 50, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1) })
    escrever(g, 'Cadastro rápido · sua imagem não sai do celular', 540, 1398, { tam: 34, alfa: entra(u, 1.4) })
    escrever(g, 'LOMBAR · CALISTENIA · YOGA · ACADEMIA · RESPIRAÇÃO · CORRIDA · BIKE', 540, 1482, { tam: 38, peso: 600, familia: 'Bahn', estreito: true, espaco: 2, cor: '#8ec0ff', alfa: entra(u, 1.8) })
    escrever(g, 'Com cuidado com a sua lombar', 540, 1548, { tam: 40, peso: 800, cor: COR.verde, alfa: entra(u, 2.2) })
    escrever(g, 'Não substitui avaliação profissional', 540, 1610, { tam: 28, cor: COR.suave, alfa: entra(u, 2.2) })
  }

  const cenas = [abertura, pontos, temas, monta, personal, academia, corrida, filmar, raiox, emCasa, lombar, acompanhamento, chamada]

  function cena(g, i, t) {
    g.drawImage(bg, 0, 0)
    cenas[i](g, noRelogio(i, t))
    if (i < cenas.length - 1) marca(g, icone, 540, 178, 40)
  }

  /** Desenha o quadro do instante t. A troca de cena é uma linha de varredura, como um escaneamento. */
  function quadro(g, t) {
    const prox = CORTES.findIndex((c, i) => i > 0 && t >= c - 0.25 && t < c + 0.3)
    if (prox === -1) {
      cena(g, CORTES.findLastIndex((c) => t >= c), t)
    } else {
      const k = vaivem(limitar((t - (CORTES[prox] - 0.25)) / 0.55))
      const y = k * (H + 80) - 40
      for (const [i, topo, alt] of [[prox, 0, y], [prox - 1, y, H - y]]) {
        if (alt <= 0) continue
        g.save()
        g.beginPath()
        g.rect(0, topo, W, alt)
        g.clip()
        cena(g, i, t)
        g.restore()
      }
      const rastro = g.createLinearGradient(0, y - 190, 0, y)
      rastro.addColorStop(0, 'rgba(90,150,255,0)')
      rastro.addColorStop(1, 'rgba(90,150,255,.42)')
      g.fillStyle = rastro
      g.fillRect(0, y - 190, W, 190)
      const linha = g.createLinearGradient(0, 0, W, 0)
      linha.addColorStop(0, '#3b82f6')
      linha.addColorStop(0.5, '#ffffff')
      linha.addColorStop(1, '#ffb52e')
      g.fillStyle = linha
      g.fillRect(0, y - 4, W, 8)
    }
    // Fim suave, sem corte seco.
    if (t > DUR - 0.35) {
      g.fillStyle = `rgba(3,7,19,${limitar((t - (DUR - 0.35)) / 0.35) * 0.6})`
      g.fillRect(0, 0, W, H)
    }
  }

  return { quadro }
}
