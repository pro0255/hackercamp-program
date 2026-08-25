'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { IconCheck, IconLink } from './icons'

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; count: number } | { kind: 'error'; message: string }

/** Stahne zdroj znovu, i kdyz cache jeste nevyprsela. */
export default function RefreshButton() {
  const router = useRouter()
  const [state, setState] = useState<State>({ kind: 'idle' })

  const refresh = async () => {
    setState({ kind: 'busy' })
    try {
      const res = await fetch('/api/program/refresh', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Načtení selhalo.' })
        return
      }
      setState({ kind: 'ok', count: data.count })
      router.refresh()
    } catch {
      setState({ kind: 'error', message: 'Načtení selhalo — zkus to znovu.' })
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={refresh}
        disabled={state.kind === 'busy'}
        className="flex min-h-12 items-center border-2 border-ink px-4 text-base font-bold text-ink transition hover:bg-ink hover:text-white disabled:opacity-50"
      >
        {state.kind === 'ok' ? <IconCheck className="mr-2 text-lg" /> : <IconLink className="mr-2 text-lg" />}
        {state.kind === 'busy' ? 'Načítám…' : 'Načíst zdroj znovu'}
      </button>
      <p aria-live="polite" className="mt-2 text-sm">
        {state.kind === 'ok' && <span className="text-body">Hotovo — načteno {state.count} položek.</span>}
        {state.kind === 'error' && <span className="font-bold text-hc-alert">{state.message}</span>}
      </p>
    </div>
  )
}
