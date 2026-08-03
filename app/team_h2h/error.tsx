'use client'

export default function TeamH2HError({ reset }: { reset: () => void }) {
  return (
    <main style={{ padding: 24, textAlign: 'center' }}>
      <p>团队赛数据加载失败。</p>
      <button onClick={() => window.location.reload()}>重试</button>
    </main>
  )
}
