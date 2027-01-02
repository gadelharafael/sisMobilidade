// Gera o retrato do Professor usado no balão do app:   node avatar.mjs
import { spawnSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrirEdge, servir } from './navegador.mjs'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const previas = path.join(aqui, 'previas')
const app = path.resolve(aqui, '..', '..')
await mkdir(previas, { recursive: true })

const servidor = await servir(path.join(aqui, 'studio'), 5194, previas)
const edge = await abrirEdge(9331, path.join(aqui, 'perfil-avatar'))
try {
  await edge.enviar('Page.navigate', { url: 'http://127.0.0.1:5194/avatar.html' })
  for (let i = 0; i < 100 && !(await edge.avaliar('typeof window.retrato === "function"').catch(() => false)); i++) await new Promise((ok) => setTimeout(ok, 200))
  await edge.avaliar('retrato()')
  if (edge.erros.length) console.log('erros:', edge.erros.slice(0, 5))
} finally {
  await edge.fechar()
  servidor.close()
}
const png = path.join(previas, 'professor-avatar.png')
const py = `import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').resize((240, 240), Image.LANCZOS).save(sys.argv[2], quality=86, optimize=True, progressive=True)`
const r = spawnSync('python', ['-I', '-c', py, png, path.join(app, 'src', 'assets', 'professor-rosto.jpg')], { stdio: 'inherit' })
if (r.status) process.exit(r.status)
console.log('ok:', png)
process.exit(0)
