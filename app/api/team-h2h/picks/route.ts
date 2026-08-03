import { NextRequest, NextResponse } from 'next/server'
import { ClientInputError, getConfiguredEntriesPicks } from '../../../../lib/team-h2h-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    return NextResponse.json(await getConfiguredEntriesPicks(body?.entryIds))
  } catch (error) {
    if (error instanceof ClientInputError || error instanceof SyntaxError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error('[api/team-h2h/picks]', error)
    return NextResponse.json({ error: 'picks unavailable' }, { status: 502 })
  }
}
