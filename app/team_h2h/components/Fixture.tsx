import { useEffect, useState, useMemo } from 'react'
import { NativeTable, NativeSpin, NativeButton, NativeModal } from '../../components/NativeComponents'
import { useModelState, useCtrl } from '../context'
import { calculateTeamScore } from '../../../lib/scoring'
import { rankPlayers, calculateIndividualFixtureResult, PlayerNetPoints } from '../../../lib/individual-scoring'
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
    const [expandedTeam, setExpandedTeam] = useState<number | null>(null)
    const [expandedIndiv, setExpandedIndiv] = useState<number | null>(null)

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
                  Home_team_id: team_h,
                  Away_team_id: team_a,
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
                  Home_team_id: team_h,
                  Away_team_id: team_a,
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
                  Home_team_id: team_h,
                  Away_team_id: team_a,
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
                {/* Header row */}
                <div style={{ display: 'flex', alignItems: 'center', padding: '4px 10px', gap: '6px', fontSize: '12px', color: '#8c8c8c', borderBottom: '1px solid #f0f0f0', marginBottom: '4px' }}>
                    <div style={{ flex: 1 }}>Home</div>
                    <div style={{ flex: 1, textAlign: 'right' }}>Away</div>
                    <div style={{ width: '36px', textAlign: 'center' }}>团体赛</div>
                    <div style={{ width: '36px', textAlign: 'center' }}>个人赛</div>
                </div>
                {dataSource.map((record, index) => (
                    <FixtureRow
                        key={index}
                        record={record}
                        index={index}
                        columns={columns}
                        selectRound={select_round}
                        leagueData={league_data}
                        expandedTeam={expandedTeam}
                        setExpandedTeam={setExpandedTeam}
                        expandedIndiv={expandedIndiv}
                        setExpandedIndiv={setExpandedIndiv}
                    />
                ))}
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

