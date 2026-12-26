import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ plugins: [] as unknown[], today: '2027-03-01' }))
vi.mock('@/lib/directory/queries', () => ({ getPluginSummaries: async () => state.plugins }))
vi.mock('@/lib/directory/taxonomy', () => ({
  getCategoryIndex: async () => [{ slug: 'media', title: 'Media & images', path: 'content/media', depth: 1, count: 2 }],
}))
vi.mock('@/lib/templates/queries', () => ({ getTemplateSummaries: async () => [] }))
vi.mock('@/lib/trends/days', async (orig) => ({ ...(await orig<typeof import('@/lib/trends/days')>()), utcToday: () => state.today }))

import Recap2026Page, * as recap from '@/app/(site)/articles/payload-in-2026/page'
import ArticlesPage from '@/app/(site)/articles/page'
import { ARTICLES } from '@/lib/articles'
import { PROJECT_GROUPS, WALL } from '@/lib/recap/projects2026'
import * as year from '@/lib/recap/year2026'

const plugin = (slug: string, firstPublish: string) => ({
  slug, name: `name-${slug}`, owner: slug, ownerAvatar: 'https://example.com/a.png', description: '', stars: 1, payloadMajors: ['3'], firstPublish,
})
const render = async () => renderToStaticMarkup((await Recap2026Page()) as never)
beforeEach(() => {
  state.plugins = []
})

describe('2026 recap page', () => {
  it('has its own canonical and og:url', () => {
    expect(recap.metadata.alternates?.canonical).toBe('/articles/payload-in-2026')
    expect(recap.metadata.openGraph?.url).toBe('/articles/payload-in-2026')
    expect(recap.metadata.openGraph?.images).toMatchObject([{ url: '/recap-2026/share.jpg' }])
  })
  it('stays on 2026 when opened in a later year', async () => {
    state.plugins = [plugin('a', '2025-05-01'), plugin('b', '2026-05-01'), plugin('c', '2026-06-01'), plugin('d', '2027-02-01')]
    const html = await render()
    expect(html).toContain('as of Dec 31, 2026')
    expect(html).toContain('2 new plugins in one year')
    expect(html).not.toContain('>2027<')
  })
  it('counts new plugins by month, category and Payload 4 support', async () => {
    state.plugins = [
      { ...plugin('a', '2025-05-01'), payloadMajors: ['3', '4'] },
      { ...plugin('b', '2026-05-01'), categoryPath: 'content/media' },
      plugin('c', '2026-10-09'),
    ]
    const text = (await render()).replace(/<[^>]+>/g, '')
    expect(text).toContain('1 new plugins inMay')
    expect(text).toContain('1 of the new plugins came out since the first Payload 4 beta')
    expect(text).toContain('Media &amp; images1 new plugins')
    expect(text).toContain('The other 1 new plugins')
    expect(text).toContain('1 of the 3 plugins listed here already support it')
  })
  it('shows a notable plugin only while it is listed', async () => {
    expect(await render()).not.toContain('Notable new plugins')
    state.plugins = [plugin(year.NOTABLE_PLUGINS[0], '2026-01-07')]
    expect(await render()).toContain(`href="/plugins/${year.NOTABLE_PLUGINS[0]}"`)
  })
  it('covers Figma Make and TanStack Start, and links every feature to its source', async () => {
    const html = await render()
    const links = [
      year.FIGMA.announcement, year.FIGMA.help, year.ADAPTERS.source,
      ...[...year.VERSION_4_FEATURES.flatMap((g) => g.features), ...year.VERSION_4_DATES, ...year.VERSION_3_FEATURES, ...year.TANSTACK_DATES, ...year.WORKS_WITH, ...year.ADAPTERS.layers, ...year.ADAPTERS.examples].map((f) => f.href),
    ]
    for (const href of links) expect(html).toContain(`href="${href}"`)
    expect(html).toContain('TanStack Start<span class="sr-only"> (new in 2026)</span>')
    expect(html).toContain('Figma Make<span class="sr-only"> (new in 2026)</span>')
  })
  it('links every project once, over https', async () => {
    const urls = PROJECT_GROUPS.flatMap((g) => g.projects.map((p) => p.url))
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls.every((u) => u.startsWith('https://'))).toBe(true)
    const html = await render()
    for (const url of urls) expect(html).toContain(`href="${url}"`)
  })
  it('is listed on the articles page, with pictures that exist', () => {
    const html = renderToStaticMarkup(ArticlesPage() as never)
    for (const a of ARTICLES) {
      expect(html).toContain(`href="${a.href}"`)
      expect(existsSync(`src/app/(site)${a.href}/page.tsx`)).toBe(true)
      expect(a.images.filter((i) => !existsSync(`public${i}`))).toEqual([])
    }
  })
  it('has both sizes of every picture', () => {
    const images = [...PROJECT_GROUPS.flatMap((g) => g.projects.map((p) => p.image)), ...WALL.flat()]
    const missing = images.flatMap((i) => [`${i}.webp`, `${i}-480.webp`]).filter((f) => !existsSync(`public/recap-2026/${f}`))
    expect(missing).toEqual([])
  })
  it('shows only pictures and logos that exist', async () => {
    const files = [...(await render()).matchAll(/src="(\/recap-2026\/[^"]+)"/g)].map((m) => m[1])
    expect(files).toContain('/recap-2026/logos/tanstack.svg')
    expect(files.filter((f) => !existsSync(`public${f}`))).toEqual([])
  })
})
