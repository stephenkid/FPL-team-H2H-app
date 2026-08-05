import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { calculateTeamScore } from '@/lib/scoring'
import {
  rankPlayers,
  calculateIndividualFixtureResult,
  PlayerNetPoints,
} from '@/lib/individual-scoring'
import { TEAM_H2H_CONFIG } from '@/lib/team-h2h-config'
import { fetchEntryHistory } from '@/lib/fpl-client'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || (session.user as any)?.role !== 'admin') {
    return NextResponse.json({ error: '无权限' }, { status: 403 })
  }

  const { event } = await req.json()

  if (!event || !Number.isInteger(event) || event < 1 || event > 38) {
    return NextResponse.json({ error: '无效的 gameweek' }, { status: 400 })
  }

  // Check if already finalized
  const existing = await prisma.teamMatchResult.findFirst({ where: { event } })
  if (existing) {
    return NextResponse.json({ error: `GW${event} 已锁定` }, { status: 409 })
  }

  // Load teams from DB
  const teams = await prisma.team.findMany({
    include: { players: { orderBy: { id: 'asc' } } },
    orderBy: { id: 'asc' },
  })

  if (teams.length === 0) {
    return NextResponse.json({ error: '没有球队数据' }, { status: 400 })
  }

  // Load all player histories
  const allPlayerHistories = new Map<number, Map<number, { points: number; transferCost: number }>>()

  for (const team of teams) {
    for (const player of team.players) {
      try {
        const history = await fetchEntryHistory(player.entryId)
        const gwMap = new Map<number, { points: number; transferCost: number }>()
        history.current.forEach((gw) => {
          gwMap.set(gw.event, { points: gw.points, transferCost: gw.event_transfers_cost })
        })
        allPlayerHistories.set(player.entryId, gwMap)
      } catch {
        allPlayerHistories.set(player.entryId, new Map())
      }
    }
  }

  // Get fixtures for this event
  const fixtureList = TEAM_H2H_CONFIG.fixtures.find((f) => f.event === event)?.list
  if (!fixtureList) {
    return NextResponse.json({ error: `找不到 GW${event} 的赛程` }, { status: 400 })
  }

  // Get gameweek settings
  const gwSettings = await prisma.gameweekSetting.findMany({ where: { event } })
  // For teams without explicit settings, try previous
  const settingsMap = new Map<number, { benchIds: number[]; captainId: number }>()
  for (const team of teams) {
    const explicit = gwSettings.find((s) => s.teamId === team.id)
    if (explicit) {
      settingsMap.set(team.id, { benchIds: explicit.benchIds, captainId: explicit.captainId })
    } else {
      // Find most recent previous setting
      const prev = await prisma.gameweekSetting.findFirst({
        where: { teamId: team.id, event: { lt: event } },
        orderBy: { event: 'desc' },
      })
      if (prev) {
        settingsMap.set(team.id, { benchIds: prev.benchIds, captainId: prev.captainId })
      }
    }
  }

  const teamMatchResults: any[] = []
  const individualMatchResults: any[] = []

  for (const fixture of fixtureList) {
    const homeTeam = teams.find((t) => t.id === fixture.team_h)
    const awayTeam = teams.find((t) => t.id === fixture.team_a)
    if (!homeTeam || !awayTeam) continue

    // --- Team Competition Score ---
    const getPlayerScores = (team: typeof homeTeam) =>
      team.players.map((p) => {
        const gwData = allPlayerHistories.get(p.entryId)?.get(event)
        return { entryId: p.entryId, points: gwData?.points ?? 0, transferCost: gwData?.transferCost ?? 0 }
      })

    const homePlayerScores = getPlayerScores(homeTeam)
    const awayPlayerScores = getPlayerScores(awayTeam)

    const homeSetting = settingsMap.get(homeTeam.id)
    const awaySetting = settingsMap.get(awayTeam.id)

    const homeTeamResult = calculateTeamScore(homePlayerScores, homeSetting || null)
    const awayTeamResult = calculateTeamScore(awayPlayerScores, awaySetting || null)

    teamMatchResults.push({
      event,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      homeScore: homeTeamResult.totalScore,
      awayScore: awayTeamResult.totalScore,
    })

    // --- Individual Scoring ---
    // Build player histories for ranking
    const buildHistories = (team: typeof homeTeam) =>
      team.players.map((p) => {
        const history = allPlayerHistories.get(p.entryId) || new Map()
        const gwNetPoints = new Map<number, number>()
        history.forEach((val, gw) => {
          gwNetPoints.set(gw, val.points - val.transferCost)
        })
        return { entryId: p.entryId, gwNetPoints }
      })

    const homeHistories = buildHistories(homeTeam)
    const awayHistories = buildHistories(awayTeam)

    const homeRanked = rankPlayers(homeHistories, event)
    const awayRanked = rankPlayers(awayHistories, event)

    const homeGwScores: PlayerNetPoints[] = homeTeam.players.map((p) => {
      const gwData = allPlayerHistories.get(p.entryId)?.get(event)
      return { entryId: p.entryId, netPoints: (gwData?.points ?? 0) - (gwData?.transferCost ?? 0) }
    })
    const awayGwScores: PlayerNetPoints[] = awayTeam.players.map((p) => {
      const gwData = allPlayerHistories.get(p.entryId)?.get(event)
      return { entryId: p.entryId, netPoints: (gwData?.points ?? 0) - (gwData?.transferCost ?? 0) }
    })

    const indivResult = calculateIndividualFixtureResult(
      event, homeTeam.id, awayTeam.id, homeRanked, awayRanked, homeGwScores, awayGwScores
    )

    individualMatchResults.push({
      event,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      homeMatchupPoints: indivResult.homeMatchupPoints,
      awayMatchupPoints: indivResult.awayMatchupPoints,
      homeWins: indivResult.homeWins,
      awayWins: indivResult.awayWins,
      draws: indivResult.draws,
      homeBonusPoints: indivResult.homeBonusPoints,
      awayBonusPoints: indivResult.awayBonusPoints,
      homeTotalPoints: indivResult.homeTotalPoints,
      awayTotalPoints: indivResult.awayTotalPoints,
      matchups: indivResult.matchups,
      rankings: { home: homeRanked, away: awayRanked },
    })
  }

  // Store results
  await prisma.teamMatchResult.createMany({ data: teamMatchResults })
  await prisma.individualMatchResult.createMany({ data: individualMatchResults })

  return NextResponse.json({
    success: true,
    event,
    teamResults: teamMatchResults.length,
    individualResults: individualMatchResults.length,
  })
}
