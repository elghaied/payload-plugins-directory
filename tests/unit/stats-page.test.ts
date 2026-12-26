import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ growth: null as unknown, plugins: [] as unknown[], fail: false }))
vi.mock('@/lib/directory/queries', () => ({
  getPluginSummaries: async () => state.plugins,
  getDirectoryMeta: async () => ({ lastUpdated: '2026-10-19T00:00:00.000Z' }),
}))
vi.mock('@/lib/templates/queries', () => ({ getTemplateSummaries: async () => [] }))
vi.mock('@/lib/trends/queries', () => ({
  getEcosystemGrowth: async () => {
    if (state.fail) throw new Error('db down')
    return state.growth
  },
}))
vi.mock('@/lib/trends/days', async (orig) => ({ ...(await orig<typeof import('@/lib/trends/days')>()), utcToday: () => '2026-10-19' }))

import { perRange } from '@/lib/trends/ranges'
import StatsPage, * as stats from '@/app/(site)/stats/page'

const movers = perRange(() => ({ stars: [], downloads: [] }))
const render = async () => renderToStaticMarkup((await StatsPage()) as never)
beforeEach(() => {
  state.growth = { movers, stars: [], downloads: [], lastSnapshotDay: null }
  state.fail = false
  state.plugins = []
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => vi.restoreAllMocks())

describe('stats page', () => {
  it('renders per request with its own canonical and og:url', () => {
    expect(stats.dynamic).toBe('force-dynamic')
    expect(stats.metadata.alternates?.canonical).toBe('/stats')
    expect(stats.metadata.openGraph?.url).toBe('/stats')
  })
  it('shows the not-collected-yet state when there are no snapshots', async () => {
    const html = await render()
    expect(html).toContain('Daily snapshots have not started yet.')
    expect(html).not.toContain('Data as of')
  })
  it('shows "Data as of" only when the last snapshot is more than 2 days old', async () => {
    state.growth = { movers, stars: [], downloads: [], lastSnapshotDay: '2026-10-15' }
    expect(await render()).toContain('Data as of Oct 15, 2026')
    state.growth = { movers, stars: [], downloads: [], lastSnapshotDay: '2026-10-17' }
    expect(await render()).not.toContain('Data as of')
  })
  it('keeps the page up on a query failure without claiming snapshots have not started', async () => {
    state.fail = true
    const html = await render()
    expect(html).toContain('Growth data is unavailable right now.')
    expect(html).not.toContain('Daily snapshots have not started yet.')
    expect(html).toContain('Payload Version Adoption')
    expect(html).toContain('<meta name="robots" content="noindex"/>')
  })
  it('counts new plugins by first npm publish for the selected range, even without snapshots', async () => {
    const plugin = (slug: string, firstPublish: string) => ({
      slug, name: slug, description: '', owner: slug, ownerAvatar: '', url: '', repositoryUrl: '', stars: 0, forks: 0, openIssues: 0,
      lastUpdate: '', createdAt: '2021-01-01T00:00:00Z', firstPublish, topics: [], isOfficial: false, payloadMajors: ['4'], license: null,
      isArchived: false, weeklyDownloads: 1200,
    })
    state.plugins = [plugin('fresh', '2026-10-01T00:00:00Z'), plugin('older', '2025-02-01T00:00:00Z')]
    state.fail = true
    const html = await render()
    expect(html).toMatch(/New plugins<\/dt><dd[^>]*>1<\/dd><dd[^>]*>0 in the period before/)
    expect(html).toContain('href="/plugins/fresh"')
    expect(html).not.toContain('href="/plugins/older"')
    expect(html).toContain('Year by Year')
  })
  it('stays indexable when growth loads', async () => {
    expect(await render()).not.toContain('noindex')
  })
  it('says the data is out of date per series for a stall longer than the window', async () => {
    state.growth = { movers, stars: [], downloads: [], lastSnapshotDay: null, outdated: { stars: true, downloads: false } }
    const html = await render()
    expect(html).toContain('out of date')
    expect(html).toContain('Daily snapshots have not started yet.')
  })
})
