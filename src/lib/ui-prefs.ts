'use client'

/**
 * Uzivatelska nastaveni citelnosti (velikost textu, vysoky kontrast).
 * Externi store, aby se cetlo pres useSyncExternalStore - na serveru default,
 * klient si po hydrataci dotahne ulozene bez efektu a bez mismatchu.
 */
export type TextScale = 1 | 1.25 | 1.5
export type UiPrefs = { scale: TextScale; contrast: boolean }

const KEY = 'hc-ui-prefs'
const DEFAULT: UiPrefs = { scale: 1, contrast: false }

let cache: UiPrefs | null = null
const listeners = new Set<() => void>()

function read(): UiPrefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const parsed = JSON.parse(raw) as Partial<UiPrefs>
    const scale = ([1, 1.25, 1.5] as const).includes(parsed.scale as TextScale)
      ? (parsed.scale as TextScale)
      : DEFAULT.scale
    return { scale, contrast: Boolean(parsed.contrast) }
  } catch {
    return DEFAULT
  }
}

export function subscribe(onChange: () => void) {
  listeners.add(onChange)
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

export function getSnapshot(): UiPrefs {
  cache ??= read()
  return cache
}

export function getServerSnapshot(): UiPrefs {
  return DEFAULT
}

export function setPrefs(patch: Partial<UiPrefs>) {
  const next = { ...getSnapshot(), ...patch }
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
  listeners.forEach((l) => l())
}
