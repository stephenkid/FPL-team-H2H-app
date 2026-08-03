'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface PlayerInfo {
  id: number
  entryId: number
}

interface PlayerDisplayInfo {
  entryId: number
  name: string
  managerName: string
}

interface TeamInfo {
  id: number
  plTeam: string
  name: string
  players: PlayerInfo[]
}

interface GameweekSettingData {
  teamId: number
  event: number
  benchIds: number[]
  captainId: number | null
  inherited: boolean
  inheritedFrom?: number
}

interface EventInfo {
  id: number
  deadline_time: string
  name: string
}

export default function GameweekSettingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [team, setTeam] = useState<TeamInfo | null>(null)
  const [playerNames, setPlayerNames] = useState<Map<number, PlayerDisplayInfo>>(new Map())
  const [events, setEvents] = useState<EventInfo[]>([])
  const [currentEvent, setCurrentEvent] = useState<number>(0)
  const [selectedEvent, setSelectedEvent] = useState<number>(0)
  const [benchIds, setBenchIds] = useState<number[]>([])
  const [captainId, setCaptainId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deadline, setDeadline] = useState<Date | null>(null)
  const [timeLeft, setTimeLeft] = useState('')
  const [isLocked, setIsLocked] = useState(false)
  const [inherited, setInherited] = useState(false)
  const [inheritedFrom, setInheritedFrom] = useState<number | undefined>()

  const role = (session?.user as any)?.role

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      if (!['admin', 'manager'].includes(role)) {
        router.push('/team_h2h')
        return
      }
      loadInitialData()
    }
  }, [status, role])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      // Fetch team info
      const teamRes = await fetch('/api/team-h2h/my-team')
      if (!teamRes.ok) {
        setError('获取球队信息失败')
        setLoading(false)
        return
      }
      const teamData = await teamRes.json()
      setTeam(teamData)

      // Fetch player names
      const namesMap = new Map<number, PlayerDisplayInfo>()
      try {
        const namesRes = await fetch('/api/team-h2h/entries-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: teamData.players.map((p: PlayerInfo) => p.entryId) }),
        })
        if (namesRes.ok) {
          const results = await namesRes.json()
          results.forEach((entry: any) => {
            if (entry.name) {
              namesMap.set(entry.id, {
                entryId: entry.id,
                name: entry.name,
                managerName: `${entry.player_first_name || ''} ${entry.player_last_name || ''}`.trim(),
              })
            }
          })
        }
      } catch {
        // ignore
      }
      setPlayerNames(namesMap)

      // Fetch bootstrap for events
      const eventsRes = await fetch('/api/team-h2h/events')
      let eventsData: EventInfo[] = []
      if (eventsRes.ok) {
        eventsData = await eventsRes.json()
      }
      setEvents(eventsData)

      // Determine next upcoming event (first event whose deadline hasn't passed)
      const now = Date.now()
      const nextEvent = eventsData.find((e) => new Date(e.deadline_time).getTime() > now)
      const eventToSelect = nextEvent ? nextEvent.id : eventsData.length > 0 ? eventsData[eventsData.length - 1].id : 1
      setCurrentEvent(eventToSelect)
      setSelectedEvent(eventToSelect)

      // Load setting for this event
      await loadSetting(eventToSelect)
    } catch {
      setError('加载失败')
    }
    setLoading(false)
  }

  const loadSetting = useCallback(async (event: number) => {
    const res = await fetch(`/api/team-h2h/gameweek-setting?event=${event}`)
    if (res.ok) {
      const data: GameweekSettingData = await res.json()
      setBenchIds(data.benchIds || [])
      setCaptainId(data.captainId)
      setInherited(data.inherited || false)
      setInheritedFrom(data.inheritedFrom)
    } else {
      setBenchIds([])
      setCaptainId(null)
      setInherited(false)
      setInheritedFrom(undefined)
    }
  }, [])

  // Update deadline and lock status when selectedEvent changes
  useEffect(() => {
    if (events.length === 0 || !selectedEvent) return
    const eventData = events.find((e) => e.id === selectedEvent)
    if (eventData) {
      const dl = new Date(eventData.deadline_time)
      setDeadline(dl)
      setIsLocked(Date.now() >= dl.getTime())
    }
  }, [selectedEvent, events])

  // Countdown timer
  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => {
      const now = Date.now()
      const diff = deadline.getTime() - now
      if (diff <= 0) {
        setTimeLeft('已截止')
        setIsLocked(true)
        clearInterval(timer)
        return
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      const secs = Math.floor((diff % (1000 * 60)) / 1000)
      setTimeLeft(
        days > 0
          ? `${days}天 ${hours}时 ${mins}分`
          : hours > 0
          ? `${hours}时 ${mins}分 ${secs}秒`
          : `${mins}分 ${secs}秒`
      )
    }, 1000)
    return () => clearInterval(timer)
  }, [deadline])

  const handleEventChange = async (event: number) => {
    setSelectedEvent(event)
    setError('')
    setSuccess('')
    await loadSetting(event)
  }

  const toggleBench = (entryId: number) => {
    if (isLocked) return
    if (benchIds.includes(entryId)) {
      setBenchIds(benchIds.filter((id) => id !== entryId))
    } else {
      if (benchIds.length >= 3) {
        setError('最多选 3 名替补')
        return
      }
      // If this player is captain, remove captain first
      if (captainId === entryId) {
        setCaptainId(null)
      }
      setBenchIds([...benchIds, entryId])
    }
    setError('')
  }

  const toggleCaptain = (entryId: number) => {
    if (isLocked) return
    if (benchIds.includes(entryId)) {
      setError('替补不能设为队长')
      return
    }
    setCaptainId(captainId === entryId ? null : entryId)
    setError('')
  }

  const handleSave = async () => {
    setError('')
    setSuccess('')

    if (benchIds.length !== 3) {
      setError('必须选择 3 名替补')
      return
    }
    if (!captainId) {
      setError('必须选择 1 名队长')
      return
    }

    setSaving(true)
    const res = await fetch('/api/team-h2h/gameweek-setting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: selectedEvent, benchIds, captainId }),
    })

    if (res.ok) {
      setSuccess('保存成功！')
      setInherited(false)
      setInheritedFrom(undefined)
      setTimeout(() => setSuccess(''), 3000)
    } else {
      const data = await res.json()
      setError(data.error || '保存失败')
    }
    setSaving(false)
  }

  if (status === 'loading' || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        加载中...
      </div>
    )
  }

  if (!team) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <div style={{ color: '#ff4d4f' }}>{error || '获取球队信息失败'}</div>
        <Link href="/team_h2h" style={{ color: '#1890ff', textDecoration: 'none' }}>← 返回主页</Link>
      </div>
    )
  }

  const startingPlayers = team.players.filter((p) => !benchIds.includes(p.entryId))
  const benchPlayers = team.players.filter((p) => benchIds.includes(p.entryId))

  const getPlayerLabel = (entryId: number) => {
    const info = playerNames.get(entryId)
    if (info) {
      return (
        <div>
          <div style={{ fontSize: '14px', fontWeight: '500' }}>{info.name}</div>
          <div style={{ fontSize: '11px', color: '#8c8c8c' }}>{info.managerName}</div>
        </div>
      )
    }
    return <span style={{ fontSize: '14px' }}>{entryId}</span>
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fafafa', padding: '16px' }}>
      <div style={{
        maxWidth: '500px',
        margin: '0 auto',
        backgroundColor: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        padding: '24px',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h1 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>
            每轮设置
          </h1>
          <div style={{ display: 'flex', gap: '12px', fontSize: '13px' }}>
            <Link href="/my-team" style={{ color: '#1890ff', textDecoration: 'none' }}>我的球队</Link>
            <Link href="/team_h2h" style={{ color: '#8c8c8c', textDecoration: 'none' }}>← 返回主页</Link>
          </div>
        </div>

        {/* Team info */}
        <div style={{ marginBottom: '16px', padding: '8px 12px', backgroundColor: '#f6ffed', borderRadius: '8px', fontSize: '14px' }}>
          <strong>{team.name}</strong> ({team.plTeam})
        </div>

        {/* Event selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <label style={{ fontSize: '14px', color: '#595959' }}>Gameweek:</label>
          <select
            value={selectedEvent}
            onChange={(e) => handleEventChange(parseInt(e.target.value, 10))}
            style={{
              padding: '6px 10px',
              border: '1px solid #d9d9d9',
              borderRadius: '6px',
              fontSize: '14px',
            }}
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>GW{ev.id}</option>
            ))}
          </select>
        </div>

        {/* Deadline countdown */}
        <div style={{
          marginBottom: '16px',
          padding: '10px 12px',
          borderRadius: '8px',
          backgroundColor: isLocked ? '#fff2f0' : '#e6f7ff',
          border: `1px solid ${isLocked ? '#ffccc7' : '#91d5ff'}`,
        }}>
          <div style={{ fontSize: '13px', color: isLocked ? '#ff4d4f' : '#1890ff' }}>
            {isLocked ? '⏰ 已超过截止时间，本轮无法修改' : `⏳ 距离截止: ${timeLeft}`}
          </div>
          {deadline && (
            <div style={{ fontSize: '12px', color: '#8c8c8c', marginTop: '4px' }}>
              DDL: {deadline.toLocaleString('zh-CN')}
            </div>
          )}
        </div>

        {/* Inherited warning */}
        {inherited && (
          <div style={{
            marginBottom: '12px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#fffbe6',
            border: '1px solid #ffe58f',
            fontSize: '13px',
            color: '#d48806',
          }}>
            ⚠️ 本轮尚未设置，当前显示的是 GW{inheritedFrom} 的设置。保存后将应用到 GW{selectedEvent}。
          </div>
        )}

        {/* Instructions */}
        <div style={{ fontSize: '13px', color: '#8c8c8c', marginBottom: '12px' }}>
          选择 <strong>3 名替补</strong>（不计分）和 <strong>1 名队长</strong>（得分翻倍）
        </div>

        {/* Starting players */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#262626', paddingLeft: '4px', borderLeft: '4px solid #52c41a' }}>
            上场 ({startingPlayers.length}/9)
          </div>
          {startingPlayers.map((player) => (
            <div
              key={player.entryId}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                marginBottom: '4px',
                borderRadius: '6px',
                backgroundColor: captainId === player.entryId ? '#e6f7ff' : '#fafafa',
                border: captainId === player.entryId ? '1px solid #91d5ff' : '1px solid #f0f0f0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {getPlayerLabel(player.entryId)}
                {captainId === player.entryId && (
                  <span style={{
                    padding: '1px 6px',
                    borderRadius: '3px',
                    fontSize: '11px',
                    backgroundColor: '#1890ff',
                    color: '#fff',
                    fontWeight: '500',
                  }}>
                    C
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => toggleCaptain(player.entryId)}
                  disabled={isLocked}
                  style={{
                    padding: '3px 8px',
                    fontSize: '12px',
                    border: '1px solid #1890ff',
                    borderRadius: '4px',
                    backgroundColor: captainId === player.entryId ? '#1890ff' : '#fff',
                    color: captainId === player.entryId ? '#fff' : '#1890ff',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    opacity: isLocked ? 0.5 : 1,
                  }}
                >
                  {captainId === player.entryId ? '取消队长' : '设为队长'}
                </button>
                <button
                  onClick={() => toggleBench(player.entryId)}
                  disabled={isLocked}
                  style={{
                    padding: '3px 8px',
                    fontSize: '12px',
                    border: '1px solid #faad14',
                    borderRadius: '4px',
                    backgroundColor: '#fff',
                    color: '#faad14',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    opacity: isLocked ? 0.5 : 1,
                  }}
                >
                  替补
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bench players */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#262626', paddingLeft: '4px', borderLeft: '4px solid #faad14' }}>
            替补 ({benchPlayers.length}/3)
          </div>
          {benchPlayers.length === 0 && (
            <div style={{ fontSize: '13px', color: '#bfbfbf', padding: '8px 12px' }}>
              尚未选择替补
            </div>
          )}
          {benchPlayers.map((player) => (
            <div
              key={player.entryId}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                marginBottom: '4px',
                borderRadius: '6px',
                backgroundColor: '#fffbe6',
                border: '1px solid #ffe58f',
              }}
            >
              <span style={{ fontSize: '14px', color: '#8c8c8c' }}>
                {getPlayerLabel(player.entryId)}
              </span>
              <button
                onClick={() => toggleBench(player.entryId)}
                disabled={isLocked}
                style={{
                  padding: '3px 8px',
                  fontSize: '12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  backgroundColor: '#fff',
                  color: '#595959',
                  cursor: isLocked ? 'not-allowed' : 'pointer',
                  opacity: isLocked ? 0.5 : 1,
                }}
              >
                取消替补
              </button>
            </div>
          ))}
        </div>

        {/* Error / Success */}
        {error && <div style={{ color: '#ff4d4f', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}
        {success && <div style={{ color: '#52c41a', fontSize: '13px', marginBottom: '12px' }}>{success}</div>}

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={saving || isLocked}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: isLocked ? '#d9d9d9' : '#1890ff',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '15px',
            fontWeight: '500',
            cursor: saving || isLocked ? 'not-allowed' : 'pointer',
            opacity: saving ? 0.7 : 1,
          }}
        >
          {isLocked ? '已截止' : saving ? '保存中...' : '保存本轮设置'}
        </button>
      </div>
    </div>
  )
}
