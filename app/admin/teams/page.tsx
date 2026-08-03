'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface TeamInfo {
  id: number
  plTeam: string
  name: string
  managerId: string | null
  manager: { id: string; username: string } | null
}

interface UserInfo {
  id: string
  username: string
  role: string
}

export default function AdminTeamsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [teams, setTeams] = useState<TeamInfo[]>([])
  const [users, setUsers] = useState<UserInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const isAdmin = (session?.user as any)?.role === 'admin'

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && !isAdmin) {
      router.push('/team_h2h')
    } else if (status === 'authenticated' && isAdmin) {
      fetchData()
    }
  }, [status, isAdmin])

  const fetchData = async () => {
    setLoading(true)
    const [teamsRes, usersRes] = await Promise.all([
      fetch('/api/admin/teams'),
      fetch('/api/admin/users'),
    ])
    if (teamsRes.ok) setTeams(await teamsRes.json())
    if (usersRes.ok) setUsers(await usersRes.json())
    setLoading(false)
  }

  const assignCaptain = async (teamId: number, managerId: string | null) => {
    setActionLoading(teamId)
    const res = await fetch('/api/admin/teams', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamId, managerId }),
    })
    if (res.ok) {
      await fetchData()
    } else {
      const data = await res.json()
      alert(data.error || '操作失败')
    }
    setActionLoading(null)
  }

  // Users that can be assigned as manager (not already manager of another team)
  const getAvailableUsers = (currentTeamId: number) => {
    const assignedManagerIds = teams
      .filter((t) => t.managerId && t.id !== currentTeamId)
      .map((t) => t.managerId)
    return users.filter((u) => !assignedManagerIds.includes(u.id))
  }

  if (status === 'loading' || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        加载中...
      </div>
    )
  }

  if (!isAdmin) return null

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fafafa', padding: '16px' }}>
      <div style={{
        maxWidth: '700px',
        margin: '0 auto',
        backgroundColor: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        padding: '24px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>
            球队管理 - 分配经理
          </h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link href="/admin" style={{ color: '#1890ff', textDecoration: 'none', fontSize: '14px' }}>
              用户管理
            </Link>
            <Link href="/team_h2h" style={{ color: '#8c8c8c', textDecoration: 'none', fontSize: '14px' }}>
              ← 返回主页
            </Link>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
              <th style={{ textAlign: 'left', padding: '10px 8px', color: '#8c8c8c' }}>球队</th>
              <th style={{ textAlign: 'left', padding: '10px 8px', color: '#8c8c8c' }}>当前经理</th>
              <th style={{ textAlign: 'right', padding: '10px 8px', color: '#8c8c8c' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px 8px' }}>
                  <div style={{ fontWeight: '500' }}>{team.name}</div>
                  <div style={{ fontSize: '12px', color: '#8c8c8c' }}>{team.plTeam}</div>
                </td>
                <td style={{ padding: '10px 8px' }}>
                  {team.manager ? (
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      backgroundColor: '#e6f7ff',
                      color: '#1890ff',
                    }}>
                      {team.manager.username}
                    </span>
                  ) : (
                    <span style={{ color: '#bfbfbf', fontSize: '13px' }}>未分配</span>
                  )}
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <select
                      value={team.managerId || ''}
                      onChange={(e) => {
                        const value = e.target.value || null
                        assignCaptain(team.id, value)
                      }}
                      disabled={actionLoading === team.id}
                      style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        border: '1px solid #d9d9d9',
                        borderRadius: '4px',
                        minWidth: '120px',
                      }}
                    >
                      <option value="">-- 未分配 --</option>
                      {getAvailableUsers(team.id).map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.username}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {teams.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#8c8c8c' }}>
            暂无球队数据
          </div>
        )}
      </div>
    </div>
  )
}
