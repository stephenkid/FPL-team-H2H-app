/**
 * Individual Scoring Engine
 *
 * Rules:
 * - Each team has 10 players
 * - Players ranked 1-10 by cumulative net points over a rolling window
 * - Two teams' players matched by rank: #1 vs #1, ..., #10 vs #10
 * - Each matchup: win = 3, draw = 1, loss = 0
 * - Bonus: 7-9 wins → +2, sweep (10 wins) → +7 (+2 and +5)
 * - No captain/bench mechanics
 */

// --- Types ---

export interface PlayerNetPoints {
  entryId: number
  netPoints: number // points - transferCost for a single GW
}

export interface RankedPlayer {
  entryId: number
  rank: number // 1-10
  cumulativeNetPoints: number // sum over ranking window
}

export interface MatchupResult {
  rank: number
  homeEntryId: number
  homeNetPoints: number
  awayEntryId: number
  awayNetPoints: number
  outcome: 'home_win' | 'away_win' | 'draw'
}

export interface IndividualFixtureResult {
  event: number
  homeTeamId: number
  awayTeamId: number
  matchups: MatchupResult[]
  homeMatchupPoints: number
  awayMatchupPoints: number
  homeWins: number
  awayWins: number
  draws: number
  homeBonusPoints: number
  awayBonusPoints: number
  homeTotalPoints: number
  awayTotalPoints: number
}

export interface IndividualTableEntry {
  teamId: number
  played: number
  totalPoints: number
  matchupWins: number
  matchupDraws: number
  matchupLosses: number
  bonusPoints: number
  netPointsDiff: number
}

// --- Functions ---

/**
 * Calculate the ranking window range for a given event.
 * GW1: no window (use fallback)
 * GW2-5: window from 1 to N-1
 * GW6+: window from N-5 to N-1 (rolling 5)
 */
export function getRankingWindow(currentEvent: number): { start: number; end: number } | null {
  if (currentEvent <= 1) return null
  const end = currentEvent - 1
  const start = currentEvent <= 5 ? 1 : currentEvent - 5
  return { start, end }
}

/**
 * Rank players 1-10 by cumulative net points over the ranking window.
 * For GW1 (no window), fallback to entry ID ascending order.
 */
export function rankPlayers(
  playerHistories: Array<{ entryId: number; gwNetPoints: Map<number, number> }>,
  currentEvent: number
): RankedPlayer[] {
  if (playerHistories.length === 0) return []

  const window = getRankingWindow(currentEvent)

  if (!window) {
    // GW1 fallback: sort by entry ID ascending
    const sorted = [...playerHistories].sort((a, b) => a.entryId - b.entryId)
    return sorted.map((p, i) => ({
      entryId: p.entryId,
      rank: i + 1,
      cumulativeNetPoints: 0,
    }))
  }

  // Calculate cumulative net points over the window
  const withCumulative = playerHistories.map((p) => {
    let cumulative = 0
    for (let gw = window.start; gw <= window.end; gw++) {
      cumulative += p.gwNetPoints.get(gw) || 0
    }
    return { entryId: p.entryId, cumulativeNetPoints: cumulative }
  })

  // Sort descending by cumulative. Tiebreaker: most recent GW in window, then entry ID
  withCumulative.sort((a, b) => {
    if (b.cumulativeNetPoints !== a.cumulativeNetPoints) {
      return b.cumulativeNetPoints - a.cumulativeNetPoints
    }
    // Tiebreaker 1: most recent GW net points
    const aRecent = playerHistories.find((p) => p.entryId === a.entryId)!.gwNetPoints.get(window.end) || 0
    const bRecent = playerHistories.find((p) => p.entryId === b.entryId)!.gwNetPoints.get(window.end) || 0
    if (bRecent !== aRecent) {
      return bRecent - aRecent
    }
    // Tiebreaker 2: entry ID ascending (deterministic)
    return a.entryId - b.entryId
  })

  return withCumulative.map((p, i) => ({
    entryId: p.entryId,
    rank: i + 1,
    cumulativeNetPoints: p.cumulativeNetPoints,
  }))
}

/**
 * Calculate all 10 matchup results for a fixture.
 * Players are paired by rank position.
 */
