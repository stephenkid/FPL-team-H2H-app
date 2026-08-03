import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Get all teams with players and manager info
export async function GET() {
  const session = await getServerSession(authOptions)

  if (!session || !['admin', 'manager'].includes((session.user as any)?.role)) {
    return NextResponse.json({ error: '无权限' }, { status: 403 })
  }

  const teams = await prisma.team.findMany({
    include: {
      players: { orderBy: { id: 'asc' } },
      manager: { select: { id: true, username: true } },
    },
    orderBy: { id: 'asc' },
  })

  return NextResponse.json(teams)
}

// Assign manager to team (admin only)
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || (session.user as any)?.role !== 'admin') {
    return NextResponse.json({ error: '无权限' }, { status: 403 })
  }

  const { teamId, managerId } = await req.json()

  if (!teamId || !Number.isInteger(teamId)) {
    return NextResponse.json({ error: '参数错误' }, { status: 400 })
  }

  // If managerId is null, unassign manager
  if (managerId === null) {
    const team = await prisma.team.update({
      where: { id: teamId },
      data: { managerId: null },
      include: { manager: { select: { id: true, username: true } } },
    })
    return NextResponse.json(team)
  }

  // Verify user exists
  const user = await prisma.user.findUnique({ where: { id: managerId } })
  if (!user) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 })
  }

  // Check if this manager is already assigned to another team
  const existingTeam = await prisma.team.findUnique({ where: { managerId } })
  if (existingTeam && existingTeam.id !== teamId) {
    return NextResponse.json({ error: `该用户已是 ${existingTeam.name} 的经理` }, { status: 409 })
  }

  const team = await prisma.team.update({
    where: { id: teamId },
    data: { managerId },
    include: { manager: { select: { id: true, username: true } } },
  })

  // Auto-promote user to manager role if they are a regular user
  if (user.role === 'user') {
    await prisma.user.update({ where: { id: managerId }, data: { role: 'manager' } })
  }

  return NextResponse.json(team)
}
