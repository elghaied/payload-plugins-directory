'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { addDays, type Day } from '@/lib/trends/days'
import { DEFAULT_TREND_RANGE, TREND_RANGES, type TrendRangeKey } from '@/lib/trends/ranges'
import { cn } from '@/lib/utils'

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

/** Shows the panel of the selected range. The panels are rendered on the server, one per range. */
export function TrendRangePanel({ panels }: { panels: Record<TrendRangeKey, ReactNode> }) {
  return panels[useContext(RangeContext).range]
}

export function TrendRangePicker({ className }: { className?: string }) {
  const { range, setRange } = useContext(RangeContext)
  return (
    <div role="group" aria-label="Time range" className={cn('inline-flex rounded-md border border-foreground/25 p-0.5 text-sm', className)}>
      {TREND_RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          title={r.title}
          aria-label={r.title}
          aria-pressed={range === r.key}
          onClick={() => setRange(r.key)}
          className={cn(
            'cursor-pointer rounded px-2.5 py-1 font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            range === r.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
