import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

interface CacheRecord<T> {
  savedAt: number
  data: T
}

interface CachedFetchOptions<T> {
  key: string
  ttlMs: number
  fetcher: () => Promise<T>
  validate: (data: unknown) => data is T
}

const cacheDirectory = path.join(process.cwd(), '.data', 'cache')
const memoryCache = new Map<string, CacheRecord<unknown>>()
const pendingFetches = new Map<string, Promise<unknown>>()

export async function cachedFetch<T>({ key, ttlMs, fetcher, validate }: CachedFetchOptions<T>): Promise<T> {
  const cached = await readCache<T>(key, validate)
  if (cached && Date.now() - cached.savedAt < ttlMs) {
    return cached.data
  }

  const pending = pendingFetches.get(key)
  if (pending) {
    return pending as Promise<T>
  }

  const request = (async () => {
    try {
      const data = await fetcher()
      if (!validate(data)) {
        throw new Error(`FPL API returned invalid data for ${key}`)
      }
      await writeCache(key, data)
      return data
    } catch (error) {
      if (cached) {
        console.warn(`[cache] using stale last-known-good data for ${key}`)
        return cached.data
      }
      throw error
    }
  })()

  pendingFetches.set(key, request)
  try {
    return await request
  } finally {
    pendingFetches.delete(key)
  }
}

async function readCache<T>(key: string, validate: (data: unknown) => data is T): Promise<CacheRecord<T> | null> {
  const memoryRecord = memoryCache.get(key)
  if (memoryRecord && validate(memoryRecord.data)) {
    return memoryRecord as CacheRecord<T>
  }

  try {
    const raw = await readFile(cachePath(key), 'utf8')
    const record = JSON.parse(raw) as CacheRecord<unknown>
    if (Number.isFinite(record.savedAt) && validate(record.data)) {
      memoryCache.set(key, record)
      return record as CacheRecord<T>
    }
  } catch (error: any) {
    if (error?.code !== 'ENOENT') {
      console.warn(`[cache] failed to read ${key}`, error)
    }
  }

  return null
}

async function writeCache<T>(key: string, data: T): Promise<void> {
  const record: CacheRecord<T> = { savedAt: Date.now(), data }
  memoryCache.set(key, record)

  try {
    await mkdir(cacheDirectory, { recursive: true })
    const target = cachePath(key)
    const temporary = `${target}.${process.pid}.tmp`
    await writeFile(temporary, JSON.stringify(record), 'utf8')
    await rename(temporary, target)
  } catch (error) {
    console.warn(`[cache] failed to persist ${key}`, error)
  }
}

function cachePath(key: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '_')
  return path.join(cacheDirectory, `${safeKey}.json`)
}
