import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const event = parseInt(req.nextUrl.searchParams.get('event') || '0', 10)
  const type = req.nextUrl.searchParams.get('type') || 'all'

  if (!event || event < 1 || event > 38) {
    return NextResponse.json({ error: '无效的 gameweek' }, { status: 400 })
  }

  const result: any = { event, finalized: false }

  if (type === 'all' || type === 'team') {
    const teamResults = await prisma.teamMatchResult.findMany({
      where: { event },
      orderBy: { id: 'asc' },
    })
    result.teamResults = teamResults.length > 0 ? teamResults : null
    if (teamResults.length > 0) result.finalized = true
  }

  if (type === 'all' || type === 'individual') {
    const individualResults = await prisma.individualMatchResult.findMany({
      where: { event },
      orderBy: { id: 'asc' },
    })
    result.individualResults = individualResults.length > 0 ? individualResults : null
    if (individualResults.length > 0) result.finalized = true
  }

  return NextResponse.json(result)
}
