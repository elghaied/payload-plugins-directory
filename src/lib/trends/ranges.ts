/** `days: null` = everything the page loaded (CHART_HISTORY_DAYS). */
export const TREND_RANGES = [
  { key: '7d', label: '1W', title: 'Last 7 days', days: 7 },
  { key: '30d', label: '1M', title: 'Last 30 days', days: 30 },
  { key: '90d', label: '3M', title: 'Last 90 days', days: 90 },
  { key: '1y', label: '1Y', title: 'Last year', days: 365 },
  { key: 'max', label: 'Max', title: 'All history', days: null },
] as const
export type TrendRangeKey = (typeof TREND_RANGES)[number]['key']
export const DEFAULT_TREND_RANGE: TrendRangeKey = '90d'

/** One value per range. */
export const perRange = <T>(fn: (range: (typeof TREND_RANGES)[number]) => T): Record<TrendRangeKey, T> =>
  Object.fromEntries(TREND_RANGES.map((r) => [r.key, fn(r)])) as Record<TrendRangeKey, T>
