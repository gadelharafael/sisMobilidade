import { useEffect } from 'react'

/** A tela do celular não pode apagar no meio do exercício. */
export function useTelaLigada() {
  useEffect(() => {
    let trava: WakeLockSentinel | null = null
    let ativo = true
    const pedir = () => {
      navigator.wakeLock
        ?.request('screen')
        .then((t) => {
          if (ativo) trava = t
          else void t.release()
        })
        .catch(() => {})
    }
    // O sistema solta a trava quando a pessoa sai do app; ao voltar, pede de novo.
    const voltou = () => {
      if (document.visibilityState === 'visible') pedir()
    }
    pedir()
    document.addEventListener('visibilitychange', voltou)
    return () => {
      ativo = false
      document.removeEventListener('visibilitychange', voltou)
      trava?.release().catch(() => {})
    }
  }, [])
}
