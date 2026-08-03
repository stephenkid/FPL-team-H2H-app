import { NextResponse } from 'next/server'
import { getBootstrapLite } from '../../../../lib/team-h2h-service'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return NextResponse.json(await getBootstrapLite())
  } catch (error) {
    console.error('[api/team-h2h/bootstrap]', error)
    return NextResponse.json({ error: 'bootstrap unavailable' }, { status: 502 })
  }
}
