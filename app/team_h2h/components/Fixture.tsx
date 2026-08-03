import { useEffect, useState } from 'react'
import { NativeTable, NativeSpin, NativeButton, NativeModal } from '../../components/NativeComponents'
import { useModelState, useCtrl } from '../context'
import { calculateTeamScore } from '../../../lib/scoring'
import styles from './Fixture.module.css'

export const modifiedLeaguePlayers = (team_players_data, team, event) => {
    // AVL 前36轮取前8名队员数据，后面取后8名队员数据
    // if (team === 2) {
    //     if (event <= 36) {
    //         team_players_data = team_players_data.slice(0, 8)
    //     } else {
    //         team_players_data = team_players_data.slice(1, 9)
    //     }
    // }

    // // TOT 前25轮取前6名队员数据，后面取后6名队员数据
    // if (team === 18) {
    //     if (event <= 25) {
    //         team_players_data = team_players_data.slice(0, 6)
    //     } else {
    //         team_players_data = team_players_data.slice(1, 7)
    //     }
    // }

    return team_players_data
}

export default function Fixture() {
    let { fixtures, fixtures_real, select_round, team_infos, league_data, currentEvent, lastFinishedEvent, gameweekSettings } = useModelState()
    const [isShowSquadDiff, setIsShowSquadDiff] = useState(false)
    const [isShowManagerModal, setIsShowManagerModal] = useState(false)
    const [modalInfo, setModalInfo] = useState()
    const [managerModal, setManagerModal] = useState()

    // Ensure fixtures are loaded
    if (
        !fixtures ||
        !fixtures_real ||
        select_round === null ||
        currentEvent === null ||
        lastFinishedEvent === null
    ) return <NativeSpin />

    let currentFixture = fixtures.find((item) => item.event === select_round)
    
    if (!currentFixture) return <div>No fixture data</div>

    // 真实赛程，用于标记 finished
    let isAllFinished = fixtures_real?.find((item) => item.event === select_round)?.list?.every((item) => item.finished)

    let columns =
        select_round > currentEvent
            ? [
                  {
                      title: 'Home',
                      dataIndex: 'Home',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Home_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Home} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
                  {
                      title: 'Diff',
                      dataIndex: 'Diff',
                      render: (_: any, record: any) => (
                          <NativeButton
                              onClick={() => {
                                  setIsShowSquadDiff(true)
                                  setModalInfo(record)
                              }}
                              type="default"
                              style={{
                                  backgroundColor: '#f0f5ff',
                                  borderColor: '#adc6ff',
                                  color: '#1890ff',
                                  fontSize: '12px',
                                  height: '24px',
                                  lineHeight: '14px',
                                  padding: '0 8px'
                              }}
                          >
                              阵容对比
                          </NativeButton>
                      ),
                  },
                  {
                      title: 'Away',
                      dataIndex: 'Away',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Away_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Away} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
              ]
            : select_round <= lastFinishedEvent || isAllFinished
            ? [
                  {
                      title: 'Home',
                      dataIndex: 'Home',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Home_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Home} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
                  {
                      title: 'Score',
                      dataIndex: 'Score_Home',
                      render: (home_team_score: any, record: any) => {
                          const isWin = home_team_score > record.Score_Away
                          const isLoss = home_team_score < record.Score_Away
                          const color = isWin ? '#52c41a' : isLoss ? '#ff4d4f' : '#faad14'
                          const backgroundColor = isWin ? '#f6ffed' : isLoss ? '#fff2f0' : '#fffbe6'
                          return (
                          <div style={{ fontWeight: '600', fontSize: '15px', color, backgroundColor, padding: '2px 8px', borderRadius: '4px', display: 'inline-block' }}>
                              {home_team_score > 0 ? home_team_score : <NativeSpin size='small'/>}
                          </div>
                      )},
                  },
                  {
                      title: 'Score',
                      dataIndex: 'Score_Away',
                      render: (away_team_score: any, record: any) => {
                          const isWin = away_team_score > record.Score_Home
                          const isLoss = away_team_score < record.Score_Home
                          const color = isWin ? '#52c41a' : isLoss ? '#ff4d4f' : '#faad14'
                          const backgroundColor = isWin ? '#f6ffed' : isLoss ? '#fff2f0' : '#fffbe6'
                          return (
                          <div style={{ fontWeight: '600', fontSize: '15px', color, backgroundColor, padding: '2px 8px', borderRadius: '4px', display: 'inline-block' }}>
                              {away_team_score > 0 ? away_team_score : <NativeSpin size='small'/>}
                          </div>
                      )},
                  },
                  {
                      title: 'Away',
                      dataIndex: 'Away',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Away_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Away} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
              ]
            : [
                  {
                      title: 'Home',
                      dataIndex: 'Home',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Home_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Home} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
                  {
                      title: 'Score',
                      dataIndex: 'Score_Home',
                      render: (home_team_score: any, record: any) => {
                          const isWin = home_team_score > record.Score_Away
                          const isLoss = home_team_score < record.Score_Away
                          const color = isWin ? '#52c41a' : isLoss ? '#ff4d4f' : '#faad14'
                          const backgroundColor = isWin ? '#f6ffed' : isLoss ? '#fff2f0' : '#fffbe6'
                          return (
                          <div style={{ fontWeight: '600', fontSize: '15px', color, backgroundColor, padding: '2px 8px', borderRadius: '4px', display: 'inline-block' }}>
                              {home_team_score > 0 ? home_team_score : <NativeSpin size='small'/>}
                          </div>
                      )},
                  },
                  {
                      title: 'Diff',
                      dataIndex: 'Diff',
                      render: (_: any, record: any) => (
                          <NativeButton
                              onClick={() => {
                                  setIsShowSquadDiff(true)
                                  setModalInfo(record)
                              }}
                              type="default"
                              style={{
                                  backgroundColor: '#f0f5ff',
                                  borderColor: '#adc6ff',
                                  color: '#1890ff',
                                  fontSize: '12px',
                                  height: '24px',
                                  lineHeight: '14px',
                                  padding: '0 8px'
                              }}
                          >
                              阵容对比
                          </NativeButton>
                      ),
                  },
                  {
                      title: 'Score',
                      dataIndex: 'Score_Away',
                      render: (away_team_score: any, record: any) => {
                          const isWin = away_team_score > record.Score_Home
                          const isLoss = away_team_score < record.Score_Home
                          const color = isWin ? '#52c41a' : isLoss ? '#ff4d4f' : '#faad14'
                          const backgroundColor = isWin ? '#f6ffed' : isLoss ? '#fff2f0' : '#fffbe6'
                          return (
                          <div style={{ fontWeight: '600', fontSize: '15px', color, backgroundColor, padding: '2px 8px', borderRadius: '4px', display: 'inline-block' }}>
                              {away_team_score > 0 ? away_team_score : <NativeSpin size='small'/>}
                          </div>
                      )},
                  },
                  {
                      title: 'Away',
                      dataIndex: 'Away',
                      render: (_: any, record: any) => {
                          return (
                              <div
                                  style={{
                                      display: 'flex',
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      fontWeight: '600',
                                      fontSize: '15px'
                                  }}
                              >
                                  <a
                                      href="#"
                                      onClick={(e) => {
                                          e.preventDefault()
                                          setIsShowManagerModal(true)
                                          setManagerModal(record.Away_team.players)
                                      }}
                                      style={{ color: 'inherit', textDecoration: 'none' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                      onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                                  >
                                      {record.Away} <span className={styles.tipIcon} />
                                  </a>
                              </div>
                          )
                      },
                  },
              ]

    let dataSource = currentFixture.list.map((item, index) => {
        let { team_h, team_a, event } = item

        let home_team = team_infos.find((item) => item.id === team_h)
        // let home_team_name = `${home_team.pl_team} (${home_team.team})`
        let home_team_name = home_team.team

        let away_team = team_infos.find((item) => item.id === team_a)
        // let away_team_name = `${away_team.pl_team} (${away_team.team})`
        let away_team_name = away_team.team

        // 计算得分
        let home_team_score = 0
        let away_team_score = 0
        if (league_data) {
            let home_team_players_data = league_data.find((item) => item.id === team_h).players
            home_team_players_data = modifiedLeaguePlayers(home_team_players_data, team_h, event)

            // Get gameweek setting for home team
            const homeSetting = gameweekSettings?.find((s) => s.teamId === team_h)
            const homePlayerScores = home_team_players_data.map((item) => {
                let currentRound_info = item.current.find((item) => item.event === select_round)
                return {
                    entryId: item.id,
                    points: currentRound_info?.points || 0,
                    transferCost: currentRound_info?.event_transfers_cost || 0,
                }
            })
            home_team_score = calculateTeamScore(
                homePlayerScores,
                homeSetting ? { benchIds: homeSetting.benchIds, captainId: homeSetting.captainId } : null
            ).totalScore

            let away_team_players_data = league_data.find((item) => item.id === team_a).players
            away_team_players_data = modifiedLeaguePlayers(away_team_players_data, team_a, event)

            // Get gameweek setting for away team
            const awaySetting = gameweekSettings?.find((s) => s.teamId === team_a)
            const awayPlayerScores = away_team_players_data.map((item) => {
                let currentRound_info = item.current.find((item) => item.event === select_round)
                return {
                    entryId: item.id,
                    points: currentRound_info?.points || 0,
                    transferCost: currentRound_info?.event_transfers_cost || 0,
                }
            })
            away_team_score = calculateTeamScore(
                awayPlayerScores,
                awaySetting ? { benchIds: awaySetting.benchIds, captainId: awaySetting.captainId } : null
            ).totalScore
        }

        return select_round > currentEvent
            ? {
                  key: index,
                  Home: home_team_name,
                  Diff: '阵容对比',
                  Away: away_team_name,
                  Home_team: home_team,
                  Away_team: away_team,
              }
            : select_round <= lastFinishedEvent
            ? {
                  key: index,
                  Home: home_team_name,
                  Score_Home: home_team_score,
                  Score_Away: away_team_score,
                  Away: away_team_name,
                  Home_team: home_team,
                  Away_team: away_team,
              }
            : {
                  key: index,
                  Home: home_team_name,
                  Score_Home: home_team_score,
                  Diff: '阵容对比',
                  Score_Away: away_team_score,
                  Away: away_team_name,
                  Home_team: home_team,
                  Away_team: away_team,
              }
    })

    return (
        <div style={{ marginTop: '8px' }}>
            <div style={{ marginBottom: '8px' }}>
                <div style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    marginBottom: '8px',
                    color: '#262626',
                    paddingLeft: '4px',
                    borderLeft: '4px solid #1890ff'
                }}>
                    球队对阵
                </div>
                <NativeTable columns={columns} dataSource={dataSource} pagination={false} size="small" />
            </div>
            <ChallengeTeamList />
            <SquadDiff
                isShowSquadDiff={isShowSquadDiff}
                setIsShowSquadDiff={setIsShowSquadDiff}
                modalInfo={modalInfo}
            />
            <ManagerModal
                isShowManagerModal={isShowManagerModal}
                setIsShowManagerModal={setIsShowManagerModal}
                managerModal={managerModal}
                setManagerModal={setManagerModal}
            />
        </div>
    )
}

