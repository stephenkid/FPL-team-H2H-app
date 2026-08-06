import { describe, it, expect } from 'vitest'
import { calculateTeamScore, PlayerScore, GameweekSetting } from './scoring'
import {
  rankPlayers,
  calculateIndividualFixtureResult,
  buildIndividualLeagueTable,
  PlayerNetPoints,
} from './individual-scoring'

/**
 * Integration test: simulate a full GW fixture between 葱明鬼 fc (team 6) and 椰联 (team 10)
 * with mock data to verify both team and individual scoring end-to-end.
 */

// Mock 10 players per team with realistic FPL-like scores across 6 GWs
const TEAM_6_PLAYERS = [
  { entryId: 3808012, gwScores: [65, 72, 58, 81, 44, 69] },
  { entryId: 786474,  gwScores: [55, 48, 63, 52, 70, 61] },
  { entryId: 49188,   gwScores: [42, 57, 45, 68, 53, 47] },
  { entryId: 95717,   gwScores: [78, 62, 71, 45, 59, 83] },
  { entryId: 246989,  gwScores: [33, 41, 55, 39, 62, 50] },
  { entryId: 541989,  gwScores: [51, 66, 42, 73, 48, 55] },
  { entryId: 170080,  gwScores: [44, 38, 60, 56, 71, 42] },
  { entryId: 2351610, gwScores: [69, 75, 49, 64, 37, 72] },
  { entryId: 1001,    gwScores: [28, 35, 40, 31, 45, 38] },  // mock extra players
  { entryId: 1002,    gwScores: [36, 42, 33, 47, 29, 44] },
]

const TEAM_10_PLAYERS = [
  { entryId: 122537,  gwScores: [71, 59, 67, 54, 80, 63] },
  { entryId: 190299,  gwScores: [45, 68, 52, 76, 41, 58] },
  { entryId: 825204,  gwScores: [62, 43, 75, 48, 66, 71] },
  { entryId: 5901914, gwScores: [38, 55, 41, 62, 73, 45] },
  { entryId: 693986,  gwScores: [54, 47, 63, 57, 49, 67] },
  { entryId: 2570499, gwScores: [73, 81, 56, 69, 35, 52] },
  { entryId: 603497,  gwScores: [41, 36, 48, 43, 58, 39] },
  { entryId: 497557,  gwScores: [59, 64, 70, 51, 42, 76] },
  { entryId: 2001,    gwScores: [30, 44, 37, 55, 61, 33] },  // mock extra players
  { entryId: 2002,    gwScores: [47, 52, 29, 66, 38, 48] },
]

// Transfer costs (some players have costs in some GWs)
const TRANSFER_COSTS: Record<number, Record<number, number>> = {
  3808012: { 3: 4 },        // GW3: -4
  95717: { 5: 8 },          // GW5: -8
  122537: { 2: 4 },         // GW2: -4
  2570499: { 4: 4, 6: 4 }, // GW4: -4, GW6: -4
}

function getNetPoints(entryId: number, gw: number, players: typeof TEAM_6_PLAYERS): number {
  const player = players.find((p) => p.entryId === entryId)!
  const points = player.gwScores[gw - 1] || 0
  const cost = TRANSFER_COSTS[entryId]?.[gw] || 0
  return points - cost
}

