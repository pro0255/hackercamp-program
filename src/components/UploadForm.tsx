'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; count: number } | { kind: 'error'; message: string }

export default function UploadForm() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [dragging, setDragging] = useState(false)

  const upload = async (file: File) => {
    setState({ kind: 'busy' })
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch('/api/program/upload', { method: 'POST', body })
      const data = await res.json()
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Nahrání selhalo.' })
        return
      }
      setState({ kind: 'ok', count: data.count })
      router.refresh()
    } catch {
      setState({ kind: 'error', message: 'Nahrání selhalo — zkus to znovu.' })
    }
  }

  return (
    <div className="mt-6">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files?.[0]
          if (file) upload(file)
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed p-10 text-center transition ${
          dragging ? 'border-hc-link bg-chip' : 'border-line hover:border-muted'
        }`}
      >
        <p className="text-sm font-bold text-ink">Přetáhni sem XLSX, nebo klikni a vyber</p>
        <p className="mt-1 text-xs text-muted">Program se ověří ještě před uložením.</p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload(file)
            e.target.value = ''
          }}
        />
      </div>

      {state.kind === 'busy' && <p className="mt-3 text-sm text-body">Zpracovávám…</p>}
      {state.kind === 'ok' && (
        <p className="mt-3 text-sm font-bold text-hc-blue">Hotovo — načteno {state.count} položek programu.</p>
      )}
      {state.kind === 'error' && <p className="mt-3 text-sm font-bold text-hc-red">{state.message}</p>}
    </div>
  )
}
