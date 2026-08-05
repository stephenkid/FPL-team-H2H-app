import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import {
  getRankingWindow,
  rankPlayers,
  calculateMatchups,
  calculateBonusPoints,
  calculateIndividualFixtureResult,
  buildIndividualLeagueTable,
  RankedPlayer,
  PlayerNetPoints,
} from './individual-scoring'

// Helper: generate 10 player histories with random GW net points
function generatePlayerHistories(events: number[]) {
  return Array.from({ length: 10 }, (_, i) => {
    const gwNetPoints = new Map<number, number>()
    events.forEach((e) => gwNetPoints.set(e, Math.floor(Math.random() * 100) - 10))
    return { entryId: i + 1, gwNetPoints }
  })
}

function makeRanked(count: number): RankedPlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    entryId: i + 1,
    rank: i + 1,
    cumulativeNetPoints: 100 - i * 10,
  }))
}

describe('getRankingWindow', () => {
  it('GW1 returns null', () => {
    expect(getRankingWindow(1)).toBeNull()
  })

  it('GW2 returns {1, 1}', () => {
    expect(getRankingWindow(2)).toEqual({ start: 1, end: 1 })
  })

  it('GW5 returns {1, 4}', () => {
    expect(getRankingWindow(5)).toEqual({ start: 1, end: 4 })
  })

  it('GW6 returns {1, 5}', () => {
    expect(getRankingWindow(6)).toEqual({ start: 1, end: 5 })
  })

  it('GW7 returns {2, 6}', () => {
    expect(getRankingWindow(7)).toEqual({ start: 2, end: 6 })
  })

  it('GW38 returns {33, 37}', () => {
    expect(getRankingWindow(38)).toEqual({ start: 33, end: 37 })
  })

  // Property: window correctness
  it('Property 1: ranking window correctness', () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 38 }), (event) => {
        const window = getRankingWindow(event)!
        expect(window.end).toBe(event - 1)
        expect(window.start).toBe(Math.max(1, event - 5))
        expect(window.end - window.start + 1).toBeLessThanOrEqual(5)
        expect(window.end - window.start + 1).toBeGreaterThanOrEqual(1)
      }),
      { numRuns: 100 }
    )
  })
})

describe('rankPlayers', () => {
  it('GW1 fallback: sorts by entry ID ascending', () => {
    const players = [
      { entryId: 50, gwNetPoints: new Map() },
      { entryId: 10, gwNetPoints: new Map() },
      { entryId: 30, gwNetPoints: new Map() },
    ]
    const result = rankPlayers(players, 1)
    expect(result[0].entryId).toBe(10)
    expect(result[0].rank).toBe(1)
    expect(result[1].entryId).toBe(30)
    expect(result[2].entryId).toBe(50)
  })

  it('ranks by cumulative net points descending', () => {
    const players = [
      { entryId: 1, gwNetPoints: new Map([[1, 50]]) },
      { entryId: 2, gwNetPoints: new Map([[1, 80]]) },
      { entryId: 3, gwNetPoints: new Map([[1, 60]]) },
    ]
    const result = rankPlayers(players, 2) // window: GW1 only
    expect(result[0].entryId).toBe(2) // 80 pts, rank 1
    expect(result[1].entryId).toBe(3) // 60 pts, rank 2
    expect(result[2].entryId).toBe(1) // 50 pts, rank 3
  })

  it('uses rolling window for GW6+', () => {
    const players = [
      { entryId: 1, gwNetPoints: new Map([[1, 100], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10]]) },
      { entryId: 2, gwNetPoints: new Map([[1, 10], [2, 50], [3, 50], [4, 50], [5, 50], [6, 50]]) },
    ]
    // GW7: window is GW2-6
    const result = rankPlayers(players, 7)
    // Player 1: 10+10+10+10+10 = 50
    // Player 2: 50+50+50+50+50 = 250
    expect(result[0].entryId).toBe(2)
    expect(result[0].cumulativeNetPoints).toBe(250)
  })

  // Property 2: valid unique sorted ranks
  it('Property 2: produces valid sorted unique ranks', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 38 }),
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        (event, scores) => {
          const players = scores.map((s, i) => ({
            entryId: i + 1,
            gwNetPoints: new Map([[event - 1, s]]),
          }))
          const result = rankPlayers(players, event)
          expect(result).toHaveLength(10)
          const ranks = result.map((r) => r.rank).sort((a, b) => a - b)
          expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
          // Cumulative descending (or equal)
          for (let i = 0; i < result.length - 1; i++) {
            expect(result[i].cumulativeNetPoints).toBeGreaterThanOrEqual(result[i + 1].cumulativeNetPoints)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})

