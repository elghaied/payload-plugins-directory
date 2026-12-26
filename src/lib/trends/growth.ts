import { addDays, asDay, daysBetween, utcDay, type Day } from './days'

export type Point = { date: Day; value: number }
export type Growth = { from: Point; to: Point; delta: number; pct: number | null }
export type Coverage = { daysCollected: number; firstDay: Day | null; lastDay: Day | null; spanDays: number; ready: boolean; outdated?: boolean }

/** "This week" = the value on asOf compared with the value 7 UTC days earlier. */
export const TREND_WINDOW_DAYS = 7
/** If the baseline day is missing (a failed snapshot run), accept up to this many days earlier. */
export const BASELINE_TOLERANCE_DAYS = 2
/** A day is compared with the best `reporting` count of this many preceding days. */
const RECENT_PEAK_DAYS = 7
/** History the trending page looks at: older snapshots make its rankings "out of date". */
export const HISTORY_DAYS = 90
/** History loaded for charts (the range switch narrows it on the page); bounds every chart's snapshot read. */
export const CHART_HISTORY_DAYS = 3 * 365

const byDate = (a: { date: Day }, b: { date: Day }) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)

export function growthOverWindow(
  series: Point[],
  asOf: Day,
  windowDays = TREND_WINDOW_DAYS,
  tolerance = BASELINE_TOLERANCE_DAYS,
): Growth | null {
  const index = new Map(series.map((p) => [p.date, p]))
  const to = index.get(asOf)
  if (!to) return null
  for (let back = 0; back <= tolerance; back++) {
    const from = index.get(addDays(asOf, -(windowDays + back)))
    if (from) {
      const delta = to.value - from.value
      return { from, to, delta, pct: from.value > 0 ? delta / from.value : null }
    }
  }
  return null
}

/** Growth of something created inside the window: it grew from 0. null when it is older or has no value on asOf. */
export function growthSinceCreation(series: Point[], asOf: Day, windowDays: number, createdAt: string | null): Growth | null {
  const created = createdAt ? utcDay(createdAt) : null
  const to = series.find((p) => p.date === asOf)
  if (!to || !created || created <= addDays(asOf, -windowDays)) return null
  return { from: { date: created, value: 0 }, to, delta: to.value, pct: null }
}

/** How much history exists. `ready` = first and last snapshot are at least a full window apart. */
export function coverage(days: Day[], windowDays = TREND_WINDOW_DAYS): Coverage {
  const distinct = [...new Set(days)].sort()
  if (distinct.length === 0) return { daysCollected: 0, firstDay: null, lastDay: null, spanDays: 0, ready: false }
  const firstDay = distinct[0]
  const lastDay = distinct[distinct.length - 1]
  const spanDays = daysBetween(firstDay, lastDay)
  return { daysCollected: distinct.length, firstDay, lastDay, spanDays, ready: spanDays >= windowDays }
}

export function groupSeries(rows: { id: number; date: unknown; value: number | null }[]): Map<number, Point[]> {
  const out = new Map<number, Point[]>()
  for (const row of rows) {
    if (row.value === null || !Number.isFinite(row.value)) continue
    const list = out.get(row.id) ?? []
    list.push({ date: asDay(row.date), value: row.value })
    out.set(row.id, list)
  }
  for (const list of out.values()) list.sort(byDate)
  return out
}

/**
 * Per-day totals from `sum(col) / count(col) group by date` rows (count the column, not `*`,
 * so NULL rows are not "reporting"). A day where noticeably fewer entities reported than the
 * recent peak (a snapshot run that died halfway) is dropped rather than plotted as a dip.
 */
export function ecosystemSeries(
  rows: { date: unknown; total: number | string | null; reporting: number | string }[],
  minShare = 0.9,
): Point[] {
  const sorted = rows
    .map((r) => ({ date: asDay(r.date), total: r.total == null ? null : Number(r.total), reporting: Number(r.reporting) }))
    .sort(byDate)
  const out: Point[] = []
  for (let i = 0; i < sorted.length; i++) {
    const r = sorted[i]
    // Judge the day against the entities that reported recently (the preceding RECENT_PEAK_DAYS days), not the
    // all-time peak: if more than 10% of packages permanently stop reporting, the chart must recover after a week.
    let peak = r.reporting
    for (let j = i - 1; j >= 0 && daysBetween(sorted[j].date, r.date) <= RECENT_PEAK_DAYS; j--) peak = Math.max(peak, sorted[j].reporting)
    // total === null: every value was unknown that day; skip it rather than plot a false 0.
    if (r.total !== null && r.reporting > 0 && r.reporting >= peak * minShare) out.push({ date: r.date, value: r.total })
  }
  return out
}
