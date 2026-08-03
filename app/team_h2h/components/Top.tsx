import { useState, useEffect, useRef } from 'react'
import { NativeTable } from '../../components/NativeComponents'
import { useModelState, useCtrl } from '../context'
import { modifiedLeaguePlayers } from './Fixture'

export default function Top() {
    let { fixtures, select_round, team_infos, league_data, challenge_team_data } = useModelState()
    let { fetchEntryInfo } = useCtrl()
    let [managerInfo, setManagerInfo] = useState(null)

    let topManagers = useRef([])

    useEffect(() => {
        const fetchTopManagers = async () => {
            let allPlayers = []
            let currentFixture = fixtures.find((item) => item.event === select_round)

            if (!currentFixture) {
                setManagerInfo(null)
                return
            }

            // 收集所有正常球队的玩家数据和分数
            currentFixture.list.forEach((item) => {
                let { team_h, team_a, event } = item

                if (league_data) {
                    let home_team_players_data = league_data.find((item) => item.id === team_h).players
                    home_team_players_data = modifiedLeaguePlayers(home_team_players_data, team_h, event)

                    home_team_players_data.forEach((item) => {
                        let { current } = item
                        let currentRound_info = current.find((item) => item.event === select_round)
                        if (currentRound_info) {
                            let currentRound_score =
                                currentRound_info.points - currentRound_info.event_transfers_cost

                            allPlayers.push({
                                id: item.id,
                                team: team_h,
                                isChallenge: false,
                                score: currentRound_score,
                            })
                        }
                    })

                    let away_team_players_data = league_data.find((item) => item.id === team_a).players
                    away_team_players_data = modifiedLeaguePlayers(away_team_players_data, team_a, event)

                    away_team_players_data.forEach((item) => {
                        let { current } = item
                        let currentRound_info = current.find((item) => item.event === select_round)
                        if (currentRound_info) {
                            let currentRound_score =
                                currentRound_info.points - currentRound_info.event_transfers_cost

                            allPlayers.push({
                                id: item.id,
                                team: team_a,
                                isChallenge: false,
                                score: currentRound_score,
                            })
                        }
                    })
                }
            })

            // 收集踢馆球队的玩家数据和分数
            if (challenge_team_data && league_data) {
                challenge_team_data.forEach((challengeTeam) => {
                    let { team: teamName, players } = challengeTeam
                    
                    players.forEach((player) => {
                        const playerData = challenge_team_data.find(teamData => 
                            teamData.players.some(p => p.id === player.id)
                        )?.players.find(p => p.id === player.id)
                        
                        if (playerData && playerData.current) {
                            let currentRound_info = playerData.current.find((item) => item.event === select_round)
                            if (currentRound_info) {
                                let currentRound_score = currentRound_info.points - currentRound_info.event_transfers_cost

                                allPlayers.push({
                                    id: player.id,
                                    team: teamName,
                                    isChallenge: true,
                                    score: currentRound_score,
                                })
                            }
                        }
                    })
                })
            }

            // 按分数降序排序
            allPlayers.sort((a, b) => b.score - a.score)

            // 找出前三名的分数（考虑并列）
            let topThreeScores = []
            allPlayers.forEach(player => {
                if (topThreeScores.length < 3 && !topThreeScores.includes(player.score)) {
                    topThreeScores.push(player.score)
                }
            })

            // 筛选出分数在前三名范围内的所有玩家
            let thirdPlaceScore = topThreeScores.length === 3 ? topThreeScores[2] : 0
            topManagers.current = allPlayers.filter(player => 
                player.score >= thirdPlaceScore && topThreeScores.includes(player.score)
            )

            if (topManagers.current.length) {
                let res = []
                for (let i = 0; i < topManagers.current.length; i++) {
                    let data = await fetchEntryInfo(topManagers.current[i].id)
                    res.push({
                        id: topManagers.current[i].id,
                        team_name: data.name,
                        manager_name: data.player_first_name + ' ' + data.player_last_name,
                        score: topManagers.current[i].score,
                    })
                }
                setManagerInfo(res)
            } else {
                setManagerInfo(null)
            }
        }
        
        fetchTopManagers()
    }, [select_round, league_data, challenge_team_data])

    let columns = [
        {
            title: 'Rank',
            dataIndex: 'Rank',
            width: 60,
        },
        {
            title: 'Team',
            dataIndex: 'ManagerTeam',
            render: (_, record) => (
                <div style={{ lineHeight: '1.4' }}>
                    <div style={{ 
                        fontWeight: 'bold', 
                        fontSize: '14px',
                        color: '#333',
                        marginBottom: '2px'
                    }}>
                        {record['Team Name']}
                    </div>
                    <div style={{ 
                        fontSize: '12px',
                        color: '#666',
                        marginBottom: '1px'
                    }}>
                        ({record.Manager})
                    </div>
                    <div style={{ 
                        fontSize: '13px',
                        color: '#888',
                        fontWeight: '500'
                    }}>
                        {record.Club}
                    </div>
                </div>
            ),
        },
        {
            title: 'Score',
            dataIndex: 'Score',
            render: (score) => (
                <span style={{ fontWeight: 'bold' }}>
                    {score}
                </span>
            ),
        },
        {
            title: 'Link',
            dataIndex: 'Link',
            render: (_, record) => {
                return (
                    <a
                        href={`https://fantasy.premierleague.com/entry/${record.id}/event/${select_round}`}
                        target="_blank"
                        style={{ color: '#1890ff' }}
                    >
                        Link
                    </a>
                )
            },
        },
    ]

    // 为数据源排序，以便正确计算排名
    let sortedManagerInfo = managerInfo ? [...managerInfo].sort((a, b) => b.score - a.score) : []

    let dataSource =
        league_data && sortedManagerInfo.length
            ? sortedManagerInfo.map((item, index) => {
                  let topManagerItem = topManagers.current.find(tm => tm.id === item.id)
                  if (!topManagerItem) return null
                  
                  // 计算排名（考虑并列情况）
                  let rank = 1
                  let currentScore = item.score
                  
                  // 计算有多少人分数比当前分数高
                  for (let i = 0; i < sortedManagerInfo.length; i++) {
                      if (sortedManagerInfo[i].score > currentScore) {
                          rank++
                      } else if (sortedManagerInfo[i].score === currentScore) {
                          // 找到第一个相同分数的位置就停止
                          break
                      }
                  }
                  
                  // 根据是否为踢馆球队显示不同的信息
                  if (topManagerItem.isChallenge) {
                      return {
                          key: index,
                          id: item.id,
                          Rank: rank,
                          Club: `${topManagerItem.team} (踢馆球队)`,
                          Manager: item.manager_name,
                          'Team Name': item.team_name,
                          Score: item.score,
                      }
                  } else {
                      let team = team_infos.find((team) => team.id === topManagerItem.team)
                      return {
                          key: index,
                          id: item.id,
                          Rank: rank,
                          Club: team ? team.team : '',
                          Manager: item.manager_name,
                          'Team Name': item.team_name,
                          Score: item.score,
                      }
                  }
              }).filter(Boolean)
            : []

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
                本轮最佳
            </div>
            <NativeTable
                columns={columns}
                dataSource={dataSource}
                pagination={false}
                size="small"
                scroll={{ x: 'max-content' }}
            />
        </div>
    )
}
