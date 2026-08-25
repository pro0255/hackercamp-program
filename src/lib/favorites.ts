'use client'

/**
 * "Muj program" v localStorage. Jako externi store, aby slo cist pres
 * useSyncExternalStore - na serveru vraci prazdno, klient si hned po hydrataci
 * dotahne ulozeny stav bez efektu a bez mismatchu.
 */
const KEY = 'hc-favorites'
const EMPTY: ReadonlySet<string> = new Set()

let cache: ReadonlySet<string> | null = null
const listeners = new Set<() => void>()

function read(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? new Set(JSON.parse(raw) as string[]) : EMPTY
  } catch {
    return EMPTY
  }
}

function emit() {
  listeners.forEach((l) => l())
}

export function subscribe(onChange: () => void) {
  listeners.add(onChange)
  // zmena v jinem tabu / okne
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      onChange()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onStorage)
  }
}

/** Musi vracet stabilni referenci, dokud se nic nezmenilo. */
export function getSnapshot(): ReadonlySet<string> {
  cache ??= read()
  return cache
}

export function getServerSnapshot(): ReadonlySet<string> {
  return EMPTY
}

export function toggleFavorite(id: string) {
  const next = new Set(getSnapshot())
  if (next.has(id)) next.delete(id)
  else next.add(id)
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]))
  } catch {}
  emit()
}
