'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface UserInfo {
  id: string
  username: string
  role: 'admin' | 'manager' | 'user'
  createdAt: string
}

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [users, setUsers] = useState<UserInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const isAdmin = (session?.user as any)?.role === 'admin'

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && !isAdmin) {
      router.push('/team_h2h')
    } else if (status === 'authenticated' && isAdmin) {
      fetchUsers()
    }
  }, [status, isAdmin])

  const fetchUsers = async () => {
    setLoading(true)
    const res = await fetch('/api/admin/users')
    if (res.ok) {
      const data = await res.json()
      setUsers(data)
    }
    setLoading(false)
  }

  const toggleRole = async (userId: string, currentRole: string) => {
    setActionLoading(userId)
    const newRole = currentRole === 'admin' ? 'user' : currentRole === 'captain' ? 'user' : 'captain'
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role: newRole }),
    })
    if (res.ok) {
      await fetchUsers()
    } else {
      const data = await res.json()
      alert(data.error || '操作失败')
    }
    setActionLoading(null)
  }

  const setRole = async (userId: string, role: string) => {
    setActionLoading(userId)
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    })
    if (res.ok) {
      await fetchUsers()
    } else {
      const data = await res.json()
      alert(data.error || '操作失败')
    }
    setActionLoading(null)
  }

  const deleteUser = async (userId: string, username: string) => {
    if (!confirm(`确定删除用户 "${username}" 吗？此操作不可撤销。`)) return

    setActionLoading(userId)
    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
    if (res.ok) {
      await fetchUsers()
    } else {
      const data = await res.json()
      alert(data.error || '操作失败')
    }
    setActionLoading(null)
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
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#fafafa',
      padding: '16px',
    }}>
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
            用户管理
          </h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link href="/admin/teams" style={{ color: '#1890ff', textDecoration: 'none', fontSize: '14px' }}>
              球队管理
            </Link>
            <Link href="/team_h2h" style={{ color: '#8c8c8c', textDecoration: 'none', fontSize: '14px' }}>
              ← 返回面板
            </Link>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
              <th style={{ textAlign: 'left', padding: '10px 8px', color: '#8c8c8c' }}>用户名</th>
              <th style={{ textAlign: 'left', padding: '10px 8px', color: '#8c8c8c' }}>角色</th>
              <th style={{ textAlign: 'left', padding: '10px 8px', color: '#8c8c8c' }}>注册时间</th>
              <th style={{ textAlign: 'right', padding: '10px 8px', color: '#8c8c8c' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px 8px', fontWeight: '500' }}>{user.username}</td>
                <td style={{ padding: '10px 8px' }}>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    backgroundColor: user.role === 'admin' ? '#fff7e6' : user.role === 'manager' ? '#e6f7ff' : '#f6ffed',
                    color: user.role === 'admin' ? '#fa8c16' : user.role === 'manager' ? '#1890ff' : '#52c41a',
                    fontWeight: '500',
                  }}>
                    {user.role === 'admin' ? '管理员' : user.role === 'manager' ? '球队经理' : '普通用户'}
                  </span>
                </td>
                <td style={{ padding: '10px 8px', color: '#8c8c8c' }}>
                  {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                  {user.id !== (session?.user as any)?.id && (
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => setRole(user.id, 'admin')}
                          disabled={actionLoading === user.id}
                          style={{
                            padding: '4px 8px',
                            fontSize: '12px',
                            border: '1px solid #fa8c16',
                            borderRadius: '4px',
                            backgroundColor: '#fff',
                            color: '#fa8c16',
                            cursor: 'pointer',
                          }}
                        >
                          设为管理员
                        </button>
                      )}
                      {user.role !== 'manager' && (
                        <button
                          onClick={() => setRole(user.id, 'manager')}
                          disabled={actionLoading === user.id}
                          style={{
                            padding: '4px 8px',
                            fontSize: '12px',
                            border: '1px solid #1890ff',
                            borderRadius: '4px',
                            backgroundColor: '#fff',
                            color: '#1890ff',
                            cursor: 'pointer',
                          }}
                        >
                          设为球队经理
                        </button>
                      )}
                      {user.role !== 'user' && (
                        <button
                          onClick={() => setRole(user.id, 'user')}
                          disabled={actionLoading === user.id}
                          style={{
                            padding: '4px 8px',
                            fontSize: '12px',
                            border: '1px solid #d9d9d9',
                            borderRadius: '4px',
                            backgroundColor: '#fff',
                            color: '#595959',
                            cursor: 'pointer',
                          }}
                        >
                          设为普通用户
                        </button>
                      )}
                      <button
                        onClick={() => deleteUser(user.id, user.username)}
                        disabled={actionLoading === user.id}
                        style={{
                          padding: '4px 8px',
                          fontSize: '12px',
                          border: '1px solid #ff4d4f',
                          borderRadius: '4px',
                          backgroundColor: '#fff',
                          color: '#ff4d4f',
                          cursor: 'pointer',
                        }}
                      >
                        删除
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#8c8c8c' }}>
            暂无用户
          </div>
        )}
      </div>
    </div>
  )
}
