import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// "npm run celular" publica na rede local com HTTPS, que o navegador exige para abrir a câmera.
export default defineConfig(({ mode }) => {
  const celular = mode === 'celular'
  return {
    plugins: [react(), celular && basicSsl()],
    server: { port: celular ? 5181 : 5180, strictPort: true, host: celular ? true : 'localhost' },
  }
})
