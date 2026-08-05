'use client'

import { useEffect, useState, useMemo } from 'react'
import { NativeSpin } from '../../components/NativeComponents'
import { useModelState } from '../context'
import {
  rankPlayers,
  calculateIndividualFixtureResult,
  IndividualFixtureResult,
  PlayerNetPoints,
} from '../../../lib/individual-scoring'

export default function IndividualFixture() {
  const { fixtures, select_round, team_infos, league_data, currentEvent, lastFinishedEvent } = useModelState()
  const [storedResults, setStoredResults] = useState<any[] | null>(null)
  const [loadingStored, setLoadingStored] = useState(false)

  // Try to load stored results for finished GWs
  useEffect(() => {
    if (!select_round || select_round <= 0) return
    setLoadingStored(true)
    fetch(`/api/team-h2h/results?event=${select_round}&type=individual`)
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        setStoredResults(data?.individualResults || null)
      })
      .catch(() => setStoredResults(null))
      .finally(() => setLoadingStored(false))
  }, [select_round])

  if (!fixtures || select_round === null || !league_data || currentEvent === null) {
    return <NativeSpin />
  }

  const currentFixture = fixtures.find((item) => item.event === select_round)
  if (!currentFixture) return <div>No fixture data</div>

  return (
    <div style={{ marginTop: '8px' }}>
      <div style={{
        fontSize: '16px',
        fontWeight: '600',
        marginBottom: '12px',
        color: '#262626',
        paddingLeft: '4px',
        borderLeft: '4px solid #722ed1'
      }}>
        个人赛对阵 (GW{select_round})
      </div>

      {loadingStored ? (
        <NativeSpin />
      ) : (
        currentFixture.list.map((fixture, index) => (
          <IndividualFixtureCard
            key={index}
            fixture={fixture}
            teamInfos={team_infos}
            leagueData={league_data}
            selectRound={select_round}
            storedResult={storedResults?.find(
              (r) => r.homeTeamId === fixture.team_h && r.awayTeamId === fixture.team_a
            )}
          />
        ))
      )}
    </div>
  )
}

