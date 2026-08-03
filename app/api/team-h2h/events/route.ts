import { NextResponse } from 'next/server'
import { fetchBootstrap } from '@/lib/fpl-client'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const bootstrap = await fetchBootstrap()
    const events = bootstrap.events.map((e: any) => ({
      id: e.id,
      deadline_time: e.deadline_time,
      name: e.name,
    }))
    return NextResponse.json(events)
  } catch (error) {
    console.error('[api/team-h2h/events]', error)
    return NextResponse.json({ error: 'events unavailable' }, { status: 502 })
  }
}
