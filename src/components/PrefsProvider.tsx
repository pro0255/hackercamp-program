'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { getServerSnapshot, getSnapshot, subscribe, type UiPrefs } from '@/lib/ui-prefs'

export function usePrefs(): UiPrefs {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/**
 * Prepise velikost zakladniho fontu a rezim kontrastu na <html>.
 * Vsechny rozmery v UI jsou v rem, takze se zvetsi cely layout, ne jen text.
 */
export default function PrefsProvider() {
  const { scale, contrast } = usePrefs()

  useEffect(() => {
    const root = document.documentElement
    root.style.fontSize = `${scale * 100}%`
    root.dataset.contrast = contrast ? 'more' : 'normal'
  }, [scale, contrast])

  return null
}
