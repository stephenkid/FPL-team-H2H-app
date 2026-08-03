'use client'

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'

export default function UserNav() {
  const { data: session, status } = useSession()

  if (status === 'loading') return null

  const role = (session?.user as any)?.role
  const isAdmin = role === 'admin'
  const isManager = role === 'manager'

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '13px',
      flexWrap: 'wrap',
    }}>
      {session ? (
        <>
          <span style={{ color: '#595959' }}>
            {session.user?.name}
            {isAdmin && (
              <span style={{
                marginLeft: '4px',
                padding: '1px 5px',
                borderRadius: '3px',
                fontSize: '11px',
                backgroundColor: '#fff7e6',
                color: '#fa8c16',
              }}>
                管理员
              </span>
            )}
            {isManager && (
              <span style={{
                marginLeft: '4px',
                padding: '1px 5px',
                borderRadius: '3px',
                fontSize: '11px',
                backgroundColor: '#e6f7ff',
                color: '#1890ff',
              }}>
                球队经理
              </span>
            )}
          </span>
          {isAdmin && (
            <Link href="/admin" style={{ color: '#1890ff', textDecoration: 'none' }}>
              管理
            </Link>
          )}
          {(isAdmin || isManager) && (
            <Link href="/my-team" style={{ color: '#1890ff', textDecoration: 'none' }}>
              我的球队
            </Link>
          )}
          {(isAdmin || isManager) && (
            <Link href="/my-team/gameweek" style={{ color: '#1890ff', textDecoration: 'none' }}>
              每轮设置
            </Link>
          )}
          <Link href="/change-password" style={{ color: '#8c8c8c', textDecoration: 'none' }}>
            修改密码
          </Link>
          <button
            onClick={() => signOut({ redirect: false }).then(() => { window.location.href = '/team_h2h' })}
            style={{
              padding: '2px 8px',
              fontSize: '12px',
              border: '1px solid #d9d9d9',
              borderRadius: '4px',
              backgroundColor: '#fff',
              cursor: 'pointer',
              color: '#595959',
            }}
          >
            退出
          </button>
        </>
      ) : (
        <>
          <Link href="/login" style={{ color: '#1890ff', textDecoration: 'none' }}>
            登录
          </Link>
          <Link href="/register" style={{ color: '#52c41a', textDecoration: 'none' }}>
            注册
          </Link>
        </>
      )}
    </div>
  )
}