function ChallengeTeamList() {
    let { challenge_team_data, select_round } = useModelState()
    const [isShowChallengeManagerModal, setIsShowChallengeManagerModal] = useState(false)
    const [challengeManagerModal, setChallengeManagerModal] = useState()

    if (!challenge_team_data || !challenge_team_data.length) {
        return null
    }
    
    // 计算踢馆球队总分
    const calculateChallengeTeamScore = (team, players) => {
        let totalScore = 0
        if (challenge_team_data && players) {
            players.forEach((player) => {
                // 从challenge_team_data中找到对应的球员数据
                const playerData = challenge_team_data.find(teamData => 
                    teamData.players.some(p => p.id === player.id)
                )?.players.find(p => p.id === player.id)
                
                if (playerData && playerData.current) {
                    let currentRound_info = playerData.current.find((item) => item.event === select_round)
                    if (currentRound_info) {
                        let currentRound_score = currentRound_info.points - currentRound_info.event_transfers_cost
                        totalScore += currentRound_score
                    }
                }
            })
        }
        return totalScore
    }

    const columns = [
        {
            title: '踢馆球队',
            dataIndex: 'team',
            render: (_, record) => {
                return (
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            width: '100%'
                        }}
                    >
                        <div style={{ fontWeight: '600', fontSize: '15px' }}>
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault()
                                    setIsShowChallengeManagerModal(true)
                                    setChallengeManagerModal(record.players)
                                }}
                                style={{ color: 'inherit', textDecoration: 'none' }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = '#1890ff' }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = 'inherit' }}
                            >
                                {record.team} <span className={styles.tipIcon} />
                            </a>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div style={{ marginRight: '10px', fontSize: '16px', fontWeight: 'bold' }}>
                                {record.score > 0 ? record.score : <NativeSpin size="small" />}
                            </div>
                        </div>
                    </div>
                )
            },
        }
    ]

    const dataSource = challenge_team_data.map((item, index) => {
        let { team, players } = item
        let score = calculateChallengeTeamScore(team, players)

        return {
            key: index,
            team: team,
            players: players,
            score: score
        }
    })

    return (
        <div style={{ marginTop: '8px', marginBottom: '8px' }}>
            <div style={{
                fontSize: '16px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#262626',
                paddingLeft: '4px',
                borderLeft: '4px solid #fa8c16'
            }}>
                踢馆球队
            </div>
            <NativeTable
                columns={columns}
                dataSource={dataSource}
                pagination={false}
                showHeader={false}
                size="middle"
            />
            <ChallengeManagerModal
                isShowChallengeManagerModal={isShowChallengeManagerModal}
                setIsShowChallengeManagerModal={setIsShowChallengeManagerModal}
                challengeManagerModal={challengeManagerModal}
                setChallengeManagerModal={setChallengeManagerModal}
            />
        </div>
    )
}

