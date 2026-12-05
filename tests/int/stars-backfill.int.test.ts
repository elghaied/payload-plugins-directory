import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { asc, eq } from '@payloadcms/db-postgres/drizzle'
import { repositorySnapshots } from '@/db/snapshots'
import { createGitHubClient } from '@/sync/github'
import { backfillStars } from '@/sync/starsBackfill'
import { fakeFetch } from '../helpers/fakeFetch'
import { createPlugin, createRepo } from './helpers/directory'
import { getTestPayload, resetDatabase } from './helpers/payload'

let payload: Payload
const NOW = new Date('2026-10-20T12:00:00Z')
const API = 'https://api.github.com'
const week = (day: string) => Date.parse(`${day}T00:00:00Z`) / 1000
// Created the week of Oct 11: one star a day that week, then 1 on Mon Oct 19 and 2 on Tue Oct 20 (10 in all).
const history = [
  { week: week('2026-10-18'), total: 3, days: [0, 1, 2, 0, 0, 0, 0] },
  { week: week('2026-10-11'), total: 7, days: [1, 1, 1, 1, 1, 1, 1] },
]

const rows = async (repositoryId: number) =>
  payload.db.drizzle
    .select({ date: repositorySnapshots.date, stars: repositorySnapshots.stars, forks: repositorySnapshots.forks })
    .from(repositorySnapshots)
    .where(eq(repositorySnapshots.repositoryId, repositoryId))
    .orderBy(asc(repositorySnapshots.date))

beforeEach(async () => {
  payload = await getTestPayload()
  await resetDatabase(payload)
})
afterAll(async () => resetDatabase(payload))

describe('backfillStars', () => {
  it('fills the days without a snapshot, keeps stored ones, and waits out a rate limit', async () => {
    const repo = await createRepo(payload, { fullName: 'acme/a', githubId: 42 })
    await createPlugin(payload, repo.id)
    const gone = await createRepo(payload, { fullName: 'acme/gone' })
    await createPlugin(payload, gone.id)
    await createRepo(payload, { fullName: 'acme/unused' }) // no plugin: never looked up (fakeFetch would reject it)
    await payload.db.drizzle.insert(repositorySnapshots).values({ repositoryId: repo.id, date: '2026-10-19', stars: 99, forks: 3, openIssues: 1 })
    let limited = false
    const f = fakeFetch(
      {
        [`${API}/repositories/42/stargazers/count`]: () => {
          if (limited) return { json: { count: 10 } }
          limited = true
          return { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(week('2026-10-20')) } }
        },
        [`${API}/repositories/42/stargazers/history?per_page=30&page=1`]: { json: history },
      },
      { notFoundPrefixes: [`${API}/repos/acme/gone/`] },
    )
    const waits: number[] = []

    const r = await backfillStars(payload, createGitHubClient({ fetch: f, now: () => NOW }), { days: 10, now: NOW, wait: async (ms) => void waits.push(ms) })

    expect(r).toMatchObject({ from: '2026-10-10', to: '2026-10-19', packages: 2, rows: 8, failed: [] })
    expect(waits).toEqual([5_000])
    // Day D = stars given before D; nothing before the creation week; Oct 19's stored row wins.
    expect(await rows(repo.id)).toEqual([
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((stars, i) => ({ date: `2026-10-1${i + 1}`, stars, forks: null })),
      { date: '2026-10-19', stars: 99, forks: 3 },
    ])
    expect(await rows(gone.id)).toEqual([])

    // Re-running writes nothing.
    expect((await backfillStars(payload, createGitHubClient({ fetch: f, now: () => NOW }), { days: 10, now: NOW })).rows).toBe(0)
  })
})
