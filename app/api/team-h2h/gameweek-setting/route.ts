import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { fetchBootstrap } from '@/lib/fpl-client'

// Get my team's gameweek setting for a specific event
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const userId = (session.user as any).id
  const team = await prisma.team.findUnique({
    where: { managerId: userId },
    include: { players: true },
  })

  if (!team) {
    return NextResponse.json({ error: '你不是任何球队的经理' }, { status: 404 })
  }

  const event = parseInt(req.nextUrl.searchParams.get('event') || '0', 10)
  if (!event || event < 1 || event > 38) {
    return NextResponse.json({ error: '无效的 gameweek' }, { status: 400 })
  }

  // Check if setting exists for this event
  let setting = await prisma.gameweekSetting.findUnique({
    where: { teamId_event: { teamId: team.id, event } },
  })

  // If no setting, try to get previous event's setting
  if (!setting && event > 1) {
    setting = await prisma.gameweekSetting.findFirst({
      where: { teamId: team.id, event: { lt: event } },
      orderBy: { event: 'desc' },
    })
    if (setting) {
      // Return it but mark as inherited
      return NextResponse.json({
        teamId: team.id,
        event,
        benchIds: setting.benchIds,
        captainId: setting.captainId,
        inherited: true,
        inheritedFrom: setting.event,
      })
    }
  }

  if (!setting) {
    return NextResponse.json({
      teamId: team.id,
      event,
      benchIds: [],
      captainId: null,
      inherited: false,
    })
  }

  return NextResponse.json({
    ...setting,
    inherited: false,
  })
}

// Save gameweek setting (bench + captain)
export async function POST(req: NextRequest) {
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
    include: { players: true },
  })

  if (!team) {
    return NextResponse.json({ error: '你不是任何球队的经理' }, { status: 404 })
  }

  const { event, benchIds, captainId } = await req.json()

  // Validate event
  if (!event || !Number.isInteger(event) || event < 1 || event > 38) {
    return NextResponse.json({ error: '无效的 gameweek' }, { status: 400 })
  }

  // Check DDL
  const bootstrap = await fetchBootstrap()
  const eventData = bootstrap.events.find((e: any) => e.id === event)
  if (!eventData) {
    return NextResponse.json({ error: '找不到该 gameweek 信息' }, { status: 400 })
  }

  const deadline = new Date(eventData.deadline_time).getTime()
  if (Date.now() >= deadline) {
    return NextResponse.json({ error: '已超过本轮截止时间，无法修改' }, { status: 403 })
  }

  // Validate benchIds
  if (!Array.isArray(benchIds) || benchIds.length !== 3) {
    return NextResponse.json({ error: '必须选择 3 名替补' }, { status: 400 })
  }

  const teamEntryIds = team.players.map((p) => p.entryId)

  if (!benchIds.every((id: number) => teamEntryIds.includes(id))) {
    return NextResponse.json({ error: '替补球员必须属于你的球队' }, { status: 400 })
  }

  // Validate captainId
  if (!captainId || !teamEntryIds.includes(captainId)) {
    return NextResponse.json({ error: '队长必须属于你的球队' }, { status: 400 })
  }

  if (benchIds.includes(captainId)) {
    return NextResponse.json({ error: '队长不能是替补' }, { status: 400 })
  }

  // Check for duplicates in benchIds
  if (new Set(benchIds).size !== benchIds.length) {
    return NextResponse.json({ error: '替补不能重复' }, { status: 400 })
  }

  // Upsert setting
  const setting = await prisma.gameweekSetting.upsert({
    where: { teamId_event: { teamId: team.id, event } },
    update: { benchIds, captainId },
    create: { teamId: team.id, event, benchIds, captainId },
  })

  return NextResponse.json(setting)
}
