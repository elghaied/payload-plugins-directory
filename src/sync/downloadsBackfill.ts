import type { Payload } from 'payload'
import { sql } from '@payloadcms/db-postgres/drizzle'
import { pluginSnapshots } from '@/db/snapshots'
import { addDays, utcToday, type Day } from '@/lib/trends/days'
import type { Point } from '@/lib/trends/growth'
import { RateLimitError } from './http'
import type { DailyDownloads, NpmClient } from './npm'
import { isValidPackageName } from './packages'

/**
 * The snapshot of day D stores npm's `last-week` count as the npm-stats job last saw it: npm publishes a day's counts
 * late, so in production that is the 7 days ending D-3 (33 of 36 days matched exactly on 2026-12-05).
 */
export const SNAPSHOT_LAG_DAYS = 3
const WEEK = 7
/** npm's range API serves at most 18 months per request. */
export const MAX_BACKFILL_DAYS = 540
const MAX_RATE_LIMIT_WAITS = 3

/**
 * Snapshot-equivalent weekly values for each day in [from, to]. Days before the package's first download are left out
 * (it did not exist yet), as is any day whose 7-day window is not fully covered by `daily`.
 */
export function weeklyFromDaily(daily: DailyDownloads[], from: Day, to: Day): Point[] {
  const byDay = new Map(daily.map((d) => [d.day, d.downloads]))
  const firstUsed = daily.filter((d) => d.downloads > 0).map((d) => d.day).sort()[0]
  if (!firstUsed) return []
  const out: Point[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const end = addDays(day, -SNAPSHOT_LAG_DAYS)
    if (end < firstUsed) continue
    let value = 0
    let complete = true
    for (let i = 0; i < WEEK && complete; i++) {
      const n = byDay.get(addDays(end, -i))
      if (n === undefined) complete = false
      else value += n
    }
    if (complete) out.push({ date: day, value })
  }
  return out
}

/** `rows`: rows offered to the table (a row that already had a value keeps it). `failed`: package names npm did not answer for. */
export type BackfillResult = { from: Day; to: Day; packages: number; rows: number; failed: string[] }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Fills `plugin_snapshots.weekly_downloads` for the last `days` days from npm's daily history, for every plugin whose
 * package the directory currently trusts (npm data stored). Never overwrites a stored value; today is left to the
 * snapshot job. Safe to re-run.
 */
export async function backfillDownloads(
  payload: Payload,
  npm: NpmClient,
  opts: { days: number; now?: Date; wait?: (ms: number) => Promise<void> },
): Promise<BackfillResult> {
  const days = Math.min(Math.max(1, Math.floor(opts.days)), MAX_BACKFILL_DAYS)
  const now = opts.now ?? new Date()
  const wait = opts.wait ?? sleep
  const today = utcToday(now)
  const from = addDays(today, -days)
  const to = addDays(today, -1)

  const plugins = (
    await payload.find({ collection: 'plugins', overrideAccess: true, depth: 0, limit: 0, pagination: false, select: { packageName: true, npm: true } })
  ).docs
  const byPackage = new Map<string, number[]>()
  for (const p of plugins) {
    // No stored npm data = no package, an invalid one, or one npm-stats cleared as belonging to another repository.
    if (p.npm?.weeklyDownloads == null || !isValidPackageName(p.packageName)) continue
    const name = p.packageName.toLowerCase()
    byPackage.set(name, [...(byPackage.get(name) ?? []), p.id])
  }

  const result: BackfillResult = { from, to, packages: byPackage.size, rows: 0, failed: [] }
  const db = payload.db.drizzle
  for (const [name, pluginIds] of byPackage) {
    let daily: DailyDownloads[] | null = null
    for (let attempt = 0; ; attempt++) {
      try {
        daily = await npm.getDailyDownloads(name, addDays(from, -(SNAPSHOT_LAG_DAYS + WEEK - 1)), addDays(to, -SNAPSHOT_LAG_DAYS))
        break
      } catch (err) {
        if (err instanceof RateLimitError && attempt < MAX_RATE_LIMIT_WAITS) {
          const ms = Math.min(120_000, Math.max(1000, err.resetAt.getTime() - Date.now()))
          payload.logger.info({ package: name, seconds: Math.round(ms / 1000) }, 'Download backfill: npm rate limit, waiting')
          await wait(ms)
          continue
        }
        payload.logger.warn({ err, package: name }, 'Download backfill: npm lookup failed')
        result.failed.push(name)
        break
      }
    }
    const points = daily ? weeklyFromDaily(daily, from, to) : []
    const rows = pluginIds.flatMap((pluginId) => points.map((p) => ({ pluginId, date: p.date, weeklyDownloads: p.value })))
    if (rows.length === 0) continue
    await db.insert(pluginSnapshots).values(rows).onConflictDoUpdate({
      target: [pluginSnapshots.pluginId, pluginSnapshots.date],
      // A stored value (a real snapshot) always wins; only a missing or NULL one is filled.
      set: { weeklyDownloads: sql`coalesce(plugin_snapshots.weekly_downloads, excluded.weekly_downloads)` },
    })
    result.rows += rows.length
  }
  return result
}
