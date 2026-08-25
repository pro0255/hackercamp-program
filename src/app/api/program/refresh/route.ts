import { NextResponse } from 'next/server'
import { refreshProgram } from '@/lib/source'

/** Vynuti stazeni zdroje znovu, bez cekani na vyprseni cache. */
export async function POST() {
  const { events, source, error } = await refreshProgram()
  return NextResponse.json(
    { ok: !error, count: events.length, source, error },
    { status: error ? 503 : 200 },
  )
}
