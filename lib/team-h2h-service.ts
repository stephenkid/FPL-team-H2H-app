import { TEAM_H2H_CONFIG } from './team-h2h-config'
import { prisma } from './prisma'
import { injectMockLeagueData } from './mock-data'
import {
  fetchBootstrap,
  fetchEntry,
  fetchEntryHistory,
  fetchEntryPicks,
  fetchFixtures,
  type Fixture,
} from './fpl-client'

async function getTeamInfosFromDB() {
  try {
    const teams = await prisma.team.findMany({
      include: { players: { orderBy: { id: 'asc' } } },
      orderBy: { id: 'asc' },
    })
    if (teams.length > 0) {
      return {
        team_infos: teams.map((t) => ({
          id: t.id,
          pl_team: t.plTeam,
          team: t.name,
          players: t.players.map((p) => ({ id: p.entryId })),
        })),
        fromDB: true,
      }
    }
  } catch {
    // DB not available, fall back to config
  }
  return { team_infos: TEAM_H2H_CONFIG.team_infos, fromDB: false }
}

function getConfiguredEntryIdsFromTeams(teamInfos: Array<{ players: Array<{ id: number }> }>) {
  return new Set<number>(teamInfos.flatMap((team) => team.players.map((player) => player.id)))
}

export async function getTeamH2HPageData() {
  // TEMPORARY: use mock data for UI testing when USE_MOCK=true
  if (process.env.USE_MOCK === 'true') {
    const { team_infos } = await getTeamInfosFromDB()
    const mock = injectMockLeagueData()
    return {
      team_infos: team_infos.length > 0 ? team_infos : TEAM_H2H_CONFIG.team_infos,
      fixtures: TEAM_H2H_CONFIG.fixtures,
      fixtures_real: TEAM_H2H_CONFIG.fixtures.map((f) => ({
        event: f.event,
        list: f.list.map((m) => ({ ...m, finished: f.event <= 5 })),
      })),
      select_round: mock.select_round,
      league_data: mock.data,
      challenge_team_data: mock.challenge_team_data,
      currentEvent: mock.currentEvent,
      nextEvent: 7,
      currentEventStatus: 'live',
      lastFinishedEvent: mock.lastFinishedEvent,
      bootstrap: null,
      unavailableEntryIds: [],
    }
  }

  const { team_infos } = await getTeamInfosFromDB()

  const [bootstrap, officialFixtures, leagueResult] = await Promise.all([
    fetchBootstrap(),
    fetchFixtures(),
    getLeagueData(team_infos),
  ])
  const fixturesReal = groupFixtures(officialFixtures)
  const currentRound = deriveCurrentRound(bootstrap.events, fixturesReal)

  return {
    team_infos,
    fixtures: TEAM_H2H_CONFIG.fixtures,
    fixtures_real: fixturesReal,
    select_round: currentRound.currentEvent > 0
      ? currentRound.currentEvent
      : currentRound.nextEvent ?? currentRound.currentEvent,
    league_data: leagueResult.data,
    challenge_team_data: leagueResult.challenge_team_data,
    currentEvent: currentRound.currentEvent,
    nextEvent: currentRound.nextEvent,
    currentEventStatus: currentRound.currentEventStatus,
    lastFinishedEvent: currentRound.currentEvent <= 0
      ? 0
      : currentRound.currentEventStatus === 'finished'
        ? currentRound.currentEvent
        : currentRound.currentEvent - 1,
    bootstrap: null,
    unavailableEntryIds: leagueResult.unavailableEntryIds,
  }
}

export async function getBootstrapLite() {
  const bootstrap = await fetchBootstrap()
  return {
    elements: bootstrap.elements.map((element) => ({
      id: element.id,
      web_name: element.web_name,
      team: element.team,
      event_points: element.event_points,
    })),
    teams: bootstrap.teams.map((team) => ({
      id: team.id,
      short_name: team.short_name,
    })),
  }
}

export async function getConfiguredEntryInfo(entryId: number) {
  const { team_infos } = await getTeamInfosFromDB()
  const allEntryIds = getConfiguredEntryIdsFromTeams([
    ...team_infos,
    ...TEAM_H2H_CONFIG.challenge_team_infos,
  ])
  if (!Number.isInteger(entryId) || !allEntryIds.has(entryId)) {
    throw new ClientInputError('entryId is not part of the configured team_h2h league')
  }
  const entry = await fetchEntry(entryId)
  return {
    id: entry.id,
    name: entry.name,
    player_first_name: entry.player_first_name,
    player_last_name: entry.player_last_name,
  }
}

