// Servidor local e Edge sem janela, comandado pelo protocolo de depuração.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }

export function servir(pasta, porta, salvarEm = null) {
  const raiz = path.resolve(pasta)
  const servidor = createServer(async (pedido, resposta) => {
    // Só o gerador local grava, e apenas nomes simples dentro da pasta de destino.
    if (salvarEm && pedido.method === 'POST') {
      const nome = new URL(pedido.url, 'http://x').searchParams.get('nome') ?? ''
      if (!/^[a-z0-9_-]+\.(png|mp4)$/i.test(nome)) return resposta.writeHead(400).end()
      const partes = []
      for await (const parte of pedido) partes.push(parte)
      await writeFile(path.join(salvarEm, nome), Buffer.concat(partes))
      return resposta.writeHead(204).end()
    }
    const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname)
    const arquivo = path.join(raiz, caminho === '/' ? 'index.html' : caminho)
    if (!arquivo.startsWith(raiz)) return resposta.writeHead(403).end()
    try {
      const corpo = await readFile(arquivo)
      resposta.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' })
      resposta.end(corpo)
    } catch {
      resposta.writeHead(404).end()
    }
  })
  return new Promise((ok) => servidor.listen(porta, '127.0.0.1', () => ok(servidor)))
}

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

export async function abrirEdge(porta, perfil) {
  const processo = spawn(EDGE, [
    '--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank',
  ], { stdio: 'ignore' })
  let pagina
  for (let i = 0; i < 100 && !pagina; i++) {
    await espera(150)
    try {
      pagina = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find((a) => a.type === 'page')
    } catch {
      // ainda abrindo
    }
  }
  if (!pagina) {
    processo.kill()
    throw new Error('Edge não abriu')
  }
  const ws = new WebSocket(pagina.webSocketDebuggerUrl)
  await new Promise((ok, no) => {
    ws.onopen = ok
    ws.onerror = no
  })
  let id = 0
  const pendentes = new Map()
  const erros = []
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pendentes.has(m.id)) {
      const { ok, no } = pendentes.get(m.id)
      pendentes.delete(m.id)
      m.error ? no(new Error(m.error.message)) : ok(m.result)
    } else if (m.method === 'Runtime.exceptionThrown') {
      erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    }
  }
  const enviar = (method, params = {}) =>
    new Promise((ok, no) => {
      pendentes.set(++id, { ok, no })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const avaliar = async (expression) => {
    const r = await enviar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await enviar('Page.enable')
  await enviar('Runtime.enable')
  const fechar = async () => {
    // Fecha só o Edge aberto aqui.
    await Promise.race([enviar('Browser.close'), espera(2000)]).catch(() => {})
    ws.close()
    await espera(800)
    if (processo.exitCode === null) processo.kill()
    await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {})
  }
  return { enviar, avaliar, fechar, erros }
}
