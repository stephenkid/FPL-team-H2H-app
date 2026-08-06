/**
 * TEMPORARY mock data for UI testing.
 * Remove this file before production.
 *
 * Injects fake GW1-6 scores for all 20 teams (8 players each from config).
 */

import { TEAM_H2H_CONFIG } from './team-h2h-config'

// Generate deterministic random scores based on entry ID and GW
function mockScore(entryId: number, gw: number): number {
  const seed = entryId * 100 + gw * 7
  return 30 + (seed % 60) // Range: 30-89
}

function mockTransferCost(entryId: number, gw: number): number {
  // ~20% chance of 4-point cost
  return ((entryId + gw) % 5 === 0) ? 4 : 0
}

export function injectMockLeagueData() {
  const GW_COUNT = 6

  const data = TEAM_H2H_CONFIG.team_infos.map((team) => ({
    id: team.id,
    players: team.players.map((player) => ({
      id: player.id,
      current: Array.from({ length: GW_COUNT }, (_, i) => {
        const gw = i + 1
        return {
          event: gw,
          points: mockScore(player.id, gw),
          event_transfers_cost: mockTransferCost(player.id, gw),
        }
      }),
    })),
  }))

  const challenge_team_data = TEAM_H2H_CONFIG.challenge_team_infos.map((team) => ({
    ...team,
    players: team.players.map((player) => ({
      id: player.id,
      current: Array.from({ length: GW_COUNT }, (_, i) => {
        const gw = i + 1
        return {
          event: gw,
          points: mockScore(player.id, gw),
          event_transfers_cost: mockTransferCost(player.id, gw),
        }
      }),
    })),
  }))

  return {
    data,
    challenge_team_data,
    currentEvent: 6,
    lastFinishedEvent: 5,
    select_round: 6,
  }
}