function IndividualFixtureCard({ fixture, teamInfos, leagueData, selectRound, storedResult }) {
  const [expanded, setExpanded] = useState(false)

  const homeTeam = teamInfos.find((t) => t.id === fixture.team_h)
  const awayTeam = teamInfos.find((t) => t.id === fixture.team_a)

  // Compute result from live data if no stored result
  const result: IndividualFixtureResult | null = useMemo(() => {
    if (storedResult) {
      return {
        event: selectRound,
        homeTeamId: storedResult.homeTeamId,
        awayTeamId: storedResult.awayTeamId,
        matchups: storedResult.matchups,
        homeMatchupPoints: storedResult.homeMatchupPoints,
        awayMatchupPoints: storedResult.awayMatchupPoints,
        homeWins: storedResult.homeWins,
        awayWins: storedResult.awayWins,
        draws: storedResult.draws,
        homeBonusPoints: storedResult.homeBonusPoints,
        awayBonusPoints: storedResult.awayBonusPoints,
        homeTotalPoints: storedResult.homeTotalPoints,
        awayTotalPoints: storedResult.awayTotalPoints,
      }
    }

    if (!leagueData) return null

    const homeData = leagueData.find((d) => d.id === fixture.team_h)
    const awayData = leagueData.find((d) => d.id === fixture.team_a)
    if (!homeData || !awayData) return null

    // Build player histories for ranking
    const buildHistories = (teamData) =>
      teamData.players.map((p) => {
        const gwNetPoints = new Map<number, number>()
        p.current.forEach((gw) => {
          gwNetPoints.set(gw.event, gw.points - gw.event_transfers_cost)
        })
        return { entryId: p.id, gwNetPoints }
      })

    const homeHistories = buildHistories(homeData)
    const awayHistories = buildHistories(awayData)

    const homeRanked = rankPlayers(homeHistories, selectRound)
    const awayRanked = rankPlayers(awayHistories, selectRound)

    const homeGwScores: PlayerNetPoints[] = homeData.players.map((p) => {
      const gw = p.current.find((g) => g.event === selectRound)
      return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
    })
    const awayGwScores: PlayerNetPoints[] = awayData.players.map((p) => {
      const gw = p.current.find((g) => g.event === selectRound)
      return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
    })

    return calculateIndividualFixtureResult(
      selectRound, fixture.team_h, fixture.team_a, homeRanked, awayRanked, homeGwScores, awayGwScores
    )
  }, [fixture, leagueData, selectRound, storedResult])

  if (!result || !homeTeam || !awayTeam) return null

  const getBonusLabel = (bonus: number) => {
    if (bonus === 7) return '横扫 +7'
    if (bonus === 2) return '7+胜 +2'
    return null
  }

  return (
    <div style={{
      marginBottom: '8px',
      border: '1px solid #f0f0f0',
      borderRadius: '8px',
      overflow: 'hidden',
    }}>
      {/* Summary row */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 12px',
          cursor: 'pointer',
          backgroundColor: expanded ? '#fafafa' : '#fff',
        }}
      >
        <div style={{ fontWeight: '500', fontSize: '14px', flex: 1 }}>{homeTeam.team}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{
            fontWeight: '600',
            fontSize: '15px',
            color: result.homeTotalPoints > result.awayTotalPoints ? '#52c41a' : result.homeTotalPoints < result.awayTotalPoints ? '#ff4d4f' : '#faad14',
          }}>
            {result.homeTotalPoints}
          </span>
          <span style={{ color: '#bfbfbf', fontSize: '12px' }}>vs</span>
          <span style={{
            fontWeight: '600',
            fontSize: '15px',
            color: result.awayTotalPoints > result.homeTotalPoints ? '#52c41a' : result.awayTotalPoints < result.homeTotalPoints ? '#ff4d4f' : '#faad14',
          }}>
            {result.awayTotalPoints}
          </span>
        </div>
        <div style={{ fontWeight: '500', fontSize: '14px', flex: 1, textAlign: 'right' }}>{awayTeam.team}</div>
        <span style={{ marginLeft: '8px', color: '#bfbfbf', fontSize: '12px' }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Bonus indicators */}
      {(result.homeBonusPoints > 0 || result.awayBonusPoints > 0) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 12px 4px', fontSize: '11px' }}>
          <span style={{ color: '#722ed1' }}>{getBonusLabel(result.homeBonusPoints) || ''}</span>
          <span style={{ color: '#722ed1' }}>{getBonusLabel(result.awayBonusPoints) || ''}</span>
        </div>
      )}

      {/* Expanded matchup detail */}
      {expanded && (
        <div style={{ borderTop: '1px solid #f0f0f0', padding: '8px 12px' }}>
          <div style={{ fontSize: '11px', color: '#8c8c8c', marginBottom: '6px', textAlign: 'center' }}>
            胜{result.homeWins} 平{result.draws} 负{result.awayWins} | 基础分 {result.homeMatchupPoints}-{result.awayMatchupPoints}
          </div>
          {result.matchups.map((m, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '4px 0',
                borderBottom: i < result.matchups.length - 1 ? '1px solid #fafafa' : 'none',
                fontSize: '13px',
              }}
            >
              <span style={{
                flex: 1,
                color: m.outcome === 'home_win' ? '#52c41a' : m.outcome === 'away_win' ? '#ff4d4f' : '#595959',
                fontWeight: m.outcome === 'home_win' ? '600' : '400',
              }}>
                #{m.rank} ({m.homeNetPoints})
              </span>
              <span style={{
                width: '40px',
                textAlign: 'center',
                fontSize: '11px',
                color: m.outcome === 'draw' ? '#faad14' : '#bfbfbf',
              }}>
                {m.outcome === 'home_win' ? '3-0' : m.outcome === 'away_win' ? '0-3' : '1-1'}
              </span>
              <span style={{
                flex: 1,
                textAlign: 'right',
                color: m.outcome === 'away_win' ? '#52c41a' : m.outcome === 'home_win' ? '#ff4d4f' : '#595959',
                fontWeight: m.outcome === 'away_win' ? '600' : '400',
              }}>
                ({m.awayNetPoints}) #{m.rank}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
