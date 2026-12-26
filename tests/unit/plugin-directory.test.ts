import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PluginSummary } from '@/lib/directory/types'

const nav = vi.hoisted(() => ({ params: new URLSearchParams() }))
vi.mock('next/navigation', () => ({
  useSearchParams: () => nav.params,
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}))

import { PluginDirectory } from '@/components/PluginDirectory'
import { FilterPanel } from '@/components/PluginDirectory/FilterPanel'

const plugin = (i: number, over: Partial<PluginSummary> = {}): PluginSummary => ({
  slug: `p${i}`, name: `plugin ${i}`, description: 'x', owner: 'acme', ownerAvatar: '', url: '', repositoryUrl: `https://github.com/acme/p${i}`,
  stars: 0, forks: 0, openIssues: 0, lastUpdate: '2026-10-01T00:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z', topics: [],
  isOfficial: false, payloadMajors: ['3'], license: 'MIT', isArchived: false, ...over,
})
const categories = [
  { slug: 'storage', title: 'Storage', path: 'storage', depth: 0, count: 2 },
  { slug: 'cloud', title: 'Cloud', path: 'storage/cloud', depth: 1, count: 1 },
  { slug: 'empty', title: 'Empty one', path: 'empty', depth: 0, count: 0 },
]
const plugins = [...Array.from({ length: 29 }, (_, i) => plugin(i)), plugin(29, { payloadMajors: ['4'], isOfficial: true, categoryPath: 'storage/cloud' })]
const render = (query = '') => {
  nav.params = new URLSearchParams(query)
  return renderToStaticMarkup(
    createElement(PluginDirectory, { plugins, metadata: { lastUpdated: '2026-10-01T00:00:00.000Z', totalCount: plugins.length }, categories, tags: [{ slug: 's3', title: 'S3', count: 1 }] }),
  )
}
const rows = (html: string) => html.match(/<h3/g)?.length ?? 0

beforeEach(() => {
  nav.params = new URLSearchParams()
})

describe('PluginDirectory', () => {
  it('opens with 24 plugins and says how many are left', () => {
    const html = render()
    expect(rows(html)).toBe(24)
    expect(html).toContain('Show 6 more')
    expect(html).toContain('24 of 30 shown')
  })
  it('names what the page lists, and how many, in the main heading', () => {
    const html = renderToStaticMarkup(createElement(PluginDirectory, { plugins: [plugin(1)], metadata: { lastUpdated: '', totalCount: 550 }, categories: [], tags: [] }))
    expect(html).toMatch(/<h1[^>]*>550 Payload CMS plugins /)
  })
  it('reads the opened length from the URL and ignores nonsense', () => {
    expect(rows(render('show=48'))).toBe(30)
    expect(render('show=48')).not.toContain('more</button>')
    for (const bad of ['abc', '-5', '0', '1']) expect(rows(render(`show=${bad}`))).toBe(24)
  })
  it('filters from the URL and offers to remove each filter', () => {
    const html = render('version=4&category=storage')
    expect(rows(html)).toBe(1)
    expect(html).toContain('aria-label="Remove filter v4"')
    expect(html).toContain('aria-label="Remove filter Storage"')
  })
  it('falls back to the default order for an unknown sort value', () => {
    expect(render('sort=nope')).toContain('Recently updated')
  })
  it('ignores an unknown source value', () => {
    const html = render('source=foo')
    expect(rows(html)).toBe(24)
    expect(html).not.toContain('Remove filter')
  })
  it('dates a new plugin by its first npm publish, not by its older repository', () => {
    const list = [...Array.from({ length: 5 }, (_, i) => plugin(i, { createdAt: '2026-06-01T00:00:00.000Z' })), plugin(9, { createdAt: '2021-01-01T00:00:00.000Z', firstPublish: '2026-12-01' })]
    nav.params = new URLSearchParams('sort=created')
    const html = renderToStaticMarkup(createElement(PluginDirectory, { plugins: list, metadata: { lastUpdated: '', totalCount: 6 }, categories: [], tags: [] }))
    const [justAdded, results] = [html.slice(html.indexOf('Just added')), html.slice(html.indexOf('<h3'))]
    for (const part of [justAdded, results]) expect(part.match(/\/plugins\/(p\d+)/)?.[1]).toBe('p9')
  })
  it('offers the install command only for a package npm links to the repository', () => {
    const one = (over: Partial<PluginSummary>) => renderToStaticMarkup(createElement(PluginDirectory, { plugins: [plugin(1, over)], metadata: { lastUpdated: '', totalCount: 1 }, categories: [], tags: [] }))
    expect(one({ packageName: 'payload-s3', latestVersion: '1.0.0' })).not.toContain('npm i ')
    expect(one({ npmPackage: 'payload-s3' })).toContain('npm i payload-s3')
  })
  it('explains an empty result', () => {
    expect(render('q=zzzz')).toContain('No plugins found')
  })
})

describe('FilterPanel', () => {
  const panel = (variant: 'sidebar' | 'drawer', category: string) =>
    renderToStaticMarkup(
      createElement(FilterPanel, {
        variant, categories, tags: [{ slug: 's3', title: 'S3', count: 1 }], licenses: ['MIT'], versions: [], sources: [], uncategorizedCount: 0,
        values: { version: 'all', source: 'all', license: 'all', category, tag: 'all' }, onChange: () => {},
      }),
    )
  it('ties each label to its select trigger in the drawer', () => {
    const html = panel('drawer', 'all')
    for (const id of ['filter-drawer-category', 'filter-drawer-tag', 'filter-drawer-license']) {
      expect(html).toContain(`for="${id}"`)
      expect(html).toMatch(new RegExp(`<button[^>]*id="${id}"`))
    }
  })
  it('lists used categories, and subcategories only inside the open branch', () => {
    const closed = panel('sidebar', 'all')
    expect(closed).toContain('Storage')
    expect(closed).not.toContain('Cloud')
    expect(closed).not.toContain('Empty one')
    expect(panel('sidebar', 'storage')).toContain('Cloud')
    expect(panel('sidebar', 'cloud')).toMatch(/aria-pressed="true"[^>]*>Cloud/)
  })
})
