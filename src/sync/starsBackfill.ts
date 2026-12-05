import type { Payload } from 'payload'
import { repositorySnapshots } from '@/db/snapshots'
import { addDays, utcToday, type Day } from '@/lib/trends/days'
import { CHART_HISTORY_DAYS, type Point } from '@/lib/trends/growth'
import { retryRateLimited, sleep, type BackfillResult } from './downloadsBackfill'
import type { GitHubClient, StarHistory } from './github'
import { relId } from './util'

export const MAX_STAR_BACKFILL_DAYS = CHART_HISTORY_DAYS

/**
 * Star count of each day in [from, to] as the snapshot job would have stored it: it runs at 00:30 UTC, so day D holds
 * the stars given before D. Days before the history starts (the repository did not exist yet) are left out.
 */
export function starsFromHistory(h: StarHistory, from: Day, to: Day): Point[] {
  const oldest = h.added.at(-1)?.day
  const out: Point[] = []
  let stars = h.count
  let i = 0
  // `added` is newest first: walking back from `to`, take off every day's stars on or after D.
  for (let day = to; day >= from && oldest && day >= oldest; day = addDays(day, -1)) {
    while (i < h.added.length && h.added[i].day >= day) stars -= h.added[i++].stars
    out.push({ date: day, value: Math.max(0, stars) })
  }
  return out.reverse()
}

/**
 * Writes `repository_snapshots.stars` for the last `days` days (up to yesterday) from GitHub's star history, for every
 * repository a plugin uses (the snapshot job's set). Only days without a row are written: stored rows are what the
 * snapshot job observed. Forks and open issues have no history and stay NULL. Safe to re-run.
 */
export async function backfillStars(
  payload: Payload,
  github: GitHubClient,
  opts: { days: number; now?: Date; wait?: (ms: number) => Promise<void> },
): Promise<BackfillResult> {
  const days = Math.min(Math.max(1, Math.floor(opts.days)), MAX_STAR_BACKFILL_DAYS)
  const today = utcToday(opts.now ?? new Date())
  const from = addDays(today, -days)
  const to = addDays(today, -1)

  const plugins = (await payload.find({ collection: 'plugins', overrideAccess: true, depth: 0, limit: 0, pagination: false, select: { repository: true } })).docs
  const repoIds = [...new Set(plugins.map((p) => relId(p.repository)).filter((id): id is number => id !== null))]
  const repos = repoIds.length
    ? (
        await payload.find({
          collection: 'repositories', overrideAccess: true, depth: 0, limit: 0, pagination: false,
          where: { id: { in: repoIds } }, select: { fullName: true, githubId: true },
        })
      ).docs
    : []

  const result: BackfillResult = { from, to, packages: repos.length, rows: 0, failed: [] }
  for (const repo of repos) {
    let history: StarHistory | null = null
    try {
      history = await retryRateLimited(() => github.getStarHistory(repo, from), {
        wait: opts.wait ?? sleep,
        // GitHub's limit resets hourly.
        maxWaitMs: 61 * 60_000,
        onWait: (ms) => payload.logger.info({ repository: repo.fullName, seconds: Math.round(ms / 1000) }, 'Star backfill: GitHub rate limit, waiting'),
      })
    } catch (err) {
      payload.logger.warn({ err, repository: repo.fullName }, 'Star backfill: GitHub lookup failed')
      result.failed.push(repo.fullName)
    }
    const rows = (history ? starsFromHistory(history, from, to) : []).map((p) => ({ repositoryId: repo.id, date: p.date, stars: p.value }))
    if (rows.length === 0) continue
    const written = await payload.db.drizzle.insert(repositorySnapshots).values(rows).onConflictDoNothing().returning({ date: repositorySnapshots.date })
    result.rows += written.length
  }
  return result
}
