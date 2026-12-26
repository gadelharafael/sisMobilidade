// O "folder": carrossel de 10 páginas para o feed (1080 × 1350) e uma versão de página única (1080 × 1920).
import { COR, caixa, celular, escrever, fundo, item, marca, pilulas, por, qrcode, recorte, selo, titulo } from './comum.js'
import { POSES, desenharCorpo } from './corpo.js'
import { AREAS } from './video.js'

const TEMAS = 'LOMBAR · CALISTENIA · YOGA · ACADEMIA · RESPIRAÇÃO · CORRIDA · BIKE'
const LOMBAR = ['Treinos montados sem saltos', 'Academia montada sem carga na coluna', 'Core no treino lombar e calistenia', 'Mostra os sinais para ver um médico']

export function criarFolder({ telas, icone, qr }) {
  const tela = (W, H, desenho) => {
    const c = new OffscreenCanvas(W, H)
    const g = c.getContext('2d')
    g.drawImage(fundo(W, H), 0, 0)
    desenho(g)
    return c
  }
  const pagina = (desenho) => tela(1080, 1350, desenho)
  const fila = (g, lista, cy, w, centros, legendaY) =>
    lista.forEach(([img, legenda, cor = COR.gelo], i) => {
      por(g, celular(img, w), centros[i], cy)
      escrever(g, legenda, centros[i], legendaY, { tam: 32, peso: 800, cor, largura: w + 20 })
    })
  const botaoLink = (g, y, alt = 88, tam = 42) => {
    caixa(g, 90, y - alt / 2, 900, alt, alt / 2)
    g.fillStyle = 'rgba(30,62,128,.65)'
    g.fill()
    g.lineWidth = 2.5
    g.strokeStyle = 'rgba(140,180,255,.75)'
    g.stroke()
    escrever(g, 'gadelharafael.github.io/sisMobilidade', 540, y + tam * 0.34, { tam, peso: 800, largura: 840 })
  }
  const demo = (g, y = 1330) => escrever(g, 'Telas com corpo de demonstração e dados de exemplo', 540, y, { tam: 22, cor: COR.suave })

  const paginas = {
    'folder-01-capa': () =>
      pagina((g) => {
        marca(g, icone, 540, 82, 42)
        titulo(g, 'Uma IA analisa', 540, 240, { tam: 140 })
        titulo(g, 'seu corpo ao vivo', 540, 366, { tam: 140, lados: true })
        desenharCorpo(g, POSES.abertos, { x: 294, y: 500, s: 345 })
        por(g, celular(telas.personal, 390), 770, 845)
        selo(g, 'DEMONSTRAÇÃO', 936, 425)
        escrever(g, TEMAS, 540, 1318, { tam: 36, peso: 600, familia: 'Bahn', estreito: true, espaco: 2, cor: '#8ec0ff' })
        escrever(g, 'arraste →', 312, 1248, { tam: 34, peso: 800, cor: COR.ambarClaro })
      }),
    'folder-02-montado': () =>
      pagina((g) => {
        titulo(g, 'Treino montado', 540, 158, { tam: 122 })
        titulo(g, 'para você', 540, 270, { tam: 130, lados: true })
        escrever(g, 'Pela idade, peso e altura: 15, 30 ou 45 min', 540, 336, { tam: 38, peso: 700 })
        fila(g, [[telas.dados, 'Seus dados'], [telas.monta30, 'Treino completo', COR.verde], [telas.video, 'Vídeo de cada um']], 772, 318, [192, 540, 888], 1188)
        pilulas(g, ['Leve, moderada ou forte', 'Narrado em português'], 1264, { tam: 34 })
      }),
    'folder-03-ia': () =>
      pagina((g) => {
        titulo(g, '33 pontos do corpo', 540, 160, { tam: 124, lados: true })
        escrever(g, 'A IA vê, conta e corrige pela câmera', 540, 236, { tam: 44, peso: 700 })
        fila(g, [[telas.personal, 'Acertou? Ela incentiva', COR.verde], [telas.correcao, 'Errou? Ela corrige', COR.rosa]], 758, 430, [292, 788], 1294)
        escrever(g, 'Telas do app com corpo de demonstração', 540, 1330, { tam: 22, cor: COR.suave })
      }),
    'folder-04-academia': () =>
      pagina((g) => {
        titulo(g, 'Personal online', 540, 170, { tam: 128, lados: true })
        escrever(g, 'Na academia: 73 exercícios e fichas prontas', 540, 250, { tam: 40, peso: 700 })
        fila(g, [[telas.lista, 'Escolha'], [telas.supino, 'Conta e corrige'], [telas.descanso, 'Sugere a carga']], 718, 318, [192, 540, 888], 1134)
        pilulas(g, ['Descanso narrado', 'Nota de 0 a 10', 'Vídeo ou ao vivo'], 1240, { tam: 34 })
        demo(g)
      }),
    'folder-05-corrida': () =>
      pagina((g) => {
        selo(g, 'NOVIDADE', 540, 62)
        titulo(g, 'Corrida e bike', 540, 184, { tam: 128, lados: true })
        escrever(g, 'Percurso no mapa e técnica avaliada pela IA', 540, 262, { tam: 40, peso: 700 })
        fila(g, [[telas.mapa3, 'Percurso no mapa', COR.verde], [telas.tecnica, 'Nota da técnica'], [telas.percurso, 'Salvo para rever']], 728, 318, [192, 540, 888], 1144)
        pilulas(g, ['GPS na rua', 'Alguém filma', 'Analisado no celular'], 1242, { tam: 34 })
        demo(g, 1322)
      }),
    'folder-06-raiox': () =>
      pagina((g) => {
        titulo(g, 'Raio-X', 540, 166, { tam: 118 })
        titulo(g, 'da postura', 540, 282, { tam: 130, lados: true })
        escrever(g, 'Foto de frente e de lado: nota e o que corrigir', 540, 350, { tam: 38, peso: 700 })
        fila(g, [[telas['raiox-camera'], 'Conta 3, 2, 1'], [telas.raiox, 'Seu resultado', COR.verde]], 782, 340, [316, 764], 1204)
        pilulas(g, ['3 exercícios em vídeo', 'Compara depois', 'Foto não é guardada'], 1272, { tam: 32 })
        escrever(g, 'Telas do app com corpo de demonstração', 540, 1334, { tam: 22, cor: COR.suave })
      }),
    'folder-07-yoga': () =>
      pagina((g) => {
        titulo(g, 'Calistenia, yoga', 540, 158, { tam: 118 })
        titulo(g, 'e respiração', 540, 268, { tam: 118, lados: true })
        fila(g, [[telas.video, 'Calistenia'], [telas.yoga, 'Yoga suave'], [telas.respiracao, 'Respiração']], 744, 318, [192, 540, 888], 1160)
        pilulas(g, ['Sem aparelho', 'Posturas suaves', 'Guiada por voz'], 1262, { tam: 34 })
      }),
    'folder-08-lombar': () =>
      pagina((g) => {
        titulo(g, 'Pensado para', 540, 158, { tam: 118 })
        titulo(g, 'a sua lombar', 540, 278, { tam: 140, lados: true })
        LOMBAR.forEach((s, i) => item(g, s, 165, 370 + i * 78, 1, { tam: 42 }))
        por(g, recorte(telas.alertas, AREAS.alertas, 600), 540, 990)
        escrever(g, 'Não substitui avaliação profissional', 540, 1322, { tam: 28, cor: COR.suave })
      }),
    'folder-09-acompanhamento': () =>
      pagina((g) => {
        titulo(g, 'Acompanhamento', 540, 158, { tam: 126 })
        titulo(g, 'completo', 540, 278, { tam: 140, lados: true })
        fila(g, [[telas.simetria, 'Direita × esquerda'], [telas.historico, 'Treinos e percursos']], 768, 394, [300, 780], 1262)
        escrever(g, 'Corpo de demonstração e histórico com dados de exemplo', 540, 1318, { tam: 24, cor: COR.suave })
      }),
    'folder-10-teste': () =>
      pagina((g) => {
        marca(g, icone, 540, 82, 42)
        titulo(g, 'Teste grátis', 540, 292, { tam: 210, lados: true })
        escrever(g, 'e me conta o que achou', 540, 372, { tam: 54, peso: 800 })
        qrcode(g, qr, 540, 624, 396)
        botaoLink(g, 892)
        ;['1. A câmera contou certo?', '2. O treino montado serviu para você?', '3. O que ficou confuso?'].forEach((s, i) => escrever(g, s, 540, 1010 + i * 60, { tam: 40, peso: 700 }))
        escrever(g, 'Comente ou me chame no direct', 540, 1226, { tam: 46, peso: 800, cor: COR.ambarClaro })
        escrever(g, 'Cadastro rápido · Não substitui avaliação profissional', 540, 1298, { tam: 28, cor: COR.suave })
      }),
  }

  paginas['folder-completo'] = () =>
    tela(1080, 1920, (g) => {
      marca(g, icone, 540, 66, 38)
      titulo(g, 'Uma IA analisa', 540, 196, { tam: 118 })
      titulo(g, 'seu corpo ao vivo', 540, 302, { tam: 118, lados: true })
      escrever(g, 'Lombar · Calistenia · Yoga · Academia · Respiração · Corrida · Bike', 540, 366, { tam: 34, peso: 700, largura: 1000 })
      escrever(g, 'Treino montado pela idade, peso e altura', 540, 416, { tam: 34, peso: 800, cor: COR.verde })
      const centros = [147, 409, 671, 933]
      fila(g, [[telas.monta30, 'Montado p/ você'], [telas.personal, 'Personal IA'], [telas.supino, 'Academia'], [telas.mapa3, 'Percurso']], 725, 240, centros, 1036)
      fila(g, [[telas.raiox, 'Raio-X'], [telas.video, 'Calistenia'], [telas.yoga, 'Yoga'], [telas.respiracao, 'Respiração']], 1350, 240, centros, 1661)
      qrcode(g, qr, 150, 1832, 150)
      escrever(g, 'Teste grátis e me conta o que achou', 258, 1801, { tam: 42, peso: 800, alinhar: 'left', largura: 780, cor: COR.ambarClaro })
      escrever(g, 'gadelharafael.github.io/sisMobilidade', 258, 1848, { tam: 36, peso: 700, alinhar: 'left', largura: 780 })
      escrever(g, 'Telas de demonstração · Não substitui avaliação profissional', 258, 1889, { tam: 24, alinhar: 'left', largura: 780, cor: COR.suave })
    })

  return paginas
}
