// Pacote do app só para as capturas: câmera simulada no lugar da IA e sem cadastro (nada sai daqui).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const simulador = path.join(aqui, 'simulador', 'modelo.ts')

export default defineConfig({
  root: path.resolve(aqui, '..', '..'),
  base: './',
  logLevel: 'warn',
  define: { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_CHAVE': '""' },
  plugins: [react(), { name: 'camera-simulada', enforce: 'pre', resolveId: (id) => (/(^|\/)modelo\.ts$/.test(id) ? simulador : null) }],
  build: { outDir: path.join(aqui, 'dist'), emptyOutDir: true },
})