function FixtureRow({ record, index, columns, selectRound, leagueData, expandedTeam, setExpandedTeam, expandedIndiv, setExpandedIndiv }) {
    const isTeamExpanded = expandedTeam === index
    const isIndivExpanded = expandedIndiv === index
    const [playerNames, setPlayerNames] = useState<Map<number, string>>(new Map())
    const [namesLoaded, setNamesLoaded] = useState(false)

    // Fetch player names when any panel is expanded
    useEffect(() => {
        if ((isTeamExpanded || isIndivExpanded) && !namesLoaded && leagueData) {
            const homeData = leagueData.find((d) => d.id === record.Home_team_id)
            const awayData = leagueData.find((d) => d.id === record.Away_team_id)
            if (!homeData || !awayData) return

            const allIds = [
                ...homeData.players.map((p) => p.id),
                ...awayData.players.map((p) => p.id),
            ]

            fetch('/api/team-h2h/entries-batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: allIds }),
            })
                .then((res) => res.ok ? res.json() : [])
                .then((results) => {
                    const map = new Map<number, string>()
                    results.forEach((entry: any) => {
                        if (entry.name) map.set(entry.id, entry.name)
                    })
                    setPlayerNames(map)
                    setNamesLoaded(true)
                })
                .catch(() => setNamesLoaded(true))
        }
    }, [isTeamExpanded, isIndivExpanded, namesLoaded, leagueData, record])

    return (
        <div style={{ marginBottom: '4px', border: '1px solid #f0f0f0', borderRadius: '8px', overflow: 'hidden' }}>
            {/* Main row */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '8px 10px', gap: '6px' }}>
                <div style={{ flex: 1, fontWeight: '600', fontSize: '14px' }}>
                    {record.Home}
                    {record.Score_Home !== undefined && (
                        <span style={{
                            marginLeft: '6px',
                            fontWeight: '600',
                            fontSize: '13px',
                            color: record.Score_Home > record.Score_Away ? '#52c41a' : record.Score_Home < record.Score_Away ? '#ff4d4f' : '#faad14',
                        }}>
                            {record.Score_Home}
                        </span>
                    )}
                </div>
                <span style={{ color: '#bfbfbf', fontSize: '12px' }}>vs</span>
                <div style={{ flex: 1, textAlign: 'right', fontWeight: '600', fontSize: '14px' }}>
                    {record.Score_Away !== undefined && (
                        <span style={{
                            marginRight: '6px',
                            fontWeight: '600',
                            fontSize: '13px',
                            color: record.Score_Away > record.Score_Home ? '#52c41a' : record.Score_Away < record.Score_Home ? '#ff4d4f' : '#faad14',
                        }}>
                            {record.Score_Away}
                        </span>
                    )}
                    {record.Away}
                </div>
                {/* Toggle buttons */}
                <button
                    onClick={() => setExpandedTeam(isTeamExpanded ? null : index)}
                    style={{
                        width: '36px',
                        padding: '3px 0',
                        fontSize: '11px',
                        border: `1px solid ${isTeamExpanded ? '#1890ff' : '#d9d9d9'}`,
                        borderRadius: '3px',
                        backgroundColor: isTeamExpanded ? '#e6f7ff' : '#fff',
                        color: isTeamExpanded ? '#1890ff' : '#8c8c8c',
                        cursor: 'pointer',
                        textAlign: 'center',
                    }}
                >
                    {isTeamExpanded ? '▲' : '▼'}
                </button>
                <button
                    onClick={() => setExpandedIndiv(isIndivExpanded ? null : index)}
                    style={{
                        width: '36px',
                        padding: '3px 0',
                        fontSize: '11px',
                        border: `1px solid ${isIndivExpanded ? '#722ed1' : '#d9d9d9'}`,
                        borderRadius: '3px',
                        backgroundColor: isIndivExpanded ? '#f9f0ff' : '#fff',
                        color: isIndivExpanded ? '#722ed1' : '#8c8c8c',
                        cursor: 'pointer',
                        textAlign: 'center',
                    }}
                >
                    {isIndivExpanded ? '▲' : '▼'}
                </button>
            </div>

            {/* Team detail expand */}
            {isTeamExpanded && (
                <TeamDetailPanel record={record} playerNames={playerNames} />
            )}

            {/* Individual detail expand */}
            {isIndivExpanded && (
                <IndividualDetailPanel
                    teamH={record.Home_team_id}
                    teamA={record.Away_team_id}
                    selectRound={selectRound}
                    leagueData={leagueData}
                    homeName={record.Home}
                    awayName={record.Away}
                    playerNames={playerNames}
                />
            )}
        </div>
    )
}

