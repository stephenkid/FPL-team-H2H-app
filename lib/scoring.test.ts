import { describe, it, expect } from 'vitest'
import { calculateTeamScore, PlayerScore, GameweekSetting } from './scoring'

describe('calculateTeamScore', () => {
  // 12 players with known scores
  const players: PlayerScore[] = [
    { entryId: 1, points: 60, transferCost: 0 },
    { entryId: 2, points: 55, transferCost: 4 },  // net 51
    { entryId: 3, points: 70, transferCost: 0 },
    { entryId: 4, points: 45, transferCost: 0 },
    { entryId: 5, points: 80, transferCost: 0 },
    { entryId: 6, points: 30, transferCost: 0 },
    { entryId: 7, points: 65, transferCost: 0 },
    { entryId: 8, points: 50, transferCost: 0 },
    { entryId: 9, points: 40, transferCost: 0 },
    { entryId: 10, points: 35, transferCost: 0 },
    { entryId: 11, points: 25, transferCost: 0 },
    { entryId: 12, points: 20, transferCost: 0 },
  ]

  it('正常计分: 9人上场 + 队长翻倍 + 3替补不计分', () => {
    const setting: GameweekSetting = {
      benchIds: [10, 11, 12],  // bench: 35 + 25 + 20 = 80 (not counted)
      captainId: 5,            // captain: 80 × 2 = 160
    }

    const result = calculateTeamScore(players, setting)

    // Starters (not bench, not captain): 1,2,3,4,6,7,8,9
    // = 60 + 51 + 70 + 45 + 30 + 65 + 50 + 40 = 411
    // Captain (5): 80 × 2 = 160
    // Total = 411 + 160 = 571
    expect(result.totalScore).toBe(571)
    expect(result.starterScores).toHaveLength(9)
    expect(result.benchScores).toHaveLength(3)

    // Verify captain is marked
    const captain = result.starterScores.find((s) => s.isCaptain)
    expect(captain).toBeDefined()
    expect(captain!.entryId).toBe(5)
    expect(captain!.score).toBe(160)
  })

  it('队长得分含转会罚分也翻倍', () => {
    const setting: GameweekSetting = {
      benchIds: [10, 11, 12],
      captainId: 2,  // player 2: 55 - 4 = 51, captain: 51 × 2 = 102
    }

    const result = calculateTeamScore(players, setting)

    // Non-bench non-captain: 1,3,4,5,6,7,8,9
    // = 60 + 70 + 45 + 80 + 30 + 65 + 50 + 40 = 440
    // Captain (2): (55-4) × 2 = 102
    // Total = 440 + 102 = 542
    expect(result.totalScore).toBe(542)

    const captain = result.starterScores.find((s) => s.isCaptain)
    expect(captain!.score).toBe(102)
  })

  it('无设置时 (legacy mode): 全员计分, 无队长加成', () => {
    const result = calculateTeamScore(players, null)

    // All 12 players count normally
    // 60 + 51 + 70 + 45 + 80 + 30 + 65 + 50 + 40 + 35 + 25 + 20 = 571
    expect(result.totalScore).toBe(571)
    expect(result.starterScores).toHaveLength(12)
    expect(result.benchScores).toHaveLength(0)
    expect(result.starterScores.every((s) => !s.isCaptain)).toBe(true)
  })

  it('空 benchIds 时等同 legacy mode', () => {
    const setting: GameweekSetting = {
      benchIds: [],
      captainId: 5,
    }

    const result = calculateTeamScore(players, setting)

    // benchIds empty → legacy mode, all count, no captain bonus
    expect(result.totalScore).toBe(571)
    expect(result.starterScores).toHaveLength(12)
    expect(result.benchScores).toHaveLength(0)
  })

  it('替补球员得分不计入总分', () => {
    const setting: GameweekSetting = {
      benchIds: [5, 3, 7],  // bench top scorers: 80 + 70 + 65 = 215 (wasted)
      captainId: 1,         // captain: 60 × 2 = 120
    }

    const result = calculateTeamScore(players, setting)

    // Starters (not bench, not captain): 2,4,6,8,9,10,11,12
    // = 51 + 45 + 30 + 50 + 40 + 35 + 25 + 20 = 296
    // Captain (1): 60 × 2 = 120
    // Total = 296 + 120 = 416
    expect(result.totalScore).toBe(416)
    expect(result.benchScores).toHaveLength(3)
    expect(result.benchScores.map((b) => b.entryId).sort()).toEqual([3, 5, 7])
  })

  it('所有球员 0 分时总分为 0', () => {
    const zeroPlayers: PlayerScore[] = Array.from({ length: 12 }, (_, i) => ({
      entryId: i + 1,
      points: 0,
      transferCost: 0,
    }))

    const setting: GameweekSetting = {
      benchIds: [10, 11, 12],
      captainId: 1,
    }

    const result = calculateTeamScore(zeroPlayers, setting)
    expect(result.totalScore).toBe(0)
  })

  it('转会罚分导致负分时正确计算', () => {
    const negativePlayers: PlayerScore[] = [
      { entryId: 1, points: 10, transferCost: 20 },  // net -10, captain: -20
      { entryId: 2, points: 5, transferCost: 0 },
      { entryId: 3, points: 5, transferCost: 0 },
      { entryId: 4, points: 5, transferCost: 0 },
      { entryId: 5, points: 5, transferCost: 0 },
      { entryId: 6, points: 5, transferCost: 0 },
      { entryId: 7, points: 5, transferCost: 0 },
      { entryId: 8, points: 5, transferCost: 0 },
      { entryId: 9, points: 5, transferCost: 0 },
      { entryId: 10, points: 5, transferCost: 0 },
      { entryId: 11, points: 5, transferCost: 0 },
      { entryId: 12, points: 5, transferCost: 0 },
    ]

    const setting: GameweekSetting = {
      benchIds: [10, 11, 12],
      captainId: 1,  // (10-20) × 2 = -20
    }

    const result = calculateTeamScore(negativePlayers, setting)

    // Non-captain starters: 2-9 = 5×8 = 40
    // Captain: -10 × 2 = -20
    // Total = 40 + (-20) = 20
    expect(result.totalScore).toBe(20)
  })
})
