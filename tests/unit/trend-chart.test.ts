import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TrendChart } from '@/components/trends/TrendChart'
import { TrendRangeProvider } from '@/components/trends/TrendRange'
import { addDays } from '@/lib/trends/days'

const week = Array.from({ length: 8 }, (_, i) => ({ date: addDays('2026-10-12', i), value: 100 + i * 10 }))

describe('TrendChart', () => {
  it('renders the insufficient-data state with no plot and no fake zero', () => {
    const html = renderToStaticMarkup(createElement(TrendChart, { title: 'Stars', metric: 'Stars', tone: 'stars', series: [] }))
    expect(html).toContain('Trends appear after 7 days of data.')
    expect(html).not.toContain('<svg')
    expect(html).not.toContain('+0')
  })
  it('says the data is out of date for a long stall', () => {
    const html = renderToStaticMarkup(createElement(TrendChart, { title: 'Stars', metric: 'Stars', tone: 'stars', series: [], outdated: true }))
    expect(html).toContain('out of date')
    expect(html).not.toContain('have not started yet')
  })
  it('renders an accessible chart with a data table once a week of data exists', () => {
    const html = renderToStaticMarkup(
      createElement(TrendChart, { title: 'Weekly downloads', metric: 'Weekly downloads', tone: 'downloads', series: week }),
    )
    expect(html).toContain('<svg')
    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="Weekly downloads: 100 on Oct 12, 2026, 170 on Oct 19, 2026 (+70 over 7 days)."')
    expect(html).toContain('Show data')
    expect(html).toContain('<table')
    expect(html).toContain('text-violet-600')
  })

  it('shows the last 90 days by default under a range provider, anchored on its asOf day', () => {
    const year = Array.from({ length: 200 }, (_, i) => ({ date: addDays('2026-01-01', i), value: i }))
    const asOf = year.at(-1)!.date // 2026-07-19
    const html = renderToStaticMarkup(
      createElement(TrendRangeProvider, { asOf }, createElement(TrendChart, { title: 'Stars', metric: 'Stars', tone: 'stars', series: year })),
    )
    expect(html).toContain('aria-label="Stars: 109 on Apr 20, 2026, 199 on Jul 19, 2026 (+90 over 90 days)."')
  })
  it('says so when a range holds too few snapshots, instead of the collecting message', () => {
    // A ready history, then a long stall: the default 90-day window ending Nov 30 holds one point.
    const gappy = [...week.map((p, i) => ({ ...p, date: addDays('2026-01-01', i) })), { date: '2026-11-30', value: 500 }]
    const html = renderToStaticMarkup(
      createElement(TrendRangeProvider, { asOf: '2026-11-30' }, createElement(TrendChart, { title: 'Stars', metric: 'Stars', tone: 'stars', series: gappy })),
    )
    expect(html).toContain('Not enough snapshots in this range.')
    expect(html).not.toContain('Trends appear after')
  })
})
