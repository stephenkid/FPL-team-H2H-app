'use client'

import { useMemo } from 'react'
import { NativeTable, NativeSpin } from '../../components/NativeComponents'
import { useModelState } from '../context'
import {
  rankPlayers,
  calculateIndividualFixtureResult,
  buildIndividualLeagueTable,
  IndividualFixtureResult,
  PlayerNetPoints,
} from '../../../lib/individual-scoring'

export default function IndividualLeagueTable() {
  const { fixtures, team_infos, league_data, lastFinishedEvent } = useModelState()

  const table = useMemo(() => {
    if (!fixtures || !league_data || lastFinishedEvent === null || lastFinishedEvent <= 0) {
      return []
    }

    const allResults: IndividualFixtureResult[] = []

    // Calculate results for all finished events
    for (let event = 1; event <= lastFinishedEvent; event++) {
      const eventFixtures = fixtures.find((f) => f.event === event)
      if (!eventFixtures) continue

      for (const fixture of eventFixtures.list) {
        const homeData = league_data.find((d) => d.id === fixture.team_h)
        const awayData = league_data.find((d) => d.id === fixture.team_a)
        if (!homeData || !awayData) continue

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

        const homeRanked = rankPlayers(homeHistories, event)
        const awayRanked = rankPlayers(awayHistories, event)

        const homeGwScores: PlayerNetPoints[] = homeData.players.map((p) => {
          const gw = p.current.find((g) => g.event === event)
          return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
        })
        const awayGwScores: PlayerNetPoints[] = awayData.players.map((p) => {
          const gw = p.current.find((g) => g.event === event)
          return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
        })

        const result = calculateIndividualFixtureResult(
          event, fixture.team_h, fixture.team_a, homeRanked, awayRanked, homeGwScores, awayGwScores
        )
        allResults.push(result)
      }
    }

    return buildIndividualLeagueTable(allResults)
  }, [fixtures, league_data, lastFinishedEvent])

  if (!league_data || lastFinishedEvent === null) {
    return <NativeSpin />
  }

  if (lastFinishedEvent <= 0 || table.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#8c8c8c' }}>
        赛季尚未开始，暂无个人赛数据
      </div>
    )
  }

  const columns = [
    {
      title: '#',
      dataIndex: 'rank',
      render: (_: any, __: any, index: number) => (
        <span style={{ fontWeight: '600', color: '#8c8c8c' }}>{index + 1}</span>
      ),
    },
    {
      title: '球队',
      dataIndex: 'teamId',
      render: (teamId: number) => {
        const team = team_infos.find((t) => t.id === teamId)
        return <span style={{ fontWeight: '500' }}>{team?.team || teamId}</span>
      },
    },
    {
      title: 'P',
      dataIndex: 'played',
    },
    {
      title: 'W',
      dataIndex: 'matchupWins',
      render: (v: number) => <span style={{ color: '#52c41a' }}>{v}</span>,
    },
    {
      title: 'D',
      dataIndex: 'matchupDraws',
    },
    {
      title: 'L',
      dataIndex: 'matchupLosses',
      render: (v: number) => <span style={{ color: '#ff4d4f' }}>{v}</span>,
    },
    {
      title: '奖',
      dataIndex: 'bonusPoints',
      render: (v: number) => v > 0 ? <span style={{ color: '#722ed1' }}>{v}</span> : '0',
    },
    {
      title: '分',
      dataIndex: 'totalPoints',
      render: (v: number) => <span style={{ fontWeight: '700', color: '#1890ff' }}>{v}</span>,
    },
  ]

  const dataSource = table.map((entry, index) => ({
    ...entry,
    key: entry.teamId,
  }))

  return (
    <div style={{ marginTop: '8px' }}>
      <div style={{
        fontSize: '16px',
        fontWeight: '600',
        marginBottom: '8px',
        color: '#262626',
        paddingLeft: '4px',
        borderLeft: '4px solid #722ed1'
      }}>
        个人赛积分榜
      </div>
      <NativeTable columns={columns} dataSource={dataSource} pagination={false} size="small" />
    </div>
  )
}