describe('Integration: 葱明鬼 fc vs 椰联 (GW6)', () => {
  const CURRENT_GW = 6

  describe('团体赛算分', () => {
    it('正确计算含队长和替补的团体赛得分', () => {
      // Team 6 setting: bench [1001, 1002, 246989], captain 95717
      const team6Setting: GameweekSetting = {
        benchIds: [1001, 1002, 246989],
        captainId: 95717,
      }

      const team6Scores: PlayerScore[] = TEAM_6_PLAYERS.map((p) => ({
        entryId: p.entryId,
        points: p.gwScores[CURRENT_GW - 1],
        transferCost: TRANSFER_COSTS[p.entryId]?.[CURRENT_GW] || 0,
      }))

      const result6 = calculateTeamScore(team6Scores, team6Setting)

      // Captain 95717: 83 × 2 = 166
      // Starters: 3808012(69) + 786474(61) + 49188(47) + 541989(55) + 170080(42) + 2351610(72) = 346
      // Total: 346 + 166 = 512
      // Benched: 1001(38) + 1002(44) + 246989(50) = not counted
      expect(result6.totalScore).toBe(512)
      expect(result6.starterScores).toHaveLength(7)
      expect(result6.benchScores).toHaveLength(3)

      const captain = result6.starterScores.find((s) => s.isCaptain)!
      expect(captain.entryId).toBe(95717)
      expect(captain.score).toBe(166) // 83 × 2

      // Team 10 setting: bench [603497, 2001, 2002], captain 497557
      const team10Setting: GameweekSetting = {
        benchIds: [603497, 2001, 2002],
        captainId: 497557,
      }

      const team10Scores: PlayerScore[] = TEAM_10_PLAYERS.map((p) => ({
        entryId: p.entryId,
        points: p.gwScores[CURRENT_GW - 1],
        transferCost: TRANSFER_COSTS[p.entryId]?.[CURRENT_GW] || 0,
      }))

      const result10 = calculateTeamScore(team10Scores, team10Setting)

      // Captain 497557: 76 × 2 = 152
      // Starters: 122537(63) + 190299(58) + 825204(71) + 5901914(45) + 693986(67) + 2570499(52-4=48) = 352
      // Total: 352 + 152 = 504
      expect(result10.totalScore).toBe(504)

      console.log(`\n=== 团体赛 GW${CURRENT_GW} ===`)
      console.log(`葱明鬼 fc: ${result6.totalScore}`)
      console.log(`  队长: 95717 (83×2=166)`)
      console.log(`  上场: ${result6.starterScores.filter(s => !s.isCaptain).map(s => `${s.entryId}(${s.score})`).join(', ')}`)
      console.log(`  替补: ${result6.benchScores.map(s => `${s.entryId}(${s.score})`).join(', ')}`)
      console.log(`椰联: ${result10.totalScore}`)
      console.log(`  队长: 497557 (76×2=152)`)
      console.log(`  上场: ${result10.starterScores.filter(s => !s.isCaptain).map(s => `${s.entryId}(${s.score})`).join(', ')}`)
      console.log(`  替补: ${result10.benchScores.map(s => `${s.entryId}(${s.score})`).join(', ')}`)
      console.log(`结果: 葱明鬼 fc ${result6.totalScore} - ${result10.totalScore} 椰联 → ${result6.totalScore > result10.totalScore ? '葱明鬼 fc 胜' : result6.totalScore < result10.totalScore ? '椰联 胜' : '平'}`)
    })
  })

  describe('个人赛算分', () => {
    it('正确计算排名、对位和奖金', () => {
      // Build player histories for ranking (GW6, window = GW1-5)
      const buildHistories = (players: typeof TEAM_6_PLAYERS) =>
        players.map((p) => {
          const gwNetPoints = new Map<number, number>()
          for (let gw = 1; gw <= 6; gw++) {
            gwNetPoints.set(gw, getNetPoints(p.entryId, gw, players))
          }
          return { entryId: p.entryId, gwNetPoints }
        })

      const team6Histories = buildHistories(TEAM_6_PLAYERS)
      const team10Histories = buildHistories(TEAM_10_PLAYERS)

      const team6Ranked = rankPlayers(team6Histories, CURRENT_GW)
      const team10Ranked = rankPlayers(team10Histories, CURRENT_GW)

      // Verify rankings are valid
      expect(team6Ranked).toHaveLength(10)
      expect(team10Ranked).toHaveLength(10)
      expect(team6Ranked[0].rank).toBe(1)
      expect(team6Ranked[9].rank).toBe(10)

      // GW6 net points for matchups
      const team6GwScores: PlayerNetPoints[] = TEAM_6_PLAYERS.map((p) => ({
        entryId: p.entryId,
        netPoints: getNetPoints(p.entryId, CURRENT_GW, TEAM_6_PLAYERS),
      }))
      const team10GwScores: PlayerNetPoints[] = TEAM_10_PLAYERS.map((p) => ({
        entryId: p.entryId,
        netPoints: getNetPoints(p.entryId, CURRENT_GW, TEAM_10_PLAYERS),
      }))

      const result = calculateIndividualFixtureResult(
        CURRENT_GW, 6, 10, team6Ranked, team10Ranked, team6GwScores, team10GwScores
      )

      // Verify structure
      expect(result.matchups).toHaveLength(10)
      expect(result.homeWins + result.awayWins + result.draws).toBe(10)
      expect(result.homeTotalPoints).toBe(result.homeMatchupPoints + result.homeBonusPoints)
      expect(result.awayTotalPoints).toBe(result.awayMatchupPoints + result.awayBonusPoints)

      // Print detailed results
      console.log(`\n=== 个人赛 GW${CURRENT_GW}: 葱明鬼 fc vs 椰联 ===`)
      console.log(`\n排名 (基于GW1-5累计):`)
      console.log(`葱明鬼 fc: ${team6Ranked.map(r => `#${r.rank} ${r.entryId}(${r.cumulativeNetPoints})`).join(', ')}`)
      console.log(`椰联:     ${team10Ranked.map(r => `#${r.rank} ${r.entryId}(${r.cumulativeNetPoints})`).join(', ')}`)

      console.log(`\n对位结果:`)
      result.matchups.forEach((m) => {
        const outcomeStr = m.outcome === 'home_win' ? '胜' : m.outcome === 'away_win' ? '负' : '平'
        const points = m.outcome === 'home_win' ? '3-0' : m.outcome === 'away_win' ? '0-3' : '1-1'
        console.log(`  #${m.rank}: ${m.homeEntryId}(${m.homeNetPoints}) ${outcomeStr} ${m.awayEntryId}(${m.awayNetPoints}) [${points}]`)
      })

      console.log(`\n总分:`)
      console.log(`  葱明鬼 fc: 基础${result.homeMatchupPoints} + 奖金${result.homeBonusPoints} = ${result.homeTotalPoints}`)
      console.log(`  椰联:     基础${result.awayMatchupPoints} + 奖金${result.awayBonusPoints} = ${result.awayTotalPoints}`)
      console.log(`  结果: ${result.homeTotalPoints} - ${result.awayTotalPoints} (胜${result.homeWins} 平${result.draws} 负${result.awayWins})`)
    })
  })

  describe('多轮积分榜累积', () => {
    it('6轮比赛后正确累积积分', () => {
      const allResults: any[] = []

      for (let gw = 1; gw <= 6; gw++) {
        const buildHistories = (players: typeof TEAM_6_PLAYERS) =>
          players.map((p) => {
            const gwNetPoints = new Map<number, number>()
            for (let g = 1; g <= gw; g++) {
              gwNetPoints.set(g, getNetPoints(p.entryId, g, players))
            }
            return { entryId: p.entryId, gwNetPoints }
          })

        const team6Ranked = rankPlayers(buildHistories(TEAM_6_PLAYERS), gw)
        const team10Ranked = rankPlayers(buildHistories(TEAM_10_PLAYERS), gw)

        const team6GwScores: PlayerNetPoints[] = TEAM_6_PLAYERS.map((p) => ({
          entryId: p.entryId,
          netPoints: getNetPoints(p.entryId, gw, TEAM_6_PLAYERS),
        }))
        const team10GwScores: PlayerNetPoints[] = TEAM_10_PLAYERS.map((p) => ({
          entryId: p.entryId,
          netPoints: getNetPoints(p.entryId, gw, TEAM_10_PLAYERS),
        }))

        const result = calculateIndividualFixtureResult(
          gw, 6, 10, team6Ranked, team10Ranked, team6GwScores, team10GwScores
        )
        allResults.push(result)
      }

      const table = buildIndividualLeagueTable(allResults)

      expect(table).toHaveLength(2)
      expect(table[0].played).toBe(6)
      expect(table[1].played).toBe(6)

      // Total points should equal sum of per-GW points
      const team6Total = allResults.reduce((sum, r) => sum + r.homeTotalPoints, 0)
      const team10Total = allResults.reduce((sum, r) => sum + r.awayTotalPoints, 0)

      const team6Entry = table.find((t) => t.teamId === 6)!
      const team10Entry = table.find((t) => t.teamId === 10)!

      expect(team6Entry.totalPoints).toBe(team6Total)
      expect(team10Entry.totalPoints).toBe(team10Total)

      console.log(`\n=== 个人赛积分榜 (6轮) ===`)
      console.log(`#1: teamId=${table[0].teamId} 积分=${table[0].totalPoints} 胜场=${table[0].matchupWins} 奖金=${table[0].bonusPoints}`)
      console.log(`#2: teamId=${table[1].teamId} 积分=${table[1].totalPoints} 胜场=${table[1].matchupWins} 奖金=${table[1].bonusPoints}`)
      console.log(`\n逐轮明细:`)
      allResults.forEach((r, i) => {
        console.log(`  GW${i + 1}: 葱明鬼${r.homeTotalPoints} - ${r.awayTotalPoints}椰联 (胜${r.homeWins}平${r.draws}负${r.awayWins})`)
      })
    })
  })
})
