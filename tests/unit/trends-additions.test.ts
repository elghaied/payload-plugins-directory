import { describe, expect, it } from 'vitest'
import type { PluginSummary } from '@/lib/directory/types'
import type { TemplateSummary } from '@/lib/templates/types'
import { additionsByRange, additionsByYear, pluginCreatedOn } from '@/lib/trends/additions'

const plugin = (slug: string, o: Partial<PluginSummary> = {}): PluginSummary => ({
  slug, name: slug, description: '', owner: slug, ownerAvatar: '', url: '', repositoryUrl: '', stars: 0, forks: 0, openIssues: 0,
  lastUpdate: '', createdAt: '2021-01-01T00:00:00Z', topics: [], isOfficial: false, payloadMajors: ['3'], license: null, isArchived: false, ...o,
})
const template = (slug: string, createdAt: string) => ({ slug, name: slug, owner: 'o', ownerAvatar: '', createdAt, stars: 1 }) as unknown as TemplateSummary
const asOf = '2026-12-26'

describe('pluginCreatedOn', () => {
  it('prefers the first npm publish, then the repository date, then nothing', () => {
    expect(pluginCreatedOn({ firstPublish: '2025-07-25T20:00:57Z', createdAt: '2021-01-01T00:00:00Z' })).toBe('2025-07-25')
    expect(pluginCreatedOn({ createdAt: '2021-01-01T00:00:00Z' })).toBe('2021-01-01')
    expect(pluginCreatedOn({ createdAt: '' })).toBeNull()
  })
})

describe('additionsByRange', () => {
  const plugins = [
    plugin('edge-in', { firstPublish: '2025-12-27T00:00:00Z', weeklyDownloads: 5 }), // first day of the 1-year window
    plugin('edge-out', { firstPublish: '2025-12-26T23:59:59Z' }), // last day of the year before
    plugin('recent', { firstPublish: '2026-12-20T00:00:00Z', weeklyDownloads: 50, payloadMajors: ['3', '4'], lastUpdate: '2026-12-25T00:00:00Z' }),
    plugin('second-by-old-owner', { firstPublish: '2026-12-21T00:00:00Z', owner: 'edge-out' }),
    plugin('future', { firstPublish: '2026-12-27T00:00:00Z' }), // after the last snapshot day
    plugin('undated', { createdAt: '' }),
  ]
  const res = additionsByRange(plugins, [template('t1', '2026-11-01T00:00:00Z'), template('t2', '2023-01-01T00:00:00Z')], asOf)

  it('counts each range against the same number of days before it', () => {
    expect(res['1y'].plugins).toEqual({ count: 3, previous: 1 })
    expect(res['7d'].plugins).toEqual({ count: 2, previous: 0 })
    expect(res['1y'].templates).toEqual({ count: 1, previous: 0 })
    expect(res.max.plugins).toEqual({ count: 4, previous: null })
  })
  it('counts an author once, in the range of their first plugin', () => {
    expect(res['7d'].authors).toEqual({ count: 1, previous: 0 })
    expect(res['1y'].authors).toEqual({ count: 2, previous: 1 })
  })
  it('has bars that cover the whole range and add up to its total', () => {
    for (const r of Object.values(res)) {
      expect(r.buckets.reduce((s, b) => s + b.plugins, 0)).toBe(r.plugins.count)
      expect(r.buckets.reduce((s, b) => s + b.templates, 0)).toBe(r.templates.count)
    }
    expect(res['7d'].buckets).toHaveLength(7)
    expect(res['30d'].buckets).toHaveLength(30)
    expect(res['90d'].buckets.at(-1)?.label).toBe('Dec 26')
    expect(res['1y'].buckets).toHaveLength(13)
    expect(res['1y'].buckets[0].label).toBe('Dec 2025')
    expect(res.max.buckets.map((b) => b.label)).toEqual(['2023', '2024', '2025', '2026'])
  })
  it('ranks new plugins by downloads and counts every supported major', () => {
    expect(res['1y'].topNewPlugins.map((p) => p.item.slug)).toEqual(['recent', 'edge-in'])
    expect(res['7d'].majors.filter((m) => m.count)).toEqual([{ major: '4', count: 1 }, { major: '3', count: 2 }])
    expect(res['7d'].updatedPlugins).toBe(1)
  })
  it('handles an empty directory', () => {
    const empty = additionsByRange([], [], asOf)
    expect(empty.max.plugins).toEqual({ count: 0, previous: null })
    expect(empty.max.buckets).toEqual([{ label: '2026', plugins: 0, templates: 0 }])
    expect(additionsByYear([], [], asOf)).toEqual([{ year: '2026', plugins: 0, templates: 0, authors: 0 }])
  })
})

describe('additionsByYear', () => {
  it('lists every year, newest first, including empty ones', () => {
    expect(additionsByYear([plugin('a', { firstPublish: '2026-05-01T00:00:00Z' })], [template('t', '2024-01-01T00:00:00Z')], asOf)).toEqual([
      { year: '2026', plugins: 1, templates: 0, authors: 1 },
      { year: '2025', plugins: 0, templates: 0, authors: 0 },
      { year: '2024', plugins: 0, templates: 1, authors: 0 },
    ])
  })
})