export function calculateMatchups(
  homeRanked: RankedPlayer[],
  awayRanked: RankedPlayer[],
  homeGwScores: PlayerNetPoints[],
  awayGwScores: PlayerNetPoints[]
): MatchupResult[] {
  const matchups: MatchupResult[] = []

  for (let rank = 1; rank <= Math.min(homeRanked.length, awayRanked.length, 10); rank++) {
    const homePlayer = homeRanked.find((p) => p.rank === rank)
    const awayPlayer = awayRanked.find((p) => p.rank === rank)

    if (!homePlayer || !awayPlayer) continue

    const homeScore = homeGwScores.find((s) => s.entryId === homePlayer.entryId)
    const awayScore = awayGwScores.find((s) => s.entryId === awayPlayer.entryId)

    const homeNetPoints = homeScore?.netPoints ?? 0
    const awayNetPoints = awayScore?.netPoints ?? 0

    let outcome: 'home_win' | 'away_win' | 'draw'
    if (homeNetPoints > awayNetPoints) {
      outcome = 'home_win'
    } else if (homeNetPoints < awayNetPoints) {
      outcome = 'away_win'
    } else {
      outcome = 'draw'
    }

    matchups.push({
      rank,
      homeEntryId: homePlayer.entryId,
      homeNetPoints,
      awayEntryId: awayPlayer.entryId,
      awayNetPoints,
      outcome,
    })
  }

  return matchups
}

/**
 * Calculate bonus points based on win count.
 * 0-6 wins: 0 bonus
 * 7-9 wins: +2 bonus
 * 10 wins (sweep): +7 bonus (2+5)
 */
export function calculateBonusPoints(wins: number): number {
  if (wins >= 10) return 7
  if (wins >= 7) return 2
  return 0
}

/**
 * Calculate full individual fixture result.
 */
export function calculateIndividualFixtureResult(
  event: number,
  homeTeamId: number,
  awayTeamId: number,
  homeRanked: RankedPlayer[],
  awayRanked: RankedPlayer[],
  homeGwScores: PlayerNetPoints[],
  awayGwScores: PlayerNetPoints[]
): IndividualFixtureResult {
  const matchups = calculateMatchups(homeRanked, awayRanked, homeGwScores, awayGwScores)

  let homeWins = 0
  let awayWins = 0
  let draws = 0
  let homeMatchupPoints = 0
  let awayMatchupPoints = 0

  matchups.forEach((m) => {
    if (m.outcome === 'home_win') {
      homeWins++
      homeMatchupPoints += 3
    } else if (m.outcome === 'away_win') {
      awayWins++
      awayMatchupPoints += 3
    } else {
      draws++
      homeMatchupPoints += 1
      awayMatchupPoints += 1
    }
  })

  const homeBonusPoints = calculateBonusPoints(homeWins)
  const awayBonusPoints = calculateBonusPoints(awayWins)

  return {
    event,
    homeTeamId,
    awayTeamId,
    matchups,
    homeMatchupPoints,
    awayMatchupPoints,
    homeWins,
    awayWins,
    draws,
    homeBonusPoints,
    awayBonusPoints,
    homeTotalPoints: homeMatchupPoints + homeBonusPoints,
    awayTotalPoints: awayMatchupPoints + awayBonusPoints,
  }
}

/**
 * Build the full league table from all fixture results.
 */
export function buildIndividualLeagueTable(
  fixtureResults: IndividualFixtureResult[]
): IndividualTableEntry[] {
  const table = new Map<number, IndividualTableEntry>()

  const getOrCreate = (teamId: number): IndividualTableEntry => {
    if (!table.has(teamId)) {
      table.set(teamId, {
        teamId,
        played: 0,
        totalPoints: 0,
        matchupWins: 0,
        matchupDraws: 0,
        matchupLosses: 0,
        bonusPoints: 0,
        netPointsDiff: 0,
      })
    }
    return table.get(teamId)!
  }

  fixtureResults.forEach((result) => {
    const home = getOrCreate(result.homeTeamId)
    const away = getOrCreate(result.awayTeamId)

    home.played++
    away.played++

    home.totalPoints += result.homeTotalPoints
    away.totalPoints += result.awayTotalPoints

    home.matchupWins += result.homeWins
    home.matchupDraws += result.draws
    home.matchupLosses += result.awayWins

    away.matchupWins += result.awayWins
    away.matchupDraws += result.draws
    away.matchupLosses += result.homeWins

    home.bonusPoints += result.homeBonusPoints
    away.bonusPoints += result.awayBonusPoints

    // Net points diff from matchups
    const homeNetDiff = result.matchups.reduce((sum, m) => sum + m.homeNetPoints - m.awayNetPoints, 0)
    home.netPointsDiff += homeNetDiff
    away.netPointsDiff -= homeNetDiff
  })

  // Sort: totalPoints desc, then matchupWins desc, then netPointsDiff desc
  return Array.from(table.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    if (b.matchupWins !== a.matchupWins) return b.matchupWins - a.matchupWins
    return b.netPointsDiff - a.netPointsDiff
  })
}