function SquadDiff({ isShowSquadDiff, setIsShowSquadDiff, modalInfo }) {
    let { fixtures, fixtures_real, select_round, bootstrap, lastFinishedEvent } = useModelState()
    let [teamsInfo, setTeamsInfo] = useState({
        home_team_data: [],
        away_team_data: [],
    })
    let { fetchLatestEntrysPicks } = useCtrl()
    
    // Ensure fixture exists
    let currentFixture = fixtures ? fixtures.find((item) => item.event === select_round) : null

    useEffect(() => {
        const fetchTeamData = async () => {
            if (!modalInfo) {
                return
            }

            let { Home_team, Away_team } = modalInfo
            let home_team_ids = Home_team?.players.map((item) => item.id)
            let away_team_ids = Away_team?.players.map((item) => item.id)

            if (!home_team_ids || !away_team_ids) return

            let home_team_data = await fetchLatestEntrysPicks(home_team_ids)
            let away_team_data = await fetchLatestEntrysPicks(away_team_ids)

            setTeamsInfo({
                home_team_data,
                away_team_data,
            })
        }
        
        fetchTeamData()
    }, [modalInfo])

    if (!modalInfo || !bootstrap || !currentFixture) {
        return null
    }

    let { elements, teams } = bootstrap

    let all_team_details = []
    let home_team_details = []
    let away_team_details = []

    teamsInfo.home_team_data.forEach((item) => {
        let { element, multiplier } = item
        let playerInfo = elements.find((item) => item.id === element)
        let teamName = teams.find((team) => team.id === playerInfo.team).short_name
        let displayName = playerInfo.web_name + ' (' + teamName + ')'
        let event_points = playerInfo.event_points

        if (home_team_details.find((item) => item.element === element)) {
            home_team_details.find((item) => item.element === element).count =
                home_team_details.find((item) => item.element === element).count + multiplier
        } else {
            home_team_details.push({
                element,
                count: multiplier,
            })
        }

        if (!all_team_details.find((item) => item.element === element)) {
            all_team_details.push({
                element,
                displayName,
                event_points,
                team: playerInfo.team,
            })
        }
    })

    teamsInfo.away_team_data.forEach((item) => {
        let { element, multiplier } = item
        let playerInfo = elements.find((item) => item.id === element)
        let teamName = teams.find((team) => team.id === playerInfo.team).short_name
        let displayName = playerInfo.web_name + ' (' + teamName + ')'
        let event_points = playerInfo.event_points

        if (away_team_details.find((item) => item.element === element)) {
            away_team_details.find((item) => item.element === element).count =
                away_team_details.find((item) => item.element === element).count + multiplier
        } else {
            away_team_details.push({
                element,
                count: multiplier,
            })
        }

        if (!all_team_details.find((item) => item.element === element)) {
            all_team_details.push({
                element,
                displayName,
                event_points,
                team: playerInfo.team,
            })
        }
    })

    // 根据 count 得到 home_team_details 和 away_team_details 相消的结果
    let home_team_details_result = []
    let away_team_details_result = []

    all_team_details.forEach((item) => {
        let { element, displayName, event_points, team } = item

        let matches = currentFixture.list.filter((item) =>
            [item.team_h, item.team_a].includes(team)
        )

        // 真实赛程，用于标记 finished
        let matches_real = fixtures_real.find((item) => item.event === select_round).list.filter((item) =>
            [item.team_h, item.team_a].includes(team)
        )

        let isMatchFinished =
            matches_real && matches_real.length ? matches_real.every((item) => item.finished) : false

        let home_team_details_item = home_team_details.find((item) => item.element === element) || {
            count: 0,
        }
        let away_team_details_item = away_team_details.find((item) => item.element === element) || {
            count: 0,
        }

        if (home_team_details_item.count > away_team_details_item.count) {
            home_team_details_result.push({
                element,
                count: home_team_details_item.count - away_team_details_item.count,
                displayName,
                event_points,
                isMatchFinished,
            })
        } else if (home_team_details_item.count < away_team_details_item.count) {
            away_team_details_result.push({
                element,
                count: away_team_details_item.count - home_team_details_item.count,
                displayName,
                event_points,
                isMatchFinished,
            })
        }
    })

    home_team_details_result = home_team_details_result
        .sort((a, b) => b.count - a.count)
        .filter((item) => !item.isMatchFinished)
    away_team_details_result = away_team_details_result
        .sort((a, b) => b.count - a.count)
        .filter((item) => !item.isMatchFinished)

    let resultlength = Math.max(home_team_details_result.length, away_team_details_result.length)
    let result = Array.from({ length: resultlength })

    let homeLeft = home_team_details_result.reduce((acc, cur) => acc + cur.count, 0)
    let awayLeft = away_team_details_result.reduce((acc, cur) => acc + cur.count, 0)

    let columns = result.length
        ? [
              {
                  title: modalInfo.Home + `${modalInfo.Score_Home ? ` ${modalInfo.Score_Home}` : ''}  剩${homeLeft}`,
                  dataIndex: 'Home',
                  render: (_, record) => {
                      let { Home_finished } = record
                      return (
                          <div
                              style={{
                                  fontWeight: Home_finished ? 'normal' : 'bold',
                                  color: Home_finished ? '#999' : '#333',
                              }}
                              dangerouslySetInnerHTML={{ __html: record.Home }}
                          ></div>
                      )
                  },
              },
              {
                  title: modalInfo.Away + `${modalInfo.Score_Away ? ` ${modalInfo.Score_Away}` : ''}  剩${awayLeft}`,
                  dataIndex: 'Away',
                  render: (_, record) => {
                      let { Away_finished } = record
                      return (
                          <div
                              style={{
                                  fontWeight: Away_finished ? 'normal' : 'bold',
                                  color: Away_finished ? '#999' : '#333',
                              }}
                              dangerouslySetInnerHTML={{ __html: record.Away }}
                          ></div>
                      )
                  },
              },
          ]
        : [
              {
                  title: modalInfo.Home,
                  dataIndex: 'Home',
                  render: () => <NativeSpin size='small'/>,
              },
              {
                  title: modalInfo.Away,
                  dataIndex: 'Away',
                  render: () => <NativeSpin size='small'/>,
              },
          ]

    let dataSource = result.length
        ? result.map((_, index) => {
              let home_team = home_team_details_result[index]
              let away_team = away_team_details_result[index]

              let Home = home_team ? `${home_team.displayName} * ${home_team.count}` : ''
              let Away = away_team ? `${away_team.displayName} * ${away_team.count}` : ''

              if (select_round === lastFinishedEvent) {
                  if (home_team) {
                      if (home_team.isMatchFinished) {
                          Home += `<br/>(${home_team?.event_points} pts)`
                      }
                  }
                  if (away_team) {
                      if (away_team.isMatchFinished) {
                          Away += `<br/>(${away_team?.event_points} pts)`
                      }
                  }
              }

              return {
                  key: index,
                  Home,
                  Away,
                  Home_finished: home_team?.isMatchFinished,
                  Away_finished: away_team?.isMatchFinished,
              }
          })
        : [
              {
                  key: 0,
                  Home: '加载中...',
                  Away: '加载中...',
              },
          ]

    return (
        <NativeModal
            title="阵容Diff (只显示未完赛首发差异球员)"
            visible={isShowSquadDiff}
            onCancel={() => {
                setIsShowSquadDiff(false)
                setTeamsInfo({
                    home_team_data: [],
                    away_team_data: [],
                })
            }}
            footer={null}
        >
            <div style={{ maxHeight: '60vh', overflow: 'scroll' }}>
                <NativeTable columns={columns} dataSource={dataSource} pagination={false} />
            </div>
        </NativeModal>
    )
}

