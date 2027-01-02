// O retrato do Professor para o balão do app (gerado por avatar.mjs).
import { boneco } from './professor.js'
import { salvar } from './professor-gravacao.js'

window.retrato = async () => {
  const { logo } = await (await fetch('professor.json')).json()
  const c = new OffscreenCanvas(720, 720)
  const g = c.getContext('2d')
  const fundo = g.createRadialGradient(360, 250, 40, 360, 360, 520)
  fundo.addColorStop(0, '#2563eb')
  fundo.addColorStop(1, '#0a1f4d')
  g.fillStyle = fundo
  g.fillRect(0, 0, 720, 720)
  g.translate(360, 392)
  g.scale(1.06, 1.06)
  boneco(g, { logo: new Path2D(logo), boca: 0.2, sorriso: 0.9, sobrancelha: 0.45, giro: [0.1, 0.02, -0.03] })
  await salvar('professor-avatar.png', await c.convertToBlob({ type: 'image/png' }))
}
