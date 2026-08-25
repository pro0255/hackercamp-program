import { NextResponse } from 'next/server'
import { loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

/** Program jako JSON - pro pripadne dalsi klienty (mobil, TV panel v arealu). */
export async function GET() {
  const program = await loadProgram()
  return NextResponse.json(program, { status: program.error ? 503 : 200 })
}
