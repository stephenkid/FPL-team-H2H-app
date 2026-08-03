import { cachedFetch } from './persistent-cache'

const FPL_API_ORIGIN = 'https://fantasy.premierleague.com'
const MAX_CONCURRENCY = 4
const RETRY_DELAYS_MS = [500, 1500]
const RETRYABLE_STATUS = new Set([429, 502, 503, 504])

class FplHttpError extends Error {
  constructor(public status: number, pathname: string) {
    super(`FPL API ${status}: ${pathname}`)
  }
}

const TTL = {
  bootstrap: 60_000,
  fixtures: 60 * 60_000,
  entryHistory: 30 * 60_000,
  entry: 60 * 60_000,
  picks: 30 * 60_000,
}

let activeRequests = 0
const waiters: Array<() => void> = []

export interface FplEvent {
  id: number
  deadline_time: string
}

export interface FplBootstrap {
  events: FplEvent[]
  elements: any[]
  teams: any[]
}

export interface Fixture {
  event: number | null
  finished: boolean
  kickoff_time: string | null
  team_a: number
  team_a_score: number | null
  team_a_difficulty: number
  team_h: number
  team_h_score: number | null
  team_h_difficulty: number
}

export interface EntryHistory {
  current: Array<{ event: number; event_transfers_cost: number; points: number }>
  unavailable?: boolean
  [key: string]: unknown
}

export interface EntryInfo {
  id: number
  name: string
  player_first_name: string
  player_last_name: string
  [key: string]: unknown
}

export interface EntryPicks {
  picks: any[]
  [key: string]: unknown
}

export function fetchBootstrap(): Promise<FplBootstrap> {
  return cachedFetch({
    key: 'bootstrap-static',
    ttlMs: TTL.bootstrap,
    fetcher: () => requestJson('/api/bootstrap-static/'),
    validate: isBootstrap,
  })
}

export function fetchFixtures(): Promise<Fixture[]> {
  return cachedFetch({
    key: 'fixtures',
    ttlMs: TTL.fixtures,
    fetcher: () => requestJson('/api/fixtures/'),
    validate: (data): data is Fixture[] => Array.isArray(data) && data.length > 0,
  })
}

export function fetchEntryHistory(entryId: number): Promise<EntryHistory> {
  return cachedFetch({
    key: `entry-history-${entryId}`,
    ttlMs: TTL.entryHistory,
    fetcher: async () => {
      try {
        return await requestJson<EntryHistory>(`/api/entry/${entryId}/history/`)
      } catch (error) {
        if (error instanceof FplHttpError && error.status === 404) {
          return { current: [], unavailable: true }
        }
        throw error
      }
    },
    validate: (data): data is EntryHistory => !!data && Array.isArray((data as EntryHistory).current),
  })
}

export function fetchEntry(entryId: number): Promise<EntryInfo> {
  return cachedFetch({
    key: `entry-${entryId}`,
    ttlMs: TTL.entry,
    fetcher: () => requestJson(`/api/entry/${entryId}/`),
    validate: (data): data is EntryInfo => !!data && typeof (data as EntryInfo).name === 'string',
  })
}

export function fetchEntryPicks(entryId: number, event: number): Promise<EntryPicks> {
  return cachedFetch({
    key: `entry-picks-${entryId}-${event}`,
    ttlMs: TTL.picks,
    fetcher: () => requestJson(`/api/entry/${entryId}/event/${event}/picks/`),
    validate: (data): data is EntryPicks => !!data && Array.isArray((data as EntryPicks).picks),
  })
}

async function requestJson<T>(pathname: string): Promise<T> {
  const url = new URL(pathname, FPL_API_ORIGIN)
  if (url.origin !== FPL_API_ORIGIN) {
    throw new Error('Only the official FPL API is allowed')
  }

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const release = await acquireRequestSlot()
    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      })
      if (response.ok) {
        return await response.json() as T
      }
      if (!RETRYABLE_STATUS.has(response.status) || attempt === RETRY_DELAYS_MS.length) {
        throw new FplHttpError(response.status, pathname)
      }
    } catch (error) {
      if (error instanceof FplHttpError || attempt === RETRY_DELAYS_MS.length) {
        throw error
      }
    } finally {
      release()
    }

    const delay = RETRY_DELAYS_MS[attempt] + Math.floor(Math.random() * 100)
    await new Promise((resolve) => setTimeout(resolve, delay))
  }

  throw new Error(`FPL API request failed: ${pathname}`)
}

async function acquireRequestSlot(): Promise<() => void> {
  if (activeRequests >= MAX_CONCURRENCY) {
    await new Promise<void>((resolve) => waiters.push(resolve))
  }
  activeRequests += 1

  return () => {
    activeRequests -= 1
    waiters.shift()?.()
  }
}

function isBootstrap(data: unknown): data is FplBootstrap {
  const bootstrap = data as FplBootstrap
  return !!bootstrap
    && Array.isArray(bootstrap.events)
    && bootstrap.events.length === 38
    && Array.isArray(bootstrap.elements)
    && Array.isArray(bootstrap.teams)
}
