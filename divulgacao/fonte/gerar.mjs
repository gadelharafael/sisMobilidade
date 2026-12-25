// node gerar.mjs previa 0.1,2,3.5 ... | imagens | video
import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrirEdge, servir } from './navegador.mjs'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const studio = path.join(aqui, 'studio')
const app = path.resolve(aqui, '..', '..')
const [modo, ...argumentos] = process.argv.slice(2)
const destino = modo === 'previa' ? path.join(aqui, 'previas') : path.join(app, 'divulgacao')

await mkdir(path.join(studio, 'fontes'), { recursive: true })
await mkdir(destino, { recursive: true })
await cp(path.join(aqui, 'telas'), path.join(studio, 'telas'), { recursive: true })
await copyFile('C:/Windows/Fonts/bahnschrift.ttf', path.join(studio, 'fontes', 'bahnschrift.ttf'))
await copyFile(path.join(app, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'), path.join(studio, 'fontes', 'jakarta.woff2'))
await copyFile(path.join(app, 'public/icone-512.png'), path.join(studio, 'icone.png'))

// QR do endereço público, com a biblioteca que já vem junto do npm.
const require = createRequire(import.meta.url)
const vendor = path.join(path.dirname(process.execPath), 'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode')
const QRCode = require(path.join(vendor, 'index.js'))
const nivel = require(path.join(vendor, 'QRErrorCorrectLevel.js'))
const qr = new QRCode(-1, nivel.M)
qr.addData('https://gadelharafael.github.io/sisMobilidade/')
qr.make()
const n = qr.getModuleCount()
await writeFile(path.join(studio, 'qr.json'), JSON.stringify({ linhas: Array.from({ length: n }, (_, l) => Array.from({ length: n }, (_, c) => (qr.isDark(l, c) ? '1' : '0')).join('')) }))

const servidor = await servir(studio, 5197, destino)
const edge = await abrirEdge(9335, path.join(aqui, 'perfil-gerar'))
try {
  await edge.enviar('Page.navigate', { url: 'http://127.0.0.1:5197/index.html' })
  for (let i = 0; i < 50 && !(await edge.avaliar('typeof window.gravar === "function"').catch(() => false)); i++) await new Promise((ok) => setTimeout(ok, 200))
  if (modo === 'previa') for (const grupo of argumentos) await edge.avaliar(`previa([${grupo}])`)
  if (modo === 'imagens') console.log('imagens:', await edge.avaliar('imagens()'))
  if (modo === 'video') console.log('vídeo:', JSON.stringify(await edge.avaliar('gravar()')))
  if (edge.erros.length) console.log('erros:', edge.erros.slice(0, 5))
  console.log('ok, em', destino)
} finally {
  await edge.fechar()
  servidor.close()
}
