import type { PluginSummary } from '@/lib/directory/types'
import type { TemplateSummary } from '@/lib/templates/types'
import type { PayloadMajor } from '@/lib/versions'
import { addDays, daysBetween, formatDay, utcDay, type Day } from './days'
import { perRange, type TrendRangeKey } from './ranges'

type Dated<T> = { day: Day; item: T }
/** `previous`: the same number of days just before the range; null for all history. */
export type Added = { count: number; previous: number | null }
export type Bucket = { label: string; plugins: number; templates: number }
export type RangeAdditions = {
  plugins: Added
  templates: Added
  /** Owners whose first listed plugin appeared in the range. */
  authors: Added
  /** Listed plugins whose repository was pushed to in the range. */
  updatedPlugins: number
  bucketUnit: 'day' | 'week' | 'month' | 'year'
  buckets: Bucket[]
  topNewPlugins: Dated<PluginSummary>[]
  newTemplates: Dated<TemplateSummary>[]
  /** New plugins per supported Payload major; a plugin supporting several counts in each. */
  majors: { major: PayloadMajor; count: number }[]
}

const toDay = (instant: string | undefined): Day | null => (instant && !Number.isNaN(Date.parse(instant)) ? utcDay(instant) : null)

/** First npm publish; the repository's creation date when the plugin is not on npm (it misdates monorepo packages). */
export const pluginCreatedOn = (p: Pick<PluginSummary, 'firstPublish' | 'createdAt'>): Day | null => toDay(p.firstPublish) ?? toDay(p.createdAt)

/** Items with a known date up to `asOf`, newest first. */
const dated = <T>(items: T[], dayOf: (item: T) => Day | null, asOf: Day): Dated<T>[] =>
  items
    .flatMap((item) => {
      const day = dayOf(item)
      return day && day <= asOf ? [{ day, item }] : []
    })
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))

/** Each owner's first plugin (`plugins` is newest first, so the last one written wins). */
const firstPerOwner = (plugins: Dated<PluginSummary>[]) => [...new Map(plugins.map((p) => [p.item.owner, p])).values()]

function countAdded(items: Dated<unknown>[], asOf: Day, days: number | null): Added {
  if (days === null) return { count: items.length, previous: null }
  const since = addDays(asOf, -days)
  const before = addDays(since, -days)
  return {
    count: items.filter((i) => i.day > since).length,
    previous: items.filter((i) => i.day > before && i.day <= since).length,
  }
}

const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Bars covering (asOf - days, asOf], empty ones included; edge bars can be partial, so the bars add up to the range's total. */
function buckets(plugins: Dated<PluginSummary>[], templates: Dated<TemplateSummary>[], asOf: Day, days: number | null) {
  const unit: RangeAdditions['bucketUnit'] = days === null ? 'year' : days > 90 ? 'month' : days > 30 ? 'week' : 'day'
  const firstDay = [plugins.at(-1)?.day, templates.at(-1)?.day].filter((d) => d !== undefined).sort()[0] ?? asOf
  const start = days === null ? firstDay : addDays(asOf, 1 - days)
  const labelOf = (day: Day) =>
    unit === 'year' ? day.slice(0, 4)
      : unit === 'month' ? monthLabel(day.slice(0, 7))
        : formatDay(unit === 'day' ? day : addDays(asOf, -7 * Math.floor(daysBetween(day, asOf) / 7)))
  const out = new Map<string, Bucket>()
  for (let day = start; day <= asOf; day = addDays(day, 1)) {
    const label = labelOf(day)
    if (!out.has(label)) out.set(label, { label, plugins: 0, templates: 0 })
  }
  for (const p of plugins) if (p.day >= start) out.get(labelOf(p.day))!.plugins++
  for (const t of templates) if (t.day >= start) out.get(labelOf(t.day))!.templates++
  return { bucketUnit: unit, buckets: [...out.values()] }
}

const MAJORS: PayloadMajor[] = ['4', '3', '2', '1', 'unknown']
const LIST_LIMIT = 10

/** What joined the directory's listed set in each range, by creation date (not by the day it was listed). */
export function additionsByRange(plugins: PluginSummary[], templates: TemplateSummary[], asOf: Day): Record<TrendRangeKey, RangeAdditions> {
  const p = dated(plugins, pluginCreatedOn, asOf)
  const t = dated(templates, (x) => toDay(x.createdAt), asOf)
  const owners = firstPerOwner(p)
  const pushed = dated(plugins, (x) => toDay(x.lastUpdate), asOf)
  return perRange(({ days }) => {
    const since = days === null ? '' : addDays(asOf, -days)
    const newPlugins = p.filter((x) => x.day > since)
    return {
      plugins: countAdded(p, asOf, days),
      templates: countAdded(t, asOf, days),
      authors: countAdded(owners, asOf, days),
      updatedPlugins: pushed.filter((x) => x.day > since).length,
      ...buckets(p, t, asOf, days),
      topNewPlugins: newPlugins
        .filter((x) => x.item.weeklyDownloads)
        .sort((a, b) => (b.item.weeklyDownloads ?? 0) - (a.item.weeklyDownloads ?? 0))
        .slice(0, LIST_LIMIT),
      newTemplates: t
        .filter((x) => x.day > since)
        .sort((a, b) => (b.item.stars ?? 0) - (a.item.stars ?? 0))
        .slice(0, LIST_LIMIT),
      majors: MAJORS.map((major) => ({ major, count: newPlugins.filter((x) => x.item.payloadMajors.includes(major)).length })),
    }
  })
}

export type YearRow = { year: string; plugins: number; templates: number; authors: number }

/** Newest year first, years without additions included. */
export function additionsByYear(plugins: PluginSummary[], templates: TemplateSummary[], asOf: Day): YearRow[] {
  const p = dated(plugins, pluginCreatedOn, asOf)
  const t = dated(templates, (x) => toDay(x.createdAt), asOf)
  const owners = firstPerOwner(p)
  const inYear = (items: Dated<unknown>[], year: string) => items.filter((i) => i.day.startsWith(year)).length
  const first = Number([...p, ...t].map((i) => i.day).sort()[0]?.slice(0, 4) ?? asOf.slice(0, 4))
  return Array.from({ length: Number(asOf.slice(0, 4)) - first + 1 }, (_, i) => {
    const year = String(first + i)
    return { year, plugins: inYear(p, year), templates: inYear(t, year), authors: inYear(owners, year) }
  }).reverse()
}
