import { describe, expect, it } from 'vitest'
import { weeklyFromDaily } from '@/sync/downloadsBackfill'
import { addDays } from '@/lib/trends/days'

const daily = (start: string, counts: number[]) => counts.map((downloads, i) => ({ day: addDays(start, i), downloads }))

describe('weeklyFromDaily', () => {
  it('gives day D the 7 days ending D-3, like a stored snapshot', () => {
    // Oct 1..Oct 10 = 1..10 downloads. Oct 10 -> window Oct 1..Oct 7 = 28; Oct 11 -> Oct 2..Oct 8 = 35.
    const d = daily('2026-10-01', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(weeklyFromDaily(d, '2026-10-10', '2026-10-11')).toEqual([
      { date: '2026-10-10', value: 28 },
      { date: '2026-10-11', value: 35 },
    ])
  })

  it('leaves out days whose window is not fully covered by the data', () => {
    const d = daily('2026-10-01', [1, 1, 1, 1, 1, 1, 1])
    expect(weeklyFromDaily(d, '2026-10-09', '2026-10-11')).toEqual([{ date: '2026-10-10', value: 7 }])
  })

  it('writes nothing for days before the package was first downloaded', () => {
    const d = daily('2026-10-01', [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5])
    // First download Oct 10; first window ending on or after it is day Oct 13 (window Oct 4..Oct 10 = 5).
    expect(weeklyFromDaily(d, '2026-10-08', '2026-10-13')).toEqual([{ date: '2026-10-13', value: 5 }])
    expect(weeklyFromDaily(daily('2026-10-01', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), '2026-10-10', '2026-10-10')).toEqual([])
  })
})
