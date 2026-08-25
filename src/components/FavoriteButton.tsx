'use client'

import { IconStar } from './icons'

export default function FavoriteButton({
  id,
  title,
  active,
  onToggle,
  full = false,
}: {
  id: string
  title: string
  active: boolean
  onToggle: (id: string) => void
  full?: boolean
}) {
  const label = active ? `Odebrat „${title}" z mého programu` : `Přidat „${title}" do mého programu`
  return (
    <button
      type="button"
      onClick={() => onToggle(id)}
      aria-pressed={active}
      className={`flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-2 border-2 font-bold transition ${
        full ? 'px-4 text-base' : 'px-2 text-xl'
      } ${active ? 'border-hc-star bg-hc-orange/15 text-hc-star' : 'border-line bg-surface text-body hover:bg-chip'}`}
    >
      <IconStar filled={active} className={full ? 'text-lg' : 'text-xl'} />
      {full ? (
        <span>{active ? 'V mém programu' : 'Přidat k sobě'}</span>
      ) : (
        /* ikona sama nic nerekne - nazev polozky dodame odecitacce */
        <span className="sr-only">{label}</span>
      )}
    </button>
  )
}
