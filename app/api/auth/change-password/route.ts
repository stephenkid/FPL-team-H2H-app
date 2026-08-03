import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import bcrypt from 'bcryptjs'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { oldPassword, newPassword } = await req.json()

  if (!oldPassword || !newPassword) {
    return NextResponse.json({ error: '请填写旧密码和新密码' }, { status: 400 })
  }

  if (newPassword.length < 6) {
    return NextResponse.json({ error: '新密码长度至少 6 位' }, { status: 400 })
  }

  const userId = (session.user as any).id
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 })
  }

  const isValid = await bcrypt.compare(oldPassword, user.password)
  if (!isValid) {
    return NextResponse.json({ error: '旧密码错误' }, { status: 403 })
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10)
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  })

  return NextResponse.json({ success: true })
}
