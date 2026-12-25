/** Dor de 0 (nenhuma) a 10 (a pior que já sentiu). */
export function EscalaDor({ valor, aoEscolher }: { valor: number | null; aoEscolher: (nota: number) => void }) {
  return (
    <div className="escala" role="group" aria-label="Dor de 0 a 10">
      {Array.from({ length: 11 }, (_, n) => (
        <button type="button" key={n} aria-pressed={valor === n} onClick={() => aoEscolher(n)}>
          {n}
        </button>
      ))}
      <span>sem dor</span>
      <span>pior dor</span>
    </div>
  )
}
