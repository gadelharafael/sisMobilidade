// Entra no lugar de src/pose/modelo.ts só no pacote das capturas: a pose vem da silhueta
// desenhada pela câmera simulada (window.__pose), sem baixar nem rodar o modelo de verdade.
export type Variante = 'full' | 'lite'

const modelo = {
  detectForVideo() {
    const pose = (window as unknown as { __pose?: object[] }).__pose
    return { landmarks: pose ? [pose] : [] }
  },
}

export const carregarModelo = (_variante?: Variante) => Promise.resolve(modelo as never)
