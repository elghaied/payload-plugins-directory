import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { asc, eq } from '@payloadcms/db-postgres/drizzle'
import { pluginSnapshots } from '@/db/snapshots'
import { addDays } from '@/lib/trends/days'
import { backfillDownloads } from '@/sync/downloadsBackfill'
import { RateLimitError } from '@/sync/http'
import type { NpmClient } from '@/sync/npm'
import { createPlugin, createRepo } from './helpers/directory'
import { getTestPayload, resetDatabase } from './helpers/payload'

let payload: Payload
const NOW = new Date('2026-10-20T12:00:00Z')
const npmData = { weeklyDownloads: 70 }

/** 10 downloads every day from Oct 1, for any package npm knows; `missing` answers 404. */
function fakeNpm(opts: { missing?: string[]; rateLimitOnce?: string } = {}) {
  const calls: string[] = []
  let limited = false
  const client = {
    async getDailyDownloads(name: string, start: string, end: string) {
      calls.push(`${name} ${start}:${end}`)
      if (opts.missing?.includes(name)) return null
      if (name === opts.rateLimitOnce && !limited) {
        limited = true
        throw new RateLimitError('npm', NOW)
      }
      const out = []
      for (let day = start; day <= end; day = addDays(day, 1)) out.push({ day, downloads: day >= '2026-10-01' ? 10 : 0 })
      return out
    },
  }
  return { client: client as unknown as NpmClient, calls }
}

const rows = async (pluginId: number) =>
  payload.db.drizzle
    .select({ date: pluginSnapshots.date, value: pluginSnapshots.weeklyDownloads })
    .from(pluginSnapshots)
    .where(eq(pluginSnapshots.pluginId, pluginId))
    .orderBy(asc(pluginSnapshots.date))

beforeEach(async () => {
  payload = await getTestPayload()
  await resetDatabase(payload)
})
afterAll(async () => resetDatabase(payload))

describe('backfillDownloads', () => {
  it('writes npm history over past days, skips packages without npm data and today', async () => {
    const repo = await createRepo(payload, { fullName: 'acme/a' })
    const a = await createPlugin(payload, repo.id, { packageName: 'pkg-a', npm: npmData })
    const noNpm = await createPlugin(payload, repo.id, { packageName: 'pkg-b' })
    await payload.db.drizzle.insert(pluginSnapshots).values([
      { pluginId: a.id, date: '2026-10-15', weeklyDownloads: 999 }, // a stale stored value: npm's history wins
      { pluginId: a.id, date: '2026-10-16', weeklyDownloads: null }, // npm data was missing that day: filled
      { pluginId: a.id, date: '2026-10-20', weeklyDownloads: 555 }, // today: the snapshot job's row, untouched
    ])
    const npm = fakeNpm()

    const r = await backfillDownloads(payload, npm.client, { days: 10, now: NOW })

    expect(r).toMatchObject({ from: '2026-10-10', to: '2026-10-19', packages: 1, failed: [] })
    expect(npm.calls).toEqual(['pkg-a 2026-10-01:2026-10-16'])
    // Day D = the 7 days ending D-3; the first full week of downloads (Oct 1..7) lands on Oct 10.
    expect(await rows(a.id)).toEqual(
      [...Array.from({ length: 10 }, (_, i) => ({ date: addDays('2026-10-10', i), value: 70 })), { date: '2026-10-20', value: 555 }],
    )
    expect(await rows(noNpm.id)).toEqual([])

    // Re-running changes nothing.
    await backfillDownloads(payload, npm.client, { days: 10, now: NOW })
    expect((await rows(a.id)).length).toBe(11)
  })

  it('skips packages npm does not know and waits out a rate limit', async () => {
    const repo = await createRepo(payload, { fullName: 'acme/a' })
    await createPlugin(payload, repo.id, { packageName: 'gone', npm: npmData })
    const ok = await createPlugin(payload, repo.id, { packageName: 'slow', npm: npmData })
    const npm = fakeNpm({ missing: ['gone'], rateLimitOnce: 'slow' })
    const waits: number[] = []

    const r = await backfillDownloads(payload, npm.client, { days: 3, now: NOW, wait: async (ms) => void waits.push(ms) })

    expect(r.failed).toEqual([])
    expect(waits).toEqual([5_000]) // npm said "retry now"; the first back-off is still 5 s
    expect((await rows(ok.id)).map((x) => x.value)).toEqual([70, 70, 70])
  })
})
