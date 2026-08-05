'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface PlayerInfo {
  id: number
  entryId: number
}

interface PlayerDisplayInfo {
  name: string
  managerName: string
}

interface TeamInfo {
  id: number
  plTeam: string
  name: string
  players: PlayerInfo[]
}

export default function MyTeamPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [team, setTeam] = useState<TeamInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [entryIds, setEntryIds] = useState<string[]>([])
  const [playerNames, setPlayerNames] = useState<Map<number, PlayerDisplayInfo>>(new Map())
  const [currentSetting, setCurrentSetting] = useState<{ event: number; benchIds: number[]; captainId: number | null; inherited: boolean } | null>(null)
  const [nextEvent, setNextEvent] = useState<number | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  const role = (session?.user as any)?.role

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      if (!['admin', 'manager'].includes(role)) {
        router.push('/team_h2h')
        return
      }
      fetchMyTeam()
    }
  }, [status, role])

  const fetchPlayerNames = async (players: PlayerInfo[]) => {
    const namesMap = new Map<number, PlayerDisplayInfo>()
    try {
      const res = await fetch('/api/team-h2h/entries-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: players.map((p) => p.entryId) }),
      })
      if (res.ok) {
        const results = await res.json()
        results.forEach((entry: any) => {
          if (entry.name) {
            namesMap.set(entry.id, {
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
  }

  const fetchMyTeam = async () => {
    setLoading(true)
    setError('')
    const res = await fetch('/api/team-h2h/my-team')
    if (res.ok) {
      const data = await res.json()
      setTeam(data)
      setEntryIds(data.players.map((p: PlayerInfo) => String(p.entryId)))
      fetchPlayerNames(data.players)
      fetchCurrentSetting()
    } else {
      try {
        const data = await res.json()
        setError(data.error || '获取球队信息失败')
      } catch {
        setError('你还不是任何球队的经理')
      }
    }
    setLoading(false)
  }

  const fetchCurrentSetting = async () => {
    try {
      // Get next event
      const eventsRes = await fetch('/api/team-h2h/events')
      if (!eventsRes.ok) return
      const events = await eventsRes.json()
      const now = Date.now()
      const next = events.find((e: any) => new Date(e.deadline_time).getTime() > now)
      const event = next ? next.id : events.length > 0 ? events[events.length - 1].id : null
      if (!event) return
      setNextEvent(event)

      const settingRes = await fetch(`/api/team-h2h/gameweek-setting?event=${event}`)
      if (settingRes.ok) {
        const setting = await settingRes.json()
        setCurrentSetting({ event, benchIds: setting.benchIds || [], captainId: setting.captainId, inherited: setting.inherited || false })
      }
    } catch {
      // ignore
    }
  }

  const handleEntryChange = (index: number, value: string) => {
    const newIds = [...entryIds]
    newIds[index] = value
    setEntryIds(newIds)
  }

  const addPlayer = () => {
    if (entryIds.length >= 10) return
    setEntryIds([...entryIds, ''])
  }

  const removePlayer = (index: number) => {
    if (entryIds.length <= 1) return
    setEntryIds(entryIds.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    setError('')
    setSuccess('')

    const ids = entryIds.map((id) => parseInt(id, 10)).filter((id) => !isNaN(id) && id > 0)

    if (ids.length === 0) {
      setError('至少需要 1 名队员')
      return
    }

    if (ids.length > 10) {
      setError('最多 10 名队员')
      return
    }

    if (new Set(ids).size !== ids.length) {
      setError('不能有重复的 Entry ID')
      return
    }

    setSaving(true)
    const res = await fetch('/api/team-h2h/my-team', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entryIds: ids }),
    })

    if (res.ok) {
      const data = await res.json()
      setTeam(data)
      setEntryIds(data.players.map((p: PlayerInfo) => String(p.entryId)))
      fetchPlayerNames(data.players)
      setSuccess('保存成功！')
      setTimeout(() => setSuccess(''), 3000)
    } else {
      try {
        const data = await res.json()
        setError(data.error || '保存失败')
      } catch {
        setError('保存失败')
      }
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

  if (error && !team) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <div style={{ color: '#ff4d4f' }}>{error}</div>
        <Link href="/team_h2h" style={{ color: '#1890ff', textDecoration: 'none' }}>← 返回主页</Link>
      </div>
    )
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>
            我的球队
          </h1>
          <div style={{ display: 'flex', gap: '12px', fontSize: '14px' }}>
            <Link href="/my-team/gameweek" style={{ color: '#1890ff', textDecoration: 'none' }}>
              每轮设置
            </Link>
            <Link href="/team_h2h" style={{ color: '#8c8c8c', textDecoration: 'none' }}>
              ← 返回主页
            </Link>
          </div>
        </div>

        {team && (
          <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#f6ffed', borderRadius: '8px', border: '1px solid #b7eb8f' }}>
            <div style={{ fontSize: '16px', fontWeight: '600' }}>{team.name}</div>
            <div style={{ fontSize: '13px', color: '#8c8c8c', marginTop: '4px' }}>
              {team.plTeam} · 球队 ID: {team.id}
            </div>
          </div>
        )}

        {/* Current GW setting summary */}
        {currentSetting && nextEvent && (
          <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#e6f7ff', borderRadius: '8px', border: '1px solid #91d5ff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontSize: '14px', fontWeight: '600', color: '#1890ff' }}>
                GW{nextEvent} 当前设置
                {currentSetting.inherited && <span style={{ fontSize: '12px', color: '#faad14', marginLeft: '8px' }}>(继承自上轮)</span>}
              </div>
              <Link href="/my-team/gameweek" style={{
                padding: '3px 10px',
                fontSize: '12px',
                border: '1px solid #1890ff',
                borderRadius: '4px',
                backgroundColor: '#fff',
                color: '#1890ff',
                textDecoration: 'none',
              }}>
                修改
              </Link>
            </div>
            {currentSetting.captainId ? (
              <div style={{ fontSize: '13px', marginBottom: '4px' }}>
                <span style={{ color: '#595959' }}>队长 (C)：</span>
                <span style={{ fontWeight: '500' }}>
                  {playerNames.get(currentSetting.captainId)?.name || currentSetting.captainId}
                </span>
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: '#ff4d4f', marginBottom: '4px' }}>⚠️ 未设置队长</div>
            )}
            {currentSetting.benchIds.length > 0 ? (
              <div style={{ fontSize: '13px' }}>
                <span style={{ color: '#595959' }}>替补：</span>
                <span style={{ fontWeight: '500' }}>
                  {currentSetting.benchIds.map((id) => playerNames.get(id)?.name || id).join('、')}
                </span>
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: '#ff4d4f' }}>⚠️ 未设置替补</div>
            )}
          </div>
        )}

        {!currentSetting && nextEvent && (
          <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#fff2f0', borderRadius: '8px', border: '1px solid #ffccc7' }}>
            <div style={{ fontSize: '13px', color: '#ff4d4f' }}>
              ⚠️ GW{nextEvent} 尚未设置队长和替补，请前往 <Link href="/my-team/gameweek" style={{ color: '#1890ff' }}>每轮设置</Link> 配置
            </div>
          </div>
        )}

        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ fontSize: '14px', fontWeight: '500', color: '#595959' }}>
              队员 ({entryIds.filter((id) => id && parseInt(id) > 0).length}/10)
            </div>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                style={{
                  padding: '4px 12px',
                  fontSize: '13px',
                  border: '1px solid #1890ff',
                  borderRadius: '4px',
                  backgroundColor: '#fff',
                  color: '#1890ff',
                  cursor: 'pointer',
                }}
              >
                修改成员
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(false)}
                style={{
                  padding: '4px 12px',
                  fontSize: '13px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  backgroundColor: '#fff',
                  color: '#595959',
                  cursor: 'pointer',
                }}
              >
                取消编辑
              </button>
            )}
          </div>

          {!isEditing ? (
            // View mode - just show player list
            <div>
              {entryIds.map((id, index) => {
                const entryId = parseInt(id, 10)
                const info = !isNaN(entryId) ? playerNames.get(entryId) : null
                return (
                  <div key={index} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 12px',
                    marginBottom: '4px',
                    borderRadius: '6px',
                    backgroundColor: '#fafafa',
                    border: '1px solid #f0f0f0',
                  }}>
                    <span style={{ fontSize: '13px', color: '#8c8c8c', width: '24px' }}>
                      {index + 1}.
                    </span>
                    <div style={{ flex: 1 }}>
                      {info ? (
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: '500' }}>{info.name}</div>
                          <div style={{ fontSize: '11px', color: '#8c8c8c' }}>{info.managerName}</div>
                        </div>
                      ) : (
                        <span style={{ fontSize: '14px', color: '#595959' }}>{id}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            // Edit mode - show inputs with remove buttons
            <div>
              <div style={{ fontSize: '12px', color: '#8c8c8c', marginBottom: '12px' }}>
                每位队员的 FPL Entry ID 可在其 FPL 主页 URL 中找到（最多 10 人）
              </div>

              {entryIds.map((id, index) => {
                const entryId = parseInt(id, 10)
                const info = !isNaN(entryId) ? playerNames.get(entryId) : null
                return (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', color: '#8c8c8c', width: '24px' }}>
                      {index + 1}.
                    </span>
                    <div style={{ flex: 1 }}>
                      <input
                        type="number"
                        value={id}
                        onChange={(e) => handleEntryChange(index, e.target.value)}
                        placeholder="Entry ID"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          border: '1px solid #d9d9d9',
                          borderRadius: '6px',
                          fontSize: '14px',
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                      {info && (
                        <div style={{ fontSize: '12px', color: '#1890ff', marginTop: '2px', paddingLeft: '4px' }}>
                          {info.name} <span style={{ color: '#8c8c8c' }}>({info.managerName})</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removePlayer(index)}
                      disabled={entryIds.length <= 1}
                      style={{
                        padding: '6px 10px',
                        fontSize: '12px',
                        border: '1px solid #d9d9d9',
                        borderRadius: '4px',
                        backgroundColor: '#fff',
                        cursor: entryIds.length <= 1 ? 'not-allowed' : 'pointer',
                        color: '#ff4d4f',
                        opacity: entryIds.length <= 1 ? 0.4 : 1,
                      }}
                    >
                      移除
                    </button>
                  </div>
                )
              })}

              {entryIds.length < 12 && (
                <button
                  onClick={addPlayer}
                  style={{
                    marginTop: '8px',
                    padding: '6px 12px',
                    fontSize: '13px',
                    border: '1px dashed #d9d9d9',
                    borderRadius: '6px',
                    backgroundColor: '#fafafa',
                    cursor: 'pointer',
                    color: '#1890ff',
                    width: '100%',
                  }}
                >
                  + 添加队员
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div style={{ color: '#ff4d4f', fontSize: '13px', marginBottom: '12px' }}>{error}</div>
        )}
        {success && (
          <div style={{ color: '#52c41a', fontSize: '13px', marginBottom: '12px' }}>{success}</div>
        )}

        {isEditing && (
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: '#1890ff',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '15px',
              fontWeight: '500',
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? '保存中...' : '保存队员名单'}
          </button>
        )}
      </div>
    </div>
  )
}
