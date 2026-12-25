// Compila o site e envia para o branch gh-pages, que o GitHub Pages publica.
import { execFileSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(raiz, 'dist')

const rodar = (comando, args, cwd = raiz) => execFileSync(comando, args, { cwd, stdio: 'inherit' })
const git = (...args) => execFileSync('git', args, { cwd: raiz }).toString().trim()
const node = (...args) => rodar(process.execPath, args)

const remoto = git('remote', 'get-url', 'origin')
const [dono, repositorio] = remoto.replace(/\.git$/, '').split('/').slice(-2)
const autor = ['-c', `user.name=${git('config', 'user.name')}`, '-c', `user.email=${git('config', 'user.email')}`]

node('scripts/copiar-mediapipe.mjs')
node('node_modules/typescript/bin/tsc', '--noEmit')
node('node_modules/vite/bin/vite.js', 'build', `--base=/${repositorio}/`)
writeFileSync(join(dist, '.nojekyll'), '')

// O branch gh-pages guarda só o resultado da compilação, por isso é recriado a cada publicação.
rmSync(join(dist, '.git'), { recursive: true, force: true })
const gitNoSite = (...args) => rodar('git', ['-c', 'core.autocrlf=false', ...autor, ...args], dist)
gitNoSite('init', '-q', '-b', 'gh-pages')
gitNoSite('add', '-A')
gitNoSite('commit', '-q', '-m', 'Publica o site')
gitNoSite('push', '-f', remoto, 'gh-pages')
rmSync(join(dist, '.git'), { recursive: true, force: true })

console.log(`\nEnviado. Em um ou dois minutos: https://${dono}.github.io/${repositorio}/`)
