'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { addDays, type Day } from '@/lib/trends/days'
import { cn } from '@/lib/utils'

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

type RangeState = { range: TrendRangeKey; setRange: (r: TrendRangeKey) => void; asOf: Day | null }
// Outside a provider (tests, other pages) charts show everything they are given.
const RangeContext = createContext<RangeState>({ range: 'max', setRange: () => {}, asOf: null })

/** First day a chart under this provider shows, or null for all of it. */
export function useTrendSince(): Day | null {
  const { range, asOf } = useContext(RangeContext)
  const days = TREND_RANGES.find((r) => r.key === range)?.days ?? null
  return days !== null && asOf ? addDays(asOf, -days) : null
}

/**
 * Shares one range between the charts inside it. `asOf` anchors every window on the same day (the latest snapshot),
 * not the viewer's clock, so server and client render the same points.
 */
export function TrendRangeProvider({ asOf, children }: { asOf: Day | null; children?: ReactNode }) {
  const [range, setRange] = useState<TrendRangeKey>(DEFAULT_TREND_RANGE)
  return <RangeContext.Provider value={{ range, setRange, asOf }}>{children}</RangeContext.Provider>
}

export function TrendRangePicker({ className }: { className?: string }) {
  const { range, setRange } = useContext(RangeContext)
  return (
    <div role="group" aria-label="Time range" className={cn('inline-flex rounded-md border bg-background p-0.5 text-xs', className)}>
      {TREND_RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          title={r.title}
          aria-label={r.title}
          aria-pressed={range === r.key}
          onClick={() => setRange(r.key)}
          className={cn(
            'rounded px-2 py-1 font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            range === r.key ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
