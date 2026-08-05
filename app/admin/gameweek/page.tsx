'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminGameweekPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [finalizing, setFinalizing] = useState<number | null>(null)
  const [finalizedEvents, setFinalizedEvents] = useState<number[]>([])
  const [lastFinished, setLastFinished] = useState(0)
  const [message, setMessage] = useState('')

  const isAdmin = (session?.user as any)?.role === 'admin'

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated' && !isAdmin) router.push('/team_h2h')
    else if (status === 'authenticated' && isAdmin) loadData()
  }, [status, isAdmin])

  const loadData = async () => {
    setLoading(true)
    try {
      // Check which events are already finalized
      const finalized: number[] = []
      for (let i = 1; i <= 38; i++) {
        const res = await fetch(`/api/team-h2h/results?event=${i}&type=team`)
        if (res.ok) {
          const data = await res.json()
          if (data.finalized) finalized.push(i)
        }
      }
      setFinalizedEvents(finalized)

      // Get last finished event from bootstrap
      const eventsRes = await fetch('/api/team-h2h/events')
      if (eventsRes.ok) {
        const events = await eventsRes.json()
        const now = Date.now()
        const nextEvent = events.find((e: any) => new Date(e.deadline_time).getTime() > now)
        setLastFinished(nextEvent ? nextEvent.id - 1 : 38)
      }
    } catch {
      // ignore
    }
    setLoading(false)
  }

  const handleFinalize = async (event: number) => {
    setFinalizing(event)
    setMessage('')

    const res = await fetch('/api/admin/finalize-gameweek', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    })

    if (res.ok) {
      const data = await res.json()
      setMessage(`GW${event} 锁定成功！团体赛 ${data.teamResults} 场, 个人赛 ${data.individualResults} 场`)
      setFinalizedEvents([...finalizedEvents, event])
    } else {
      try {
        const data = await res.json()
        setMessage(`错误: ${data.error}`)
      } catch {
        setMessage('锁定失败')
      }
    }
    setFinalizing(null)
  }

  if (status === 'loading' || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        加载中...
      </div>
    )
  }

  // Events that are finished but not yet finalized
  const pendingEvents: number[] = []
  for (let i = 1; i <= lastFinished; i++) {
    if (!finalizedEvents.includes(i)) pendingEvents.push(i)
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fafafa', padding: '16px' }}>
      <div style={{
        maxWidth: '600px',
        margin: '0 auto',
        backgroundColor: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        padding: '24px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>锁定本轮</h1>
          <div style={{ display: 'flex', gap: '12px', fontSize: '14px' }}>
            <Link href="/admin" style={{ color: '#1890ff', textDecoration: 'none' }}>用户管理</Link>
            <Link href="/team_h2h" style={{ color: '#8c8c8c', textDecoration: 'none' }}>← 返回主页</Link>
          </div>
        </div>

        {message && (
          <div style={{
            padding: '10px 12px',
            borderRadius: '6px',
            marginBottom: '16px',
            backgroundColor: message.startsWith('错误') ? '#fff2f0' : '#f6ffed',
            border: `1px solid ${message.startsWith('错误') ? '#ffccc7' : '#b7eb8f'}`,
            fontSize: '13px',
            color: message.startsWith('错误') ? '#ff4d4f' : '#52c41a',
          }}>
            {message}
          </div>
        )}

        {/* Pending (can be finalized) */}
        {pendingEvents.length > 0 ? (
          <div style={{ marginBottom: '20px' }}>
            <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#faad14' }}>
              待锁定 ({pendingEvents.length} 轮)
            </div>
            {pendingEvents.map((event) => (
              <div key={event} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                marginBottom: '4px',
                borderRadius: '6px',
                backgroundColor: '#fffbe6',
                border: '1px solid #ffe58f',
              }}>
                <span style={{ fontSize: '14px' }}>GW{event}</span>
                <button
                  onClick={() => handleFinalize(event)}
                  disabled={finalizing === event}
                  style={{
                    padding: '4px 12px',
                    fontSize: '13px',
                    border: '1px solid #1890ff',
                    borderRadius: '4px',
                    backgroundColor: '#fff',
                    color: '#1890ff',
                    cursor: finalizing === event ? 'not-allowed' : 'pointer',
                    opacity: finalizing === event ? 0.6 : 1,
                  }}
                >
                  {finalizing === event ? '锁定中...' : '锁定'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: '#8c8c8c', fontSize: '14px' }}>
            {lastFinished === 0 ? '赛季尚未开始' : '所有已完成的轮次都已锁定 ✅'}
          </div>
        )}

        {/* Already finalized */}
        {finalizedEvents.length > 0 && (
          <div>
            <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#52c41a' }}>
              已锁定 ({finalizedEvents.length} 轮)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {finalizedEvents.sort((a, b) => a - b).map((event) => (
                <span key={event} style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  backgroundColor: '#f6ffed',
                  color: '#52c41a',
                  border: '1px solid #b7eb8f',
                }}>
                  GW{event} ✓
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
