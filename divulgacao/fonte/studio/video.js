// Roteiro do vídeo de 60 segundos (1080 × 1920). Texto importante fica entre y 250 e 1600, fora dos botões do Instagram.
import { COR, caixa, celular, entra, escrever, fundo, item, limitar, marca, noCelular, pilulas, por, qrcode, recorte, selo, titulo, vaivem } from './comum.js'
import { POSES, angulo, desenharCorpo, leitura, naSequencia } from './corpo.js'

export const W = 1080
export const H = 1920
export const DUR = 60
export const CORTES = [0, 4, 11, 20, 28, 36, 46, 52]
export const ITENS_LOMBAR = [36.8, 38.1, 39.4, 40.7]

export function criarVideo({ telas, icone, qr }) {
  const bg = fundo(W, H)
  const fone = {
    certo: celular(telas.personal, 580),
    erro: celular(telas.correcao, 580),
    acerto: celular(telas.acerto, 580),
    musculo: celular(telas.musculo, 420),
    flexao: celular(telas.video, 420),
    yoga: celular(telas.yoga, 340),
    crianca: celular(telas.alongamento, 340),
    respira: celular(telas.respiracao, 440),
    simetria: celular(telas.simetria, 430),
    historico: celular(telas.historico, 430),
  }
  // Trechos da tela ampliados, para dar para ler num celular.
  const banner = [111, 258, 1098, 123]
  const zoom = {
    erro: recorte(telas.correcao, banner, 930, { raio: 24, borda: '#ff8aa3', luz: 'rgba(255,60,100,.85)' }),
    certo: recorte(telas.acerto, banner, 930, { raio: 24, borda: '#6ff0c2', luz: 'rgba(40,220,160,.8)' }),
    reps: recorte(telas.personal, [111, 2028, 231, 176], 300, { raio: 34, borda: '#8ec0ff' }),
    simetria: recorte(telas.personal, [873, 2118, 336, 87], 470, { raio: 58, borda: '#ffc04d', luz: 'rgba(255,180,50,.7)' }),
  }
  const cartaoDor = recorte(telas.dor, [52, 859, 1216, 921], 860)
  const cartaoAlerta = recorte(telas.triagem, [52, 553, 1216, 1534], 600)

  function abertura(g, t) {
    desenharCorpo(g, naSequencia([[1.9, POSES.emPe], [2.9, POSES.abertos], [3.6, POSES.abertos], [4.3, POSES.emPe]], t), { x: 540, y: 690, s: 420, montagem: limitar((t + 0.25) / 1.8) })
    const sobe = (1 - entra(t, 0, 0.55)) * 40
    titulo(g, 'Uma IA analisa', 540, 400 + sobe, { tam: 150 })
    titulo(g, 'seu corpo ao vivo', 540, 535 + sobe, { tam: 150, lados: true })
    escrever(g, 'Pela câmera do celular, sem instalar nada', 540, 620, { tam: 42, cor: COR.suave, alfa: entra(t, 0.8) })
    escrever(g, 'Treino que cuida da sua lombar', 540, 1610, { tam: 46, peso: 800, cor: COR.ambarClaro, alfa: entra(t, 1.7) })
  }

  function pontos(g, t) {
    const u = t - 4
    const n = Math.round(limitar((u - 0.2) / 1.7) * 33)
    titulo(g, `${n} pontos`, 540, 420, { tam: 210 })
    escrever(g, 'do seu corpo mapeados pela IA', 540, 500, { tam: 48, peso: 700, alfa: entra(u, 0.3) })
    const p = naSequencia([[6.2, POSES.emPe], [7, POSES.bracos], [8.3, POSES.bracos], [9, POSES.agacha], [10.3, POSES.agacha], [10.9, POSES.emPe]], t)
    const pts = desenharCorpo(g, p, { x: 540, y: 590, s: 430, revelados: n })
    const nos = (a, b, c) => angulo(pts[a], pts[b], pts[c])
    const ombro = entra(t, 7, 0.3) * (1 - entra(t, 8.25, 0.25))
    if (ombro > 0) {
      const aberto = (o, c) => angulo([pts[o][0], pts[o][1] + 100], pts[o], pts[c])
      leitura(g, `OMBRO ${aberto(11, 13)}°`, pts[11], [-95, -110], COR.azulClaro, ombro)
      leitura(g, `OMBRO ${aberto(12, 14)}°`, pts[12], [95, -110], COR.ambarClaro, ombro)
    }
    const joelho = entra(t, 9.05, 0.3) * (1 - entra(t, 10.25, 0.25))
    if (joelho > 0) {
      leitura(g, `JOELHO ${nos(23, 25, 27)}°`, pts[25], [-190, 40], COR.azulClaro, joelho)
      leitura(g, `JOELHO ${nos(24, 26, 28)}°`, pts[26], [190, 40], COR.ambarClaro, joelho)
    }
    const a = entra(u, 1.4)
    escrever(g, '● esquerda', 370, 1540, { tam: 36, peso: 700, cor: '#6aa8ff', alfa: a })
    escrever(g, '● direita', 710, 1540, { tam: 36, peso: 700, cor: COR.ambarClaro, alfa: a })
    escrever(g, 'Postura, simetria e repetições', 540, 1610, { tam: 34, cor: COR.suave, alfa: entra(u, 2.2) })
  }

  function personal(g, t) {
    const errado = t >= 15.4 && t < 17.9
    titulo(g, 'Seu personal com IA', 540, 340, { tam: 124, lados: true })
    const [frase, cor] =
      t < 13.5 ? ['Conta cada repetição', COR.gelo]
        : t < 15.4 ? ['Compara os dois lados', COR.gelo]
          : errado ? ['Errou? Ela corrige na hora', COR.rosa]
            : ['Acertou? Ela incentiva', COR.verde]
    escrever(g, frase, 540, 420, { tam: 52, peso: 800, cor })
    const cel = errado ? fone.erro : t >= 17.9 ? fone.acerto : fone.certo
    const cy = 1096 + (1 - entra(t, 11.05, 0.8)) * 700
    const troca = errado ? entra(t, 15.4, 0.25) : t >= 17.9 ? entra(t, 17.9, 0.25) : 1
    por(g, cel, 540, cy, { escala: 0.975 + 0.025 * troca })
    selo(g, 'DEMONSTRAÇÃO', 862, 490, entra(t, 11.9))
    const amplia = (peca, x, y, de, ate) => {
      const p = entra(t, de, 0.35)
      por(g, peca, x, y, { alfa: p * (1 - entra(t, ate, 0.25)), escala: 0.7 + 0.3 * p })
    }
    amplia(zoom.reps, 230, 1330, 12.1, 13.3)
    amplia(zoom.simetria, 772, 1385, 13.6, 15.15)
    amplia(zoom.erro, 540, 700, 15.6, 17.65)
    amplia(zoom.certo, 540, 700, 18.1, 19.9)
  }

  function forca(g, t) {
    const u = t - 20
    titulo(g, 'Calistenia + força', 540, 330, { tam: 132, lados: true })
    escrever(g, 'Peito, costas, ombros e pernas', 540, 412, { tam: 48, peso: 700 })
    por(g, fone.musculo, 297 - (1 - entra(u, 0.05, 0.8)) * 620, 930, { giro: -0.045 })
    por(g, fone.flexao, 783 + (1 - entra(u, 0.25, 0.8)) * 620, 975, { giro: 0.045 })
    pilulas(g, ['Peso do corpo', 'Elásticos', 'Vídeo em cada exercício'], 1488, { alfa: entra(u, 1.5), tam: 34 })
    escrever(g, 'Treino do dia de 45 minutos', 540, 1575, { tam: 46, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 2.6) })
    escrever(g, 'com narração em português', 540, 1632, { tam: 34, cor: COR.suave, alfa: entra(u, 3.2) })
  }

  function calma(g, t) {
    const u = t - 28
    titulo(g, 'Yoga e alongamento', 540, 320, { tam: 126 })
    titulo(g, '+ respiração guiada', 540, 428, { tam: 104, lados: true })
    por(g, fone.yoga, 232 - (1 - entra(u, 0.3, 0.9)) * 300, 1005, { giro: -0.085, alfa: entra(u, 0.2) })
    por(g, fone.crianca, 848 + (1 - entra(u, 0.5, 0.9)) * 300, 1005, { giro: 0.085, alfa: entra(u, 0.4) })
    const cy = 990 + (1 - entra(u, 0, 0.8)) * 120
    por(g, fone.respira, 540, cy, { alfa: entra(u, 0, 0.5) })
    // Anéis no ritmo de uma respiração calma, sobre o círculo da própria tela.
    const [x, y] = noCelular(fone.respira, 540, cy, 0.5, 0.46)
    const folego = 0.5 - 0.5 * Math.cos((u * Math.PI * 2) / 4)
    const r = fone.respira.tela * 0.268
    g.save()
    g.strokeStyle = '#8ec0ff'
    g.shadowColor = '#5b95ff'
    g.shadowBlur = 30
    for (let i = 0; i < 2; i++) {
      g.globalAlpha = entra(u, 1) * (0.75 - i * 0.4)
      g.lineWidth = 5 - i * 2
      g.beginPath()
      g.arc(x, y, r * (1.04 + folego * (0.34 + i * 0.3)), 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
    pilulas(g, ['Posturas guiadas', 'Volta à calma', '3, 5 ou 10 min'], 1545, { alfa: entra(u, 1.6), tam: 34 })
  }

  function lombar(g, t) {
    const u = t - 36
    titulo(g, 'Pensado para', 540, 305, { tam: 116 })
    titulo(g, 'a sua lombar', 540, 435, { tam: 150, lados: true })
    const itens = ['Pergunta sua dor antes de treinar', 'Dor forte? Entra o treino leve', 'Treino do dia sem saltos', 'Alerta os sinais de risco']
    itens.forEach((s, i) => item(g, s, 150, 535 + i * 80, entra(t, ITENS_LOMBAR[i], 0.45), { tam: 44 }))
    const sai = entra(t, 41.7, 0.45)
    if (sai < 1) por(g, cartaoDor, 540 - sai * 1100, 1200 + (1 - entra(u, 0.35, 0.8)) * 800)
    if (sai > 0) por(g, cartaoAlerta, 540 + (1 - sai) * 1100, 1232)
  }

  function acompanhamento(g, t) {
    const u = t - 46
    titulo(g, 'Acompanhamento', 540, 322, { tam: 118 })
    titulo(g, 'completo', 540, 446, { tam: 142, lados: true })
    por(g, fone.simetria, 300, 955 + (1 - entra(u, 0.05, 0.7)) * 800, { giro: -0.035 })
    por(g, fone.historico, 780, 955 + (1 - entra(u, 0.25, 0.7)) * 800, { giro: 0.035 })
    selo(g, 'DEMONSTRAÇÃO', 300, 1462, entra(u, 1))
    selo(g, 'DADOS DE EXEMPLO', 780, 1462, entra(u, 1))
    escrever(g, 'Simetria, dor e treinos no mesmo lugar', 540, 1545, { tam: 44, peso: 800, alfa: entra(u, 1.2) })
    escrever(g, 'E planilha para levar ao seu fisio', 540, 1610, { tam: 40, peso: 700, cor: COR.ambarClaro, alfa: entra(u, 2.2) })
  }

  function chamada(g, t) {
    const u = t - 52
    marca(g, icone, 540, 222, 56)
    const bate = 1 + 0.015 * Math.sin(u * Math.PI * 2)
    g.save()
    g.translate(540, 450)
    g.scale(bate, bate)
    titulo(g, 'Teste grátis', 0, 0, { tam: 220, lados: true })
    g.restore()
    escrever(g, 'e me conta o que achou', 540, 545, { tam: 62, peso: 800 })
    qrcode(g, qr, 540, 835, 440, entra(u, 0.6))
    escrever(g, 'Link na bio ou aponte a câmera', 540, 1118, { tam: 34, cor: COR.suave, alfa: entra(u, 1) })
    const a = entra(u, 1)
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
    escrever(g, 'Comente ou me chame no direct', 540, 1328, { tam: 50, peso: 800, cor: COR.ambarClaro, alfa: entra(u, 1.6) })
    escrever(g, 'Cadastro rápido · sua imagem não sai do celular', 540, 1398, { tam: 34, alfa: entra(u, 2.1) })
    escrever(g, 'CALISTENIA · FORÇA · YOGA · ALONGAMENTO · RESPIRAÇÃO', 540, 1482, { tam: 38, peso: 600, familia: 'Bahn', estreito: true, espaco: 2, cor: '#8ec0ff', alfa: entra(u, 2.6) })
    escrever(g, 'Com cuidado com a sua lombar', 540, 1548, { tam: 40, peso: 800, cor: COR.verde, alfa: entra(u, 3.1) })
    escrever(g, 'Não substitui avaliação profissional', 540, 1610, { tam: 28, cor: COR.suave, alfa: entra(u, 3.1) })
  }

  const cenas = [abertura, pontos, personal, forca, calma, lombar, acompanhamento, chamada]

  function cena(g, i, t) {
    g.drawImage(bg, 0, 0)
    cenas[i](g, t)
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