describe('calculateMatchups', () => {
  it('pairs by rank and determines outcomes', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    const homeScores: PlayerNetPoints[] = home.map((p) => ({ entryId: p.entryId, netPoints: p.rank * 10 }))
    const awayScores: PlayerNetPoints[] = away.map((p) => ({ entryId: p.entryId, netPoints: p.rank * 5 }))

    const matchups = calculateMatchups(home, away, homeScores, awayScores)
    expect(matchups).toHaveLength(10)
    matchups.forEach((m) => {
      expect(m.outcome).toBe('home_win') // home always has double
    })
  })

  it('handles draws correctly', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    const scores: PlayerNetPoints[] = Array.from({ length: 10 }, (_, i) => ({ entryId: i + 1, netPoints: 50 }))

    const matchups = calculateMatchups(home, away, scores, scores)
    matchups.forEach((m) => {
      expect(m.outcome).toBe('draw')
    })
  })

  // Property 3: matchup structure invariant
  it('Property 3: exactly 10 matchups with unique ranks', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        (homeScoresArr, awayScoresArr) => {
          const home = makeRanked(10)
          const away = makeRanked(10)
          const homeScores = home.map((p, i) => ({ entryId: p.entryId, netPoints: homeScoresArr[i] }))
          const awayScores = away.map((p, i) => ({ entryId: p.entryId, netPoints: awayScoresArr[i] }))

          const matchups = calculateMatchups(home, away, homeScores, awayScores)
          expect(matchups).toHaveLength(10)
          const ranks = matchups.map((m) => m.rank).sort((a, b) => a - b)
          expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
        }
      ),
      { numRuns: 100 }
    )
  })

  // Property 4: matchup scoring rule
  it('Property 4: scoring rule consistency', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        (homeScoresArr, awayScoresArr) => {
          const home = makeRanked(10)
          const away = makeRanked(10)
          const homeScores = home.map((p, i) => ({ entryId: p.entryId, netPoints: homeScoresArr[i] }))
          const awayScores = away.map((p, i) => ({ entryId: p.entryId, netPoints: awayScoresArr[i] }))

          const matchups = calculateMatchups(home, away, homeScores, awayScores)
          let homeTotal = 0
          let awayTotal = 0
          let homeWins = 0
          let awayWins = 0
          let draws = 0

          matchups.forEach((m) => {
            if (m.outcome === 'home_win') { homeTotal += 3; homeWins++ }
            else if (m.outcome === 'away_win') { awayTotal += 3; awayWins++ }
            else { homeTotal += 1; awayTotal += 1; draws++ }
          })

          expect(homeTotal + awayTotal).toBe(3 * (homeWins + awayWins) + 2 * draws)
          expect(homeWins + awayWins + draws).toBe(10)
        }
      ),
      { numRuns: 100 }
    )
  })
})

describe('calculateBonusPoints', () => {
  it('0-6 wins: 0 bonus', () => {
    for (let i = 0; i <= 6; i++) {
      expect(calculateBonusPoints(i)).toBe(0)
    }
  })

  it('7-9 wins: +2 bonus', () => {
    expect(calculateBonusPoints(7)).toBe(2)
    expect(calculateBonusPoints(8)).toBe(2)
    expect(calculateBonusPoints(9)).toBe(2)
  })

  it('10 wins (sweep): +7 bonus', () => {
    expect(calculateBonusPoints(10)).toBe(7)
  })

  // Property 6: monotonically non-decreasing
  it('Property 6: bonus is monotonically non-decreasing', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), (wins) => {
        if (wins > 0) {
          expect(calculateBonusPoints(wins)).toBeGreaterThanOrEqual(calculateBonusPoints(wins - 1))
        }
      }),
      { numRuns: 100 }
    )
  })
})

