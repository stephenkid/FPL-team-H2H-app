import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Get all teams' gameweek settings for scoring (public, used by the main page)
export async function GET(req: NextRequest) {
  const event = parseInt(req.nextUrl.searchParams.get('event') || '0', 10)

  if (!event || event < 1 || event > 38) {
    return NextResponse.json({ error: '无效的 gameweek' }, { status: 400 })
  }

  const teams = await prisma.team.findMany({
    include: { players: true },
    orderBy: { id: 'asc' },
  })

  // Get settings for this event
  const settings = await prisma.gameweekSetting.findMany({
    where: { event },
  })

  // For teams without settings for this event, find their latest previous setting
  const teamsWithoutSetting = teams.filter(
    (t) => !settings.find((s) => s.teamId === t.id)
  )

  const fallbackSettings = await Promise.all(
    teamsWithoutSetting.map(async (team) => {
      const prev = await prisma.gameweekSetting.findFirst({
        where: { teamId: team.id, event: { lt: event } },
        orderBy: { event: 'desc' },
      })
      return prev
        ? { teamId: team.id, benchIds: prev.benchIds, captainId: prev.captainId, inherited: true }
        : { teamId: team.id, benchIds: [] as number[], captainId: null, inherited: false }
    })
  )

  // Merge
  const allSettings = teams.map((team) => {
    const explicit = settings.find((s) => s.teamId === team.id)
    if (explicit) {
      return { teamId: team.id, benchIds: explicit.benchIds, captainId: explicit.captainId, inherited: false }
    }
    const fallback = fallbackSettings.find((f) => f.teamId === team.id)
    return fallback || { teamId: team.id, benchIds: [] as number[], captainId: null, inherited: false }
  })

  return NextResponse.json(allSettings)
}