function ManagerModal({
    isShowManagerModal,
    setIsShowManagerModal,
    managerModal,
    setManagerModal,
}) {
    let { select_round } = useModelState()
    let displayRound = select_round ?? 1

    return (
        <NativeModal
            title="队员信息"
            visible={isShowManagerModal}
            onCancel={() => {
                setIsShowManagerModal(false)
                setManagerModal()
            }}
            footer={null}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {managerModal &&
                    managerModal.map((item, index) => {
                        return (
                            <a
                                key={index}
                                href={`https://fantasy.premierleague.com/entry/${item.id}/event/${displayRound}/`}
                                target="_blank"
                            >
                                {item.id}
                            </a>
                        )
                    })}
            </div>
        </NativeModal>
    )
}

function ChallengeManagerModal({
    isShowChallengeManagerModal,
    setIsShowChallengeManagerModal,
    challengeManagerModal,
    setChallengeManagerModal,
}) {
    let { select_round } = useModelState()
    let displayRound = select_round ?? 1

    return (
        <NativeModal
            title="踢馆球队队员信息"
            visible={isShowChallengeManagerModal}
            onCancel={() => {
                setIsShowChallengeManagerModal(false)
                setChallengeManagerModal()
            }}
            footer={null}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {challengeManagerModal &&
                    challengeManagerModal.map((item, index) => {
                        return (
                            <a
                                key={index}
                                href={`https://fantasy.premierleague.com/entry/${item.id}/event/${displayRound}/`}
                                target="_blank"
                            >
                                {item.id}
                            </a>
                        )
                    })}
            </div>
        </NativeModal>
    )
}
