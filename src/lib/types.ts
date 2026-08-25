export type Event = {
  id: string
  day: string
  dayIndex: number
  start: number
  end: number
  /** napr. "10:15 – 12:00" */
  timeLabel: string
  stage: string
  title: string
  speaker: string
  handle: string
  slackUrl: string
  description: string
}

export type ProgramSource = {
  /** odkud se data vzala - zobrazuje se v hlavicce a na /admin */
  origin: 'drive' | 'url' | 'upload' | 'none'
  label: string
  updatedAt: string | null
}

export type Program = {
  events: Event[]
  source: ProgramSource
  error: string | null
}