describe('calculateIndividualFixtureResult', () => {
  it('full sweep example', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    // Home always scores higher
    const homeScores = home.map((p) => ({ entryId: p.entryId, netPoints: 100 }))
    const awayScores = away.map((p) => ({ entryId: p.entryId, netPoints: 50 }))

    const result = calculateIndividualFixtureResult(1, 1, 2, home, away, homeScores, awayScores)

    expect(result.homeWins).toBe(10)
    expect(result.awayWins).toBe(0)
    expect(result.draws).toBe(0)
    expect(result.homeMatchupPoints).toBe(30) // 10 × 3
    expect(result.awayMatchupPoints).toBe(0)
    expect(result.homeBonusPoints).toBe(7)   // sweep
    expect(result.awayBonusPoints).toBe(0)
    expect(result.homeTotalPoints).toBe(37)  // 30 + 7
    expect(result.awayTotalPoints).toBe(0)
  })

  it('all draws example', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    const scores = home.map((p) => ({ entryId: p.entryId, netPoints: 50 }))

    const result = calculateIndividualFixtureResult(1, 1, 2, home, away, scores, scores)

    expect(result.homeWins).toBe(0)
    expect(result.awayWins).toBe(0)
    expect(result.draws).toBe(10)
    expect(result.homeMatchupPoints).toBe(10)
    expect(result.awayMatchupPoints).toBe(10)
    expect(result.homeBonusPoints).toBe(0)
    expect(result.awayBonusPoints).toBe(0)
    expect(result.homeTotalPoints).toBe(10)
    expect(result.awayTotalPoints).toBe(10)
  })

  // Property 7: total points = matchup + bonus
  it('Property 7: fixture total points composition', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        (homeArr, awayArr) => {
          const home = makeRanked(10)
          const away = makeRanked(10)
          const homeScores = home.map((p, i) => ({ entryId: p.entryId, netPoints: homeArr[i] }))
          const awayScores = away.map((p, i) => ({ entryId: p.entryId, netPoints: awayArr[i] }))

          const result = calculateIndividualFixtureResult(1, 1, 2, home, away, homeScores, awayScores)

          expect(result.homeTotalPoints).toBe(result.homeMatchupPoints + result.homeBonusPoints)
          expect(result.awayTotalPoints).toBe(result.awayMatchupPoints + result.awayBonusPoints)
          expect(result.homeMatchupPoints).toBe(result.homeWins * 3 + result.draws * 1)
          expect(result.awayMatchupPoints).toBe(result.awayWins * 3 + result.draws * 1)
        }
      ),
      { numRuns: 100 }
    )
  })
})

describe('buildIndividualLeagueTable', () => {
  it('accumulates points from multiple fixtures', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    const homeScores = home.map((p) => ({ entryId: p.entryId, netPoints: 100 }))
    const awayScores = away.map((p) => ({ entryId: p.entryId, netPoints: 50 }))

    const result1 = calculateIndividualFixtureResult(1, 1, 2, home, away, homeScores, awayScores)
    const result2 = calculateIndividualFixtureResult(2, 2, 1, home, away, awayScores, homeScores)

    const table = buildIndividualLeagueTable([result1, result2])

    const team1 = table.find((t) => t.teamId === 1)!
    const team2 = table.find((t) => t.teamId === 2)!

    expect(team1.played).toBe(2)
    expect(team2.played).toBe(2)
    // GW1: team1 home sweep (37), GW2: team1 away sweep (37)
    expect(team1.totalPoints).toBe(74)
    expect(team2.totalPoints).toBe(0)
  })

  it('sorts by totalPoints descending', () => {
    const home = makeRanked(10)
    const away = makeRanked(10)
    const homeScores = home.map((p) => ({ entryId: p.entryId, netPoints: 100 }))
    const awayScores = away.map((p) => ({ entryId: p.entryId, netPoints: 50 }))

    const result = calculateIndividualFixtureResult(1, 1, 2, home, away, homeScores, awayScores)
    const table = buildIndividualLeagueTable([result])

    expect(table[0].teamId).toBe(1)
    expect(table[1].teamId).toBe(2)
  })

  // Property 8: league table accumulation
  it('Property 8: table totalPoints equals sum of fixture points', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        fc.array(fc.integer({ min: -20, max: 150 }), { minLength: 10, maxLength: 10 }),
        (homeArr, awayArr) => {
          const home = makeRanked(10)
          const away = makeRanked(10)
          const homeScores = home.map((p, i) => ({ entryId: p.entryId, netPoints: homeArr[i] }))
          const awayScores = away.map((p, i) => ({ entryId: p.entryId, netPoints: awayArr[i] }))

          const r1 = calculateIndividualFixtureResult(1, 1, 2, home, away, homeScores, awayScores)
          const r2 = calculateIndividualFixtureResult(2, 2, 1, home, away, awayScores, homeScores)

          const table = buildIndividualLeagueTable([r1, r2])
          const team1 = table.find((t) => t.teamId === 1)!

          // Team 1's total = homeTotalPoints from r1 + awayTotalPoints from r2
          expect(team1.totalPoints).toBe(r1.homeTotalPoints + r2.awayTotalPoints)
        }
      ),
      { numRuns: 100 }
    )
  })
})
