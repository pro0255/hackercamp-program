/**
 * Linkove ikony v duchu hackercamp.cz: ostre konce, stroke 2, bez zaobleni.
 * Velikost je v `em`, takze rostou se zvetsenim textu (A / A+ / A++).
 * Vzdy jen doplnek k textu - proto aria-hidden a focusable="false".
 */
type IconProps = { className?: string }

function Svg({ children, className }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 ${className ?? ''}`}
    >
      {children}
    </svg>
  )
}

/** Seznam: odrazky pod sebou. */
export function IconList(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h1M4 12h1M4 18h1M9 6h11M9 12h11M9 18h11" />
    </Svg>
  )
}

/** Timeline: sloupce stagi v mrizce casu. */
export function IconTimeline(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 4v16M3 9h18M3 15h18M9 4v16M15 4v16M21 4v16" />
    </Svg>
  )
}

export function IconSearch(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </Svg>
  )
}

export function IconStar({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <Svg {...props}>
      <path
        d="M12 3.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17.3l-5.4 2.9 1.1-6.1L3.2 9.9l6.1-.8L12 3.5z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </Svg>
  )
}

export function IconCalendar(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4" />
    </Svg>
  )
}

export function IconLink(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 14 20 4M15 4h5v5M14 13v6H4V9h6" />
    </Svg>
  )
}

/** Otevre se v novem okne. */
export function IconExternal(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14 4h6v6M20 4l-9 9M17 15v5H4V7h5" />
    </Svg>
  )
}

export function IconClock(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5.5l4 2" />
    </Svg>
  )
}

export function IconArrowRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Svg>
  )
}

/** Vysoky kontrast: pulena vypln kruhu. */
export function IconContrast(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function IconFilter(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 5h18l-7 8v6l-4-2v-4L3 5z" />
    </Svg>
  )
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12.5l5 5L20 6.5" />
    </Svg>
  )
}
