import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/trends/days'
import { createGitHubClient } from '@/sync/github'
import { starsFromHistory } from '@/sync/starsBackfill'
import { fakeFetch } from '../helpers/fakeFetch'

const API = 'https://api.github.com/repositories/7/stargazers'
const week = (day: string) => Date.parse(`${day}T00:00:00Z`) / 1000

describe('starsFromHistory', () => {
  it('counts the stars given before each day and stops where the history starts', () => {
    const added = [
      { day: '2026-10-20', stars: 2 },
      { day: '2026-10-19', stars: 0 },
      { day: '2026-10-18', stars: 3 },
      { day: '2026-10-17', stars: 5 },
    ]
    expect(starsFromHistory({ count: 10, added, reachedCreation: true }, '2026-10-15', '2026-10-19')).toEqual([
      { date: '2026-10-17', value: 0 },
      { date: '2026-10-18', value: 5 },
      { date: '2026-10-19', value: 8 },
    ])
    expect(starsFromHistory({ count: 3, added: [], reachedCreation: true }, '2026-10-15', '2026-10-19')).toEqual([])
  })
})

describe('GitHubClient.getStarHistory', () => {
  // 30 weeks (a full page) of 1 star a day, newest week starting Sunday 2026-10-18.
  const page1 = Array.from({ length: 30 }, (_, i) => ({ week: week(addDays('2026-10-18', -7 * i)), total: 7, days: [1, 1, 1, 1, 1, 1, 1] }))
  const routes = () => ({
    [`${API}/count`]: { json: { count: 300 } },
    [`${API}/history?per_page=30&page=1`]: { json: page1 },
    [`${API}/history?per_page=30&page=2`]: { json: [] },
  })

  it('stops paging once the history reaches `since`', async () => {
    const f = fakeFetch(routes())
    const h = await createGitHubClient({ fetch: f }).getStarHistory({ githubId: 7, fullName: 'a/b' }, '2026-09-01')
    expect(f.calls.map((c) => c.url)).toEqual([`${API}/count`, `${API}/history?per_page=30&page=1`])
    expect(h).toMatchObject({ count: 300, reachedCreation: false })
    expect(h?.added[0]).toEqual({ day: '2026-10-24', stars: 1 })
    expect(h?.added.at(-1)?.day).toBe(addDays('2026-10-18', -7 * 29))
  })

  it('reads on to the creation week when `since` is older, and returns null for a missing repository', async () => {
    const f = fakeFetch(routes())
    const h = await createGitHubClient({ fetch: f }).getStarHistory({ githubId: 7, fullName: 'a/b' }, '2020-01-01')
    expect(h).toMatchObject({ reachedCreation: true })
    expect(h?.added).toHaveLength(210)
    const missing = fakeFetch({}, { notFoundPrefixes: ['https://api.github.com/'] })
    expect(await createGitHubClient({ fetch: missing }).getStarHistory({ fullName: 'a/gone' }, '2026-01-01')).toBeNull()
  })
})
