import { NextRequest, NextResponse } from 'next/server'
import { ClientInputError, getConfiguredEntryInfo } from '../../../../lib/team-h2h-service'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const entryId = Number(request.nextUrl.searchParams.get('id'))
    return NextResponse.json(await getConfiguredEntryInfo(entryId))
  } catch (error) {
    if (error instanceof ClientInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error('[api/team-h2h/entries]', error)
    return NextResponse.json({ error: 'entry unavailable' }, { status: 502 })
  }
}
