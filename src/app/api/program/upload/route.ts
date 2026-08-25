import { NextResponse } from 'next/server'
import { ProgramParseError } from '@/lib/parseProgram'
import { saveUpload } from '@/lib/source'

const MAX_BYTES = 20 * 1024 * 1024

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null)
  const file = form?.get('file')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Chybí soubor.' }, { status: 400 })
  }
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    return NextResponse.json({ error: 'Nahraj prosím .xlsx soubor.' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Soubor je větší než 20 MB.' }, { status: 413 })
  }

  try {
    const count = await saveUpload(Buffer.from(await file.arrayBuffer()))
    return NextResponse.json({ ok: true, count, name: file.name })
  } catch (e) {
    const message = e instanceof ProgramParseError ? e.message : 'Soubor se nepodařilo zpracovat.'
    return NextResponse.json({ error: message }, { status: 422 })
  }
}
