// Entra no lugar de src/pose/modelo.ts só no pacote das capturas: a pose vem da silhueta
// desenhada pela câmera simulada (window.__pose), sem baixar nem rodar o modelo de verdade.
// Precisa exportar os mesmos nomes do modelo de verdade, senão a captura não compila.
export type Variante = 'full' | 'lite'

const modelo = {
  separado: false,
  async analisar() {
    return { marcos: (window as unknown as { __pose?: object[] }).__pose ?? null, custo: 1 }
  },
}

export const variantePadrao = (): Variante => 'full'

export const carregarModelo = (_variante?: Variante) => Promise.resolve(modelo as never)
