// Reels de 1 minuto do Professor (formato UGC), para o Instagram:
//   node professor.mjs telas | tempos | previa 0,4,9 … | capa | video
// A voz fica em studio/voz-professor/ (gerada pelo voz-neural.py, voz brasileira do Piper). Depois de
// mudar uma fala: python -I voz-neural.py studio/falas-professor.json studio/voz-professor --ritmo 0.95
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrirEdge, servir } from './navegador.mjs'
import { FALAS } from './studio/professor-roteiro.js'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const studio = path.join(aqui, 'studio')
const app = path.resolve(aqui, '..', '..')
const [modo, ...argumentos] = process.argv.slice(2)
const destino = modo === 'previa' ? path.join(aqui, 'previas') : path.join(app, 'divulgacao')
const SITE = 'https://gadelharafael.github.io/sisMobilidade/'

if (modo === 'telas' || !existsSync(path.join(studio, 'telas-ugc', 'medidas.json'))) {
  const r = spawnSync(process.execPath, [path.join(aqui, 'captura.mjs'), 'ugc'], { cwd: aqui, stdio: 'inherit' })
  if (r.status) process.exit(r.status)
}
if (modo === 'telas') process.exit(0)

await mkdir(path.join(studio, 'fontes'), { recursive: true })
await mkdir(destino, { recursive: true })
await copyFile('C:/Windows/Fonts/bahnschrift.ttf', path.join(studio, 'fontes', 'bahnschrift.ttf'))
await copyFile(path.join(app, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'), path.join(studio, 'fontes', 'jakarta.woff2'))
await copyFile(path.join(app, 'public/icone-512.png'), path.join(studio, 'icone.png'))
await writeFile(path.join(studio, 'falas-professor.json'), JSON.stringify(FALAS, null, 2) + '\n')
const faltam = Object.keys(FALAS).filter((id) => !existsSync(path.join(studio, 'voz-professor', `${id}.wav`)))
if (faltam.length) throw new Error(`Faltam as falas ${faltam.join(', ')}: gere com o voz-neural.py.`)

// QR do endereço público (biblioteca que já vem junto do npm) e o símbolo do app para o agasalho.
const require = createRequire(import.meta.url)
const vendor = path.join(path.dirname(process.execPath), 'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode')
const QRCode = require(path.join(vendor, 'index.js'))
const nivel = require(path.join(vendor, 'QRErrorCorrectLevel.js'))
const qr = new QRCode(-1, nivel.M)
qr.addData(SITE)
qr.make()
const n = qr.getModuleCount()
const svg = await readFile(path.join(app, 'node_modules/@material-symbols/svg-500/rounded/accessibility_new-fill.svg'), 'utf8')
await writeFile(
  path.join(studio, 'professor.json'),
  JSON.stringify({
    logo: /\sd="([^"]+)"/.exec(svg)[1],
    qr: { linhas: Array.from({ length: n }, (_, l) => Array.from({ length: n }, (_, c) => (qr.isDark(l, c) ? '1' : '0')).join('')) },
  }),
)
await writeFile(path.join(studio, 'professor.html'), '<!doctype html><meta charset="utf-8"><title>Professor</title><script type="module" src="professor-ugc.js"></script>\n')

const servidor = await servir(studio, 5195, destino)
const edge = await abrirEdge(9332, path.join(aqui, 'perfil-professor'))
try {
  await edge.enviar('Page.navigate', { url: 'http://127.0.0.1:5195/professor.html' })
  for (let i = 0; i < 100 && !(await edge.avaliar('typeof window.gravar === "function"').catch(() => false)); i++) await new Promise((ok) => setTimeout(ok, 200))
  if (modo === 'previa') for (const grupo of argumentos) await edge.avaliar(`previa([${grupo}])`)
  if (modo === 'tempos') console.log(JSON.stringify(await edge.avaliar('tempos()')))
  if (modo === 'capa') await edge.avaliar('capa()')
  if (modo === 'video') console.log('vídeos:', JSON.stringify(await edge.avaliar('gravar()')))
  if (edge.erros.length) console.log('erros:', edge.erros.slice(0, 5))
  console.log('ok, em', destino)
} finally {
  await edge.fechar()
  servidor.close()
}
process.exit(0)
