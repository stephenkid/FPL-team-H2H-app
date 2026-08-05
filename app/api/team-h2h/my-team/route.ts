import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Get my team (for manager)
export async function GET() {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const userId = (session.user as any).id
  const team = await prisma.team.findUnique({
    where: { managerId: userId },
    include: { players: { orderBy: { id: 'asc' } } },
  })

  if (!team) {
    return NextResponse.json({ error: '你不是任何球队的经理' }, { status: 404 })
  }

  return NextResponse.json(team)
}

// Update my team players (for manager)
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const userId = (session.user as any).id
  const role = (session.user as any).role

  if (!['admin', 'manager'].includes(role)) {
    return NextResponse.json({ error: '无权限' }, { status: 403 })
  }

  const team = await prisma.team.findUnique({
    where: { managerId: userId },
  })

  if (!team) {
    return NextResponse.json({ error: '你不是任何球队的经理' }, { status: 404 })
  }

  const { entryIds } = await req.json()

  if (!Array.isArray(entryIds) || entryIds.length === 0 || entryIds.length > 10) {
    return NextResponse.json({ error: '队员数量需在 1-10 之间' }, { status: 400 })
  }

  // Validate all are positive integers
  if (!entryIds.every((id: any) => Number.isInteger(id) && id > 0)) {
    return NextResponse.json({ error: 'Entry ID 必须为正整数' }, { status: 400 })
  }

  // Check for duplicates
  if (new Set(entryIds).size !== entryIds.length) {
    return NextResponse.json({ error: '不能有重复的 Entry ID' }, { status: 400 })
  }

  // Replace all players for this team
  await prisma.$transaction([
    prisma.player.deleteMany({ where: { teamId: team.id } }),
    prisma.player.createMany({
      data: entryIds.map((entryId: number) => ({
        entryId,
        teamId: team.id,
      })),
    }),
  ])

  const updatedTeam = await prisma.team.findUnique({
    where: { id: team.id },
    include: { players: { orderBy: { id: 'asc' } } },
  })

  return NextResponse.json(updatedTeam)
}
