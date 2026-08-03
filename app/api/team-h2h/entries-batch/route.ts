import { NextRequest, NextResponse } from 'next/server'
import { fetchEntry } from '@/lib/fpl-client'

export const dynamic = 'force-dynamic'

// Batch fetch entry info for multiple IDs
export async function POST(req: NextRequest) {
  try {
    const { ids } = await req.json()

    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 20) {
      return NextResponse.json({ error: 'ids must be 1-20' }, { status: 400 })
    }

    const results = await Promise.all(
      ids.map(async (id: number) => {
        try {
          const entry = await fetchEntry(id)
          return {
            id: entry.id,
            name: entry.name,
            player_first_name: entry.player_first_name,
            player_last_name: entry.player_last_name,
          }
        } catch {
          return { id, name: null, player_first_name: null, player_last_name: null }
        }
      })
    )

    return NextResponse.json(results)
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
