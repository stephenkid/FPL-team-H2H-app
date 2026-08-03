import { NativeTable } from '../../components/NativeComponents'
import { useModelState } from '../context'
import { modifiedLeaguePlayers } from './Fixture'

export default function LeagueTable() {
    let { fixtures, team_infos, league_data, select_round, lastFinishedEvent } = useModelState()

    if (!fixtures || select_round === null || lastFinishedEvent === null) return null

    const cutoffEvent = Math.min(select_round, lastFinishedEvent)
    fixtures = fixtures.filter((item) => item.event <= cutoffEvent)

    const columns = [
        {
            title: 'Rank',
            dataIndex: 'Rank',
        },
        {
            title: 'Team',
            dataIndex: 'Team',
            render: (text: string) => <div style={{ fontWeight: '600', fontSize: '15px' }}>{text}</div>,
        },
        {
            title: 'Pts',
            dataIndex: 'Points',
            render: (text: number) => <div style={{ fontWeight: 'bold' }}>{text}</div>,
        },
        {
            title: 'W',
            dataIndex: 'Win',
        },
        {
            title: 'D',
            dataIndex: 'Draw',
        },
        {
            title: 'L',
            dataIndex: 'Lose',
        },
        {
            title: 'FPL diff',
            dataIndex: 'FPL diff',
        },
        {
            title: 'FPL Pts',
            dataIndex: 'FPL Points',
        },
    ]

    let team_result = team_infos.map((item) => {
        let { id } = item
        let players = league_data?.find((item) => item.id === id).players

        let FPL_points = 0

        players?.forEach((player, playerIndex) => {
            let { current } = player

            current.forEach((item) => {
                let { event, points, event_transfers_cost } = item
                if (event <= cutoffEvent) {
                    FPL_points += points - event_transfers_cost
                }
            })
        })

        return {
            ...item,
            win: 0,
            draw: 0,
            lose: 0,
            FPL_diff: 0,
            FPL_points
        }
    })

    fixtures.forEach((item) => {
        let { event, list } = item
        list.forEach((match) => {
            let { team_h, team_a } = match

            // 计算得分
            let home_team_score = 0
            let away_team_score = 0

            if (league_data) {
                let home_team_players_data = league_data.find((item) => item.id === team_h).players
                home_team_players_data = modifiedLeaguePlayers(home_team_players_data, team_h, event)

                home_team_players_data.forEach((item) => {
                    let { current } = item
                    let currentRound_info = current.find((item) => item.event === event)
                    if (currentRound_info) {
                        let currentRound_score =
                            currentRound_info.points - currentRound_info.event_transfers_cost
                        home_team_score += currentRound_score
                    }
                })

                let away_team_players_data = league_data.find((item) => item.id === team_a).players
                away_team_players_data = modifiedLeaguePlayers(away_team_players_data, team_a, event)
                
                away_team_players_data.forEach((item) => {
                    let { current } = item
                    let currentRound_info = current.find((item) => item.event === event)
                    if (currentRound_info) {
                        let currentRound_score =
                            currentRound_info.points - currentRound_info.event_transfers_cost
                        away_team_score += currentRound_score
                    }
                })

                if (home_team_score > away_team_score) {
                    team_result[team_h - 1].win += 1
                    team_result[team_a - 1].lose += 1
                } else if (home_team_score < away_team_score) {
                    team_result[team_a - 1].win += 1
                    team_result[team_h - 1].lose += 1
                } else {
                    team_result[team_h - 1].draw += 1
                    team_result[team_a - 1].draw += 1
                }

                // team_result[team_h - 1].FPL_points_list[event - 1] = home_team_score
                // team_result[team_a - 1].FPL_points_list[event - 1] = away_team_score

                team_result[team_h - 1].FPL_diff += home_team_score - away_team_score
                team_result[team_a - 1].FPL_diff += away_team_score - home_team_score
            }
        })
    })
    
    let dataSource = team_result
        .map((item: any) => {
            let { id, pl_team, team, win, draw, lose, FPL_diff, FPL_points } = item
            return {
                key: id,
                // Team: `${pl_team} (${team})`,
                Team: team,
                Win: win,
                Draw: draw,
                Lose: lose,
                Points: win * 3 + draw,
                'FPL diff': FPL_diff,
                'FPL Points': FPL_points,
            }
        })
        .sort((a, b) => {
            if (a.Points > b.Points) {
                return -1
            } else if (a.Points < b.Points) {
                return 1
            }

            if (a['FPL diff'] > b['FPL diff']) {
                return -1
            } else if (a['FPL diff'] < b['FPL diff']) {
                return 1
            }

            if (a['FPL Points'] > b['FPL Points']) {
                return -1
            } else if (a['FPL Points'] < b['FPL Points']) {
                return 1
            }

            return 0
        }).map((item, index) => {
            return {
                Rank: index + 1,
                ...item,
            }
        })

    return (
        <div style={{ marginTop: '8px' }}>
            <div style={{
                fontSize: '16px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#262626',
                paddingLeft: '4px',
                borderLeft: '4px solid #1890ff',
            }}>
                球队积分榜
            </div>
            <NativeTable columns={columns} dataSource={dataSource} pagination={false} size="small" />
        </div>
    )
}
