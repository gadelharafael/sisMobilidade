// Monta a imagem do raio-X para a pessoa compartilhar. Só sai do aparelho se ela mandar.
import type { Achado } from '../analise/postura.ts'
import type { Fotos } from '../paginas/RaioX.tsx'

const FONTE = "'Plus Jakarta Sans Variable', sans-serif"

const imagem = async (url: string) => {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

export async function criarCartao(nota: number, ajustar: Achado[], fotos: Fotos) {
  const [frente, lado] = await Promise.all([imagem(fotos.frente), imagem(fotos.lado)])
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const g = c.getContext('2d')!
  const fundo = g.createLinearGradient(0, 0, 0, 1350)
  fundo.addColorStop(0, '#0d2358')
  fundo.addColorStop(1, '#040915')
  g.fillStyle = fundo
  g.fillRect(0, 0, 1080, 1350)

  const escrever = (texto: string, x: number, y: number, tamanho: number, peso = 700, cor = '#f2f6ff', alinhar: CanvasTextAlign = 'left') => {
    g.font = `${peso} ${tamanho}px ${FONTE}`
    g.fillStyle = cor
    g.textAlign = alinhar
    g.fillText(texto, x, y)
  }
  escrever('Raio-X da postura', 60, 112, 60, 800)
  escrever(new Date().toLocaleDateString('pt-BR'), 60, 162, 32, 600, '#b7c6e8')
  g.shadowColor = 'rgba(56, 189, 248, 0.8)'
  g.shadowBlur = 36
  escrever(`${nota}/10`, 1020, 140, 92, 800, '#7dd3fc', 'right')
  g.shadowBlur = 0

  for (const [i, [img, rotulo]] of ([[frente, 'De frente'], [lado, 'De lado']] as const).entries()) {
    const x = 108 + i * 468
    g.save()
    g.beginPath()
    g.roundRect(x, 195, 396, 660, 28)
    g.clip()
    g.drawImage(img, x, 195, 396, 660)
    g.restore()
    escrever(rotulo, x + 198, 898, 30, 800, '#b7c6e8', 'center')
  }

  const linhas = ajustar.length ? ajustar.slice(0, 5) : null
  if (!linhas) escrever('Tudo alinhado', 540, 1060, 48, 800, '#6ee7b7', 'center')
  linhas?.forEach((a, i) => {
    const y = 925 + i * 66
    g.fillStyle = 'rgba(255, 255, 255, 0.06)'
    g.beginPath()
    g.roundRect(60, y, 960, 60, 18)
    g.fill()
    g.fillStyle = a.nivel === 'forte' ? '#fb7185' : '#fbbf24'
    g.beginPath()
    g.arc(96, y + 30, 11, 0, Math.PI * 2)
    g.fill()
    escrever(a.nome, 126, y + 41, 32)
    escrever(a.valor, 990, y + 41, 32, 800, '#f2f6ff', 'right')
  })

  escrever('sisMobilidade · referência do app, não é diagnóstico', 540, 1310, 28, 600, '#b7c6e8', 'center')
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('sem imagem'))), 'image/png'))
  return new File([blob], 'raio-x-postura.png', { type: 'image/png' })
}

/** Abre o compartilhamento do celular; onde não existe, baixa o arquivo. */
export function enviarCartao(arquivo: File) {
  if (navigator.canShare?.({ files: [arquivo] })) {
    navigator.share({ files: [arquivo], title: 'Raio-X da postura' }).catch(() => {})
    return
  }
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = arquivo.name
  link.click()
  URL.revokeObjectURL(url)
}