function TeamDetailPanel({ record, playerNames }) {
    const { league_data, select_round, gameweekSettings } = useModelState()

    if (!league_data || !select_round) {
        return <div style={{ padding: '10px 12px', fontSize: '13px', color: '#8c8c8c' }}>暂无详情</div>
    }

    const homeTeamId = record.Home_team_id
    const awayTeamId = record.Away_team_id

    const homeSetting = gameweekSettings?.find((s) => s.teamId === homeTeamId)
    const awaySetting = gameweekSettings?.find((s) => s.teamId === awayTeamId)

    const homeData = league_data.find((d) => d.id === homeTeamId)
    const awayData = league_data.find((d) => d.id === awayTeamId)

    if (!homeData || !awayData) {
        return <div style={{ padding: '10px 12px', fontSize: '13px', color: '#8c8c8c' }}>暂无详情</div>
    }

    const getTeamPlayers = (teamData, setting) => {
        const players = teamData.players.map((p) => {
            const gw = p.current.find((g) => g.event === select_round)
            const netPoints = gw ? gw.points - gw.event_transfers_cost : 0
            const isBenched = setting?.benchIds?.includes(p.id) || false
            const isCaptain = setting?.captainId === p.id
            return { entryId: p.id, netPoints, isBenched, isCaptain, name: playerNames.get(p.id) || `${p.id}` }
        })
        const captain = players.find((p) => p.isCaptain)
        const starters = players.filter((p) => !p.isBenched && !p.isCaptain).sort((a, b) => b.netPoints - a.netPoints)
        const bench = players.filter((p) => p.isBenched)
        const totalScore = starters.reduce((sum, p) => sum + p.netPoints, 0) + (captain ? captain.netPoints * 2 : 0)
        return { captain, starters, bench, totalScore }
    }

    const home = getTeamPlayers(homeData, homeSetting)
    const away = getTeamPlayers(awayData, awaySetting)

    const renderSide = (data, teamName, color) => (
        <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: '600', color, marginBottom: '6px', paddingBottom: '4px', borderBottom: '1px solid #f0f0f0' }}>
                {teamName} <span style={{ fontWeight: '400', color: '#595959' }}>({data.totalScore})</span>
            </div>
            {data.captain && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: '12px' }}>
                    <span><span style={{ backgroundColor: '#ff4d4f', color: '#fff', padding: '0 4px', borderRadius: '2px', fontSize: '10px', marginRight: '4px' }}>C</span>{data.captain.name}</span>
                    <span style={{ fontWeight: '600', color: '#52c41a' }}>{data.captain.netPoints}×2</span>
                </div>
            )}
            {data.starters.map((p) => (
                <div key={p.entryId} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', fontSize: '12px', color: '#595959' }}>
                    <span style={{ paddingLeft: '20px' }}>{p.name}</span>
                    <span>{p.netPoints}</span>
                </div>
            ))}
            {data.bench.length > 0 && (
                <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px dashed #f0f0f0' }}>
                    {data.bench.map((p) => (
                        <div key={p.entryId} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', fontSize: '12px', color: '#bfbfbf' }}>
                            <span style={{ paddingLeft: '20px' }}>{p.name} <span style={{ fontSize: '10px' }}>(替补)</span></span>
                            <span style={{ textDecoration: 'line-through' }}>{p.netPoints}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )

    return (
        <div style={{ padding: '10px 12px', borderTop: '1px solid #f0f0f0', backgroundColor: '#fafbfc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#1890ff' }}>团体赛详情</span>
                <span style={{ fontSize: '14px', fontWeight: '700' }}>
                    <span style={{ color: record.Score_Home >= record.Score_Away ? '#52c41a' : '#ff4d4f' }}>{record.Score_Home}</span>
                    <span style={{ color: '#bfbfbf', margin: '0 4px' }}>-</span>
                    <span style={{ color: record.Score_Away >= record.Score_Home ? '#52c41a' : '#ff4d4f' }}>{record.Score_Away}</span>
                </span>
            </div>
            <div style={{ display: 'flex', gap: '16px' }}>
                {renderSide(home, record.Home, '#1890ff')}
                {renderSide(away, record.Away, '#fa8c16')}
            </div>
        </div>
    )
}

function IndividualDetailPanel({ teamH, teamA, selectRound, leagueData, homeName, awayName, playerNames }) {
    const result = useMemo(() => {
        if (!leagueData || !selectRound) return null

        const homeData = leagueData.find((d) => d.id === teamH)
        const awayData = leagueData.find((d) => d.id === teamA)
        if (!homeData || !awayData) return null

        const buildHistories = (teamData) =>
            teamData.players.map((p) => {
                const gwNetPoints = new Map<number, number>()
                p.current.forEach((gw) => {
                    gwNetPoints.set(gw.event, gw.points - gw.event_transfers_cost)
                })
                return { entryId: p.id, gwNetPoints }
            })

        const homeRanked = rankPlayers(buildHistories(homeData), selectRound)
        const awayRanked = rankPlayers(buildHistories(awayData), selectRound)

        const homeGwScores: PlayerNetPoints[] = homeData.players.map((p) => {
            const gw = p.current.find((g) => g.event === selectRound)
            return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
        })
        const awayGwScores: PlayerNetPoints[] = awayData.players.map((p) => {
            const gw = p.current.find((g) => g.event === selectRound)
            return { entryId: p.id, netPoints: gw ? gw.points - gw.event_transfers_cost : 0 }
        })

        return calculateIndividualFixtureResult(selectRound, teamH, teamA, homeRanked, awayRanked, homeGwScores, awayGwScores)
    }, [teamH, teamA, selectRound, leagueData])

    if (!result) return <div style={{ padding: '10px 12px', fontSize: '13px', color: '#8c8c8c' }}>暂无数据</div>

    const getBonusLabel = (bonus: number) => {
        if (bonus === 7) return '横扫 +7'
        if (bonus === 2) return '7+胜 +2'
        return ''
    }

    return (
        <div style={{ padding: '10px 12px', borderTop: '1px solid #f0f0f0', backgroundColor: '#faf8ff' }}>
            {/* Header: score summary */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#722ed1' }}>个人赛详情</span>
                <span style={{ fontSize: '14px', fontWeight: '700' }}>
                    <span style={{ color: result.homeTotalPoints >= result.awayTotalPoints ? '#52c41a' : '#ff4d4f' }}>{result.homeTotalPoints}</span>
                    <span style={{ color: '#bfbfbf', margin: '0 4px' }}>-</span>
                    <span style={{ color: result.awayTotalPoints >= result.homeTotalPoints ? '#52c41a' : '#ff4d4f' }}>{result.awayTotalPoints}</span>
                </span>
            </div>

            {/* Score breakdown - both teams */}
            <div style={{ fontSize: '12px', marginBottom: '6px', padding: '6px 8px', backgroundColor: '#f5f0ff', borderRadius: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <span>胜{result.homeWins} 平{result.draws} 负{result.awayWins}</span>
                    <span>胜{result.awayWins} 平{result.draws} 负{result.homeWins}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>基础分 {result.homeMatchupPoints} | 奖励分 {result.homeBonusPoints}{result.homeBonusPoints > 0 ? ` (${getBonusLabel(result.homeBonusPoints)})` : ''}</span>
                    <span>基础分 {result.awayMatchupPoints} | 奖励分 {result.awayBonusPoints}{result.awayBonusPoints > 0 ? ` (${getBonusLabel(result.awayBonusPoints)})` : ''}</span>
                </div>
            </div>

            {/* Matchup rows - color coded background */}
            {result.matchups.map((m, i) => (
                <div key={i} style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '4px 6px',
                    fontSize: '12px',
                    borderBottom: i < result.matchups.length - 1 ? '1px solid #faf5ff' : 'none',
                }}>
                    <span style={{
                        flex: 1,
                        color: m.outcome === 'home_win' ? '#52c41a' : m.outcome === 'away_win' ? '#ff4d4f' : '#595959',
                        fontWeight: m.outcome === 'home_win' ? '600' : '400',
                    }}>
                        <span style={{ color: '#8c8c8c', fontSize: '10px', marginRight: '2px' }}>#{m.rank}</span>
                        {playerNames.get(m.homeEntryId) || m.homeEntryId}
                        <span style={{ marginLeft: '4px', fontWeight: '600' }}>{m.homeNetPoints}</span>
                    </span>
                    <span style={{
                        flex: 1,
                        textAlign: 'right',
                        color: m.outcome === 'away_win' ? '#52c41a' : m.outcome === 'home_win' ? '#ff4d4f' : '#595959',
                        fontWeight: m.outcome === 'away_win' ? '600' : '400',
                    }}>
                        <span style={{ marginRight: '4px', fontWeight: '600' }}>{m.awayNetPoints}</span>
                        {playerNames.get(m.awayEntryId) || m.awayEntryId}
                        <span style={{ color: '#8c8c8c', fontSize: '10px', marginLeft: '2px' }}>#{m.rank}</span>
                    </span>
                </div>
            ))}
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