export async function getConfiguredEntriesPicks(entryIds: number[]) {
  if (!Array.isArray(entryIds) || entryIds.length === 0 || entryIds.length > 16) {
    throw new ClientInputError('entryIds must contain between 1 and 16 IDs')
  }

  const { team_infos } = await getTeamInfosFromDB()
  const allEntryIds = getConfiguredEntryIdsFromTeams([
    ...team_infos,
    ...TEAM_H2H_CONFIG.challenge_team_infos,
  ])
  entryIds.forEach((id) => {
    if (!Number.isInteger(id) || !allEntryIds.has(id)) {
      throw new ClientInputError('entryId is not part of the configured team_h2h league')
    }
  })

  const bootstrap = await fetchBootstrap()
  const currentEvent = deriveDeadlineEvent(bootstrap.events)
  if (currentEvent <= 0) {
    return entryIds.map((entryId) => ({ entryId, picks: [] }))
  }

  return Promise.all(entryIds.map(async (entryId) => {
    try {
      const data = await fetchEntryPicks(entryId, currentEvent)
      return { entryId, picks: data.picks }
    } catch (error) {
      console.warn(`[team-h2h] picks unavailable for entry ${entryId}`, error)
      return { entryId, picks: [] }
    }
  }))
}

async function getLeagueData(teamInfos: typeof TEAM_H2H_CONFIG.team_infos) {
  const unavailableEntryIds: number[] = []

  const loadTeams = async (teams: typeof TEAM_H2H_CONFIG.team_infos | typeof TEAM_H2H_CONFIG.challenge_team_infos) => {
    return Promise.all(teams.map(async (team) => ({
      ...team,
      players: await Promise.all(team.players.map(async (player) => {
        try {
          const history = await fetchEntryHistory(player.id)
          if (history.unavailable) {
            unavailableEntryIds.push(player.id)
          }
          return {
            id: player.id,
            current: history.current.map(({ event, event_transfers_cost, points }) => ({
              event,
              event_transfers_cost,
              points,
            })),
          }
        } catch (error) {
          unavailableEntryIds.push(player.id)
          console.warn(`[team-h2h] history unavailable for entry ${player.id}`, error)
          return { id: player.id, current: [] }
        }
      })),
    })))
  }

  const [data, challenge_team_data] = await Promise.all([
    loadTeams(teamInfos),
    loadTeams(TEAM_H2H_CONFIG.challenge_team_infos),
  ])

  return { data, challenge_team_data, unavailableEntryIds }
}

function deriveCurrentRound(events: Array<{ id: number; deadline_time: string }>, fixtures: ReturnType<typeof groupFixtures>) {
  const currentEvent = deriveDeadlineEvent(events)
  const nextEvent = currentEvent >= 38 ? null : currentEvent + 1
  const currentFixtures = fixtures.find((item) => item.event === currentEvent)?.list ?? []
  const currentEventStatus = currentEvent === 0 || (currentFixtures.length > 0 && currentFixtures.every((item) => item.finished))
    ? 'finished'
    : 'live'

  return { currentEvent, nextEvent, currentEventStatus }
}

function deriveDeadlineEvent(
  events: Array<{ id: number; deadline_time: string }>,
  now = Date.now(),
): number {
  const next = events.find((event) => now < new Date(event.deadline_time).getTime())
  return next ? next.id - 1 : 38
}

function groupFixtures(fixtures: Fixture[]) {
  const groups = new Map<number, Fixture[]>()
  fixtures.forEach((fixture) => {
    if (!Number.isInteger(fixture.event)) return
    const event = fixture.event as number
    const list = groups.get(event) ?? []
    list.push({
      event,
      finished: fixture.finished,
      kickoff_time: fixture.kickoff_time,
      team_a: fixture.team_a,
      team_a_score: fixture.team_a_score,
      team_a_difficulty: fixture.team_a_difficulty,
      team_h: fixture.team_h,
      team_h_score: fixture.team_h_score,
      team_h_difficulty: fixture.team_h_difficulty,
    })
    groups.set(event, list)
  })

  return Array.from(groups.entries())
    .sort(([eventA], [eventB]) => eventA - eventB)
    .map(([event, list]) => ({ event, list }))
}

export class ClientInputError extends Error {}
