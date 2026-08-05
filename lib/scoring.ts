/**
 * Team H2H Scoring Logic
 *
 * Rules:
 * - Each team has 10 players (FPL managers)
 * - Each gameweek: 3 players are benched (don't score), 7 play
 * - 1 of the 7 starters is captain (score doubled)
 * - Total = sum of 6 starters' scores + captain's score × 2
 * - If no setting for a GW, inherit from previous GW
 * - If never set, all 10 play with no captain bonus (legacy mode)
 */

export interface PlayerScore {
  entryId: number
  points: number        // raw points for the GW
  transferCost: number  // transfer cost deducted
}

export interface GameweekSetting {
  benchIds: number[]    // 3 entry IDs on the bench
  captainId: number | null // 1 entry ID as captain
}

export interface TeamScoreResult {
  totalScore: number
  starterScores: Array<{ entryId: number; score: number; isCaptain: boolean }>
  benchScores: Array<{ entryId: number; score: number }>
}

/**
 * Calculate a team's total score for a gameweek
 */
export function calculateTeamScore(
  playerScores: PlayerScore[],
  setting: GameweekSetting | null
): TeamScoreResult {
  const starterScores: Array<{ entryId: number; score: number; isCaptain: boolean }> = []
  const benchScores: Array<{ entryId: number; score: number }> = []

  // If no setting (no bench/captain configured), legacy mode: all players count, no captain bonus
  if (!setting || setting.benchIds.length === 0) {
    let totalScore = 0
    playerScores.forEach((p) => {
      const score = p.points - p.transferCost
      totalScore += score
      starterScores.push({ entryId: p.entryId, score, isCaptain: false })
    })
    return { totalScore, starterScores, benchScores }
  }

  const benchSet = new Set(setting.benchIds)
  let totalScore = 0

  playerScores.forEach((p) => {
    const score = p.points - p.transferCost

    if (benchSet.has(p.entryId)) {
      // Benched - doesn't count
      benchScores.push({ entryId: p.entryId, score })
    } else if (p.entryId === setting.captainId) {
      // Captain - score doubled
      totalScore += score * 2
      starterScores.push({ entryId: p.entryId, score: score * 2, isCaptain: true })
    } else {
      // Regular starter
      totalScore += score
      starterScores.push({ entryId: p.entryId, score, isCaptain: false })
    }
  })

  return { totalScore, starterScores, benchScores }
}
